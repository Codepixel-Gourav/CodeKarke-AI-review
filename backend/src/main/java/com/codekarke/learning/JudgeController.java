package com.codekarke.learning;

import java.time.*;
import java.util.*;
import java.security.SecureRandom;
import jakarta.servlet.http.HttpSession;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account/judge")
class JudgeController {
    private final AccountController accounts;
    private final JdbcTemplate db;
    private final SecureRandom random = new SecureRandom();

    private final ServerRunner runner;
    JudgeController(AccountController accounts, JdbcTemplate db, ServerRunner runner) {
        this.runner=runner;
        this.accounts = accounts;
        this.db = db;
    }

    record Submission(String task, UUID token, List<Integer> outputs) {}
    record Batch(UUID token, String task, List<List<Integer>> inputs, Instant expires) {}

    record Source(String task,String code) {}

    @GetMapping("/catalog")
    Object catalog() {
        return Map.of("tasks",Problems.catalog,"server",runner.enabled());
    }

    @PostMapping("/submit")
    Object submit(@RequestHeader("X-Student") UUID id,HttpSession session,@RequestBody Source input) {
        accounts.require(session,id);
        accounts.limit("judge-"+id);
        if (!Problems.has(input.task())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var tests=cases();
        var outputs=runner.run(input.code(),tests);
        return score(id,session,new Batch(UUID.randomUUID(),input.task(),tests,Instant.now()),outputs);
    }

    @PostMapping("/start")
    Object start(@RequestHeader("X-Student") UUID id, HttpSession session, @RequestBody Submission input) {
        accounts.require(session,id);
        accounts.limit("judge-"+id);
        if (runner.enabled() || !Problems.has(input.task()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var tests=cases();
        var batch = new Batch(UUID.randomUUID(),input.task(),tests,Instant.now().plusSeconds(90));
        session.setAttribute("judge",batch);
        return Map.of("token",batch.token(),"inputs",tests);
    }

    private List<List<Integer>> cases() {
        List<List<Integer>> tests = new ArrayList<>(List.of(List.<Integer>of(), List.of(0),
            List.of(-5,-2,-5), List.of(2,2,-1,0,3,4,5,6,-6,3,2,7,8,9,10,-10), List.of(7,7,7)));
        for (int i=0; i<10; i++)
            tests.add(random.ints(1+random.nextInt(40),-10,11).boxed().toList());
        Collections.shuffle(tests,random);
        return tests;
    }

    @PostMapping("/grade")
    Object grade(@RequestHeader("X-Student") UUID id, HttpSession session, @RequestBody Submission input) {
        accounts.require(session,id);
        if (runner.enabled()) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        Batch batch;
        synchronized(session) {
            batch = (Batch)session.getAttribute("judge");
            if (batch==null || !batch.token().equals(input.token()) || batch.expires().isBefore(Instant.now())
                    || input.outputs()==null || input.outputs().size()!=batch.inputs().size())
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            session.removeAttribute("judge");
        }
        return score(id,session,batch,input.outputs());
    }

    private Object score(UUID id,HttpSession session,Batch batch,List<Integer> outputs) {
        int passed = 0;
        for (int n=0; n<batch.inputs().size(); n++)
            if (Objects.equals(outputs.get(n),Problems.answer(batch.task(),batch.inputs().get(n)))) passed++;
        if (passed==batch.inputs().size()) {
            try {
                db.update("insert into solved_tasks values(?,?,?)",id,batch.task(),LocalDate.now(ZoneOffset.UTC));
            } catch (DuplicateKeyException alreadySolved) { /* Only the first solve earns XP. */ }
        }
        return Map.of("passed",passed,"total",batch.inputs().size(),"rewards",rewards(id,session));
    }

    @PostMapping("/rewards")
    Object rewards(@RequestHeader("X-Student") UUID id, HttpSession session) {
        accounts.require(session,id);
        var solved = db.query("select task from solved_tasks where learner=? order by task",(rs,n)->rs.getString(1),id);
        var days = new HashSet<>(db.query("""
            select challenge from attempts where learner=?
            union select solved_on from solved_tasks where learner=?
            """,(rs,n)->rs.getObject(1,LocalDate.class),id,id));
        int correct = db.queryForObject("select count(*) from attempts where learner=? and correct=true",Integer.class,id);
        var cursor = LocalDate.now(ZoneOffset.UTC);
        if (!days.contains(cursor)) cursor=cursor.minusDays(1);
        int streak=0;
        while (days.contains(cursor)) {
            streak++;
            cursor=cursor.minusDays(1);
        }
        var today=LocalDate.now(ZoneOffset.UTC);
        var start=today.minusDays(6);
        Map<LocalDate,Integer> points=new TreeMap<>();
        for (int i=0;i<7;i++) points.put(start.plusDays(i),0);
        db.query("""
            select challenge,10 from attempts where learner=? and correct=true and challenge>=?
            union all select solved_on,25 from solved_tasks where learner=? and solved_on>=?
            """,(java.sql.ResultSet rs)->{
                points.merge(rs.getObject(1,LocalDate.class),rs.getInt(2),Integer::sum);
            },id,start,id,start);
        return Map.of("weekly",points,"solved",solved,"streak",streak,"xp",correct*10+solved.size()*25);
    }
}
