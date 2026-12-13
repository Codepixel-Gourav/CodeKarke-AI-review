package com.codekarke.learning;

import java.time.*;
import java.util.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/account")
class PracticeController {
    private final AccountController accounts;
    private final JdbcTemplate db;
    private final String admin;
    private final ObjectMapper json;

    PracticeController(AccountController accounts, JdbcTemplate db, ObjectMapper json,
                       @Value("${ADMIN_LEARNER_ID:}") String admin) {
        this.accounts = accounts;
        this.db = db;
        this.json = json;
        this.admin = admin;
    }

    record Input(String body, UUID id, LocalDate day) {}
    record Post(UUID id, String author, String body, boolean removable) {}
    record Score(String username, int points) {}
    record Puzzle(String code, int answer) {}

    static Puzzle puzzle(LocalDate day) {
        var random = new Random(day.toEpochDay()*7919);
        int a = random.nextInt(2,10), b = random.nextInt(3,9);
        return switch (day.getDayOfWeek()) {
            case MONDAY -> new Puzzle("int n = "+a+";\nSystem.out.println(n++ + n);",2*a+1);
            case TUESDAY -> new Puzzle("System.out.println("+a+" * "+b+" % 7);",a*b%7);
            case WEDNESDAY -> new Puzzle("int sum = 0;\nfor (int i=1; i<="+a+"; i++) sum += i;\nSystem.out.println(sum);",a*(a+1)/2);
            case THURSDAY -> new Puzzle("System.out.println("+a+" ^ "+b+");",a^b);
            case FRIDAY -> new Puzzle("int[] x = {"+a+", "+b+"};\nx[0] += x[1];\nSystem.out.println(x[0]);",a+b);
            case SATURDAY -> new Puzzle("System.out.println("+a+" / "+b+" * "+b+");",a/b*b);
            case SUNDAY -> new Puzzle("int n = "+a+";\nwhile (n < 20) n *= 2;\nSystem.out.println(n);",doubleUntilTwenty(a));
        };
    }

    private static int doubleUntilTwenty(int n) {
        while (n < 20) n *= 2;
        return n;
    }

    @PostMapping("/practice/{action}")
    Object practice(@RequestHeader("X-Student") UUID student, HttpSession session,
                    @PathVariable String action, @RequestBody Input data) {
        accounts.require(session,student);
        var day = LocalDate.now(ZoneOffset.UTC);
        var task = puzzle(day);
        boolean manager = student.toString().equals(admin);
        String text = data.body()==null ? "" : data.body().strip();
        var invalid = new ResponseStatusException(HttpStatus.BAD_REQUEST);
        switch(action) {
            case "view" -> {}
            case "submit" -> {
                if (!day.equals(data.day()) || !text.matches("-?[0-9]{1,8}")) throw invalid;
                try {
                    db.update("insert into attempts values(?,?,?)",student,day,Integer.parseInt(text)==task.answer());
                } catch (DuplicateKeyException alreadyPlayed) { /* Return the original result. */ }
            }
            case "post" -> {
                if (text.isBlank() || text.length()>800) throw invalid;
                accounts.limit("post-"+student);
                db.update("insert into discussion(id,learner,body) values(?,?,?)",UUID.randomUUID(),student,text);
            }
            case "remove" -> {
                if(manager) db.update("delete from discussion where id=?",data.id());
                else db.update("delete from discussion where id=? and learner=?",data.id(),student);
            }
            default -> throw invalid;
        }
        var result = new HashMap<String,Object>();
        result.put("day",day);
        result.put("code",task.code());
        db.query("select correct from attempts where learner=? and challenge=?", (java.sql.ResultSet rs)->{
            result.put("correct",rs.getBoolean(1));
            result.put("answer",task.answer());
        },student,day);
        var start = day.with(DayOfWeek.MONDAY);
        result.put("scores",db.query("""
            select l.username,count(*) from attempts a join learners l on l.id=a.learner
            where l.ranked=true and a.correct=true and a.challenge between ? and ?
            group by l.username order by 2 desc,1 limit 10
            """,(rs,n)->new Score(rs.getString(1),rs.getInt(2)),start,day));
        result.put("posts",db.query("""
            select d.id,l.username,d.body,l.id from discussion d join learners l on d.learner=l.id
            order by posted desc limit 50
            """,(rs,n)->new Post(rs.getObject(1,UUID.class),rs.getString(2),rs.getString(3),
                manager || student.equals(rs.getObject(4,UUID.class)))));
        if (manager) result.put("metrics",Map.of(
            "Students",count("select count(*) from learners"),
            "Practising this week",count("select count(distinct learner) from attempts where challenge>=?",start),
            "Correct this week",count("select count(*) from attempts where challenge>=? and correct=true",start),
            "Attempts this week",count("select count(*) from attempts where challenge>=?",start),
            "Public certificates",count("select count(*) from awards"),
            "Discussion posts",count("select count(*) from discussion"),
            "Tutor requests today",count("select coalesce(sum(tutor_count),0) from learners where tutor_day=?",day)));
        return result;
    }

    private long count(String sql,Object... args) {
        return db.queryForObject(sql,Long.class,args);
    }

    @GetMapping("/verify/{id}")
    Object verify(@PathVariable UUID id) {
        return db.query("select course,recipient,issued from awards where id=?",
            (rs,n)->Map.of("course",rs.getString(1),"recipient",rs.getString(2),"issued",rs.getString(3)),id)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping("/award/{action}")
    Object award(@RequestHeader("X-Student") UUID student,HttpSession session,
                 @PathVariable String action,@RequestBody Input data) {
        accounts.require(session,student);
        String course = data.body();
        if ("revoke".equals(action)) db.update("delete from awards where learner=? and course=?",student,course);
        else if ("issue".equals(action)) {
            check(student,course,"progress","lessons");
            check(student,course,"project","checkpoints");
            try {
                db.update("insert into awards(id,learner,course,recipient) select ?,id,?,display_name from learners where id=?",
                    UUID.randomUUID(),course,student);
            } catch (DuplicateKeyException exists) { /* One link per course. */ }
        } else if (!"view".equals(action)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return db.query("select id from awards where learner=? and course=?",(rs,n)->rs.getString(1),student,course);
    }

    private void check(UUID id,String course,String slot,String file) {
        var invalid = new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (course==null) throw invalid;
        var required = json.readTree(getClass().getResourceAsStream("/"+file+".json")).path(course);
        if (required.size()==0) throw invalid;
        var saved = db.query("select payload from learning_progress where learner=? and slot=?",
            (rs,n)->rs.getString(1),id,"codekarke."+course+"."+slot+".v1");
        if (saved.isEmpty()) throw invalid;
        try {
            var items = json.readTree(saved.get(0));
            if ("progress".equals(slot)) items = items.path("completed");
            if (!items.isArray()) throw invalid;
            var done = new HashSet<String>();
            for (var item:items) if (item.isString()) done.add(item.asString());
            for (var item:required) if (!done.contains(item.asString())) throw invalid;
        } catch (tools.jackson.core.JacksonException e) { throw invalid; }
    }
}
