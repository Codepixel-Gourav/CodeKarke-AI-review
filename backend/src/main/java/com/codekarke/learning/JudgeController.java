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

    record Submission(String task, UUID token, List<Integer> outputs, String language, String savedCode, Long elapsedMs) {}
    record Batch(UUID token, String task, List<List<Integer>> inputs, Instant expires,String language) {}

    record Source(String task,String code, Boolean save) {}
    record Attempt(int passed,int total,Long elapsedMs,boolean verified,String code,Instant submittedAt) {}
    record Selection(String task,String language) {}

    @PostMapping({"/history","/history/clear"})
    List<Attempt> history(@RequestHeader("X-Student") UUID id,HttpSession session,@RequestBody Selection selection,
                          jakarta.servlet.http.HttpServletRequest request) {
        accounts.require(session,id);
        if (request.getServletPath().endsWith("/clear"))
            db.update("delete from judge_history where learner=? and task=? and lang=?",id,selection.task(),selection.language());
        return db.query("""
            select passed,total,elapsed_ms,verified,source_text,submitted_at from judge_history
            where learner=? and task=? and lang=? order by attempt_id desc limit 20
            """,(r,n)->new Attempt(r.getInt(1),r.getInt(2),r.getObject(3,Long.class),r.getBoolean(4),
                r.getString(5),r.getTimestamp(6).toInstant()),id,selection.task(),selection.language());
    }

    @GetMapping("/catalog")
    Object catalog() {
        return Map.of("tasks",Problems.catalog,"server",runner.enabled());
    }

    record Examples(String task, tools.jackson.databind.JsonNode inputs) {}

    @PostMapping("/examples")
    List<Integer> examples(@RequestHeader("X-Student") UUID id, HttpSession session, @RequestBody Examples request) {
        accounts.require(session,id);
        accounts.limit("examples-"+id);
        var inputs=request.inputs();
        if (!Problems.has(request.task()) || inputs==null || !inputs.isArray() || inputs.isEmpty() || inputs.size()>5)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        List<Integer> expected=new ArrayList<>();
        for (var row:inputs) {
            if (!row.isArray() || row.size()>40) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            List<Integer> values=new ArrayList<>();
            for (var value:row) {
                if (!value.isIntegralNumber() || !value.canConvertToInt() || Math.abs((long)value.intValue())>10)
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                values.add(value.intValue());
            }
            expected.add(Problems.answer(request.task(),values));
        }
        return expected;
    }

    @PostMapping("/submit")
    Object submit(@RequestHeader("X-Student") UUID id,HttpSession session,@RequestBody Source input) {
        accounts.require(session,id);
        accounts.limit("judge-"+id);
        if (!Problems.has(input.task())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var tests=cases();
        long start=System.nanoTime();
        var outputs=runner.run(input.code(),tests);
        return score(id,session,new Batch(UUID.randomUUID(),input.task(),tests,Instant.now(),"JavaScript"),outputs,
            Boolean.TRUE.equals(input.save())?input.code():null,(System.nanoTime()-start)/1_000_000,true);
    }

    @PostMapping("/start")
    Object start(@RequestHeader("X-Student") UUID id, HttpSession session, @RequestBody Submission input) {
        accounts.require(session,id);
        accounts.limit("judge-"+id);
        String language=input.language()==null?"JavaScript":input.language();
        if (!Set.of("JavaScript","Java","Python","SQL").contains(language)
                || (runner.enabled() && language.equals("JavaScript")) || !Problems.has(input.task()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var tests=cases();
        var batch = new Batch(UUID.randomUUID(),input.task(),tests,Instant.now().plusSeconds(150),language);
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
        if (runner.enabled() && !Set.of("Java","Python","SQL").contains(Objects.toString(input.language(),""))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        Batch batch;
        synchronized(session) {
            batch = (Batch)session.getAttribute("judge");
            if (batch==null || !batch.language().equals(Objects.toString(input.language(),"JavaScript")) || !batch.token().equals(input.token()) || batch.expires().isBefore(Instant.now())
                    || input.outputs()==null || input.outputs().size()!=batch.inputs().size())
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            session.removeAttribute("judge");
        }
        if ((input.savedCode()!=null && input.savedCode().length()>4096) ||
                (input.elapsedMs()!=null && (input.elapsedMs()<0 || input.elapsedMs()>150000)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return score(id,session,batch,input.outputs(),input.savedCode(),input.elapsedMs(),false);
    }

    private Object score(UUID id,HttpSession session,Batch batch,List<Integer> outputs,String code,Long elapsed,boolean verified) {
        int passed = 0;
        for (int n=0; n<batch.inputs().size(); n++)
            if (Objects.equals(outputs.get(n),Problems.answer(batch.task(),batch.inputs().get(n)))) passed++;
        boolean perfect=passed==batch.inputs().size();
        db.update("""
            insert into judge_history(learner,task,lang,passed,total,elapsed_ms,verified,source_text)
            values(?,?,?,?,?,?,?,?)
            """,id,batch.task(),batch.language(),passed,batch.inputs().size(),elapsed,verified,code);
        db.update("""
            delete from judge_history where learner=? and task=? and lang=? and attempt_id not in
            (select attempt_id from judge_history where learner=? and task=? and lang=? order by attempt_id desc limit 20)
            """,id,batch.task(),batch.language(),id,batch.task(),batch.language());
        recordResult(id,batch,passed,perfect?1:0);
        if (perfect && (!runner.enabled() || batch.language().equals("JavaScript"))) {
            try {
                db.update("insert into solved_tasks values(?,?,?)",id,batch.task(),LocalDate.now(ZoneOffset.UTC));
            } catch (DuplicateKeyException alreadySolved) { /* Only the first solve earns XP. */ }
        }
        return Map.of("passed",passed,"total",batch.inputs().size(),"rewards",rewards(id,session));
    }

    private void recordResult(UUID id,Batch batch,int passed,int accepted) {
        var day=LocalDate.now(ZoneOffset.UTC);
        String update="""
            update practice_results set submissions=submissions+1,accepted=accepted+?,
            best=case when best>? then best else ? end,last_score=?,practiced_on=?
            where learner=? and task=? and lang=?
            """;
        Object[] args={accepted,passed,passed,passed,day,id,batch.task(),batch.language()};
        if (db.update(update,args)==0) {
            try {
                db.update("""
                    insert into practice_results(learner,task,lang,submissions,accepted,best,last_score,practiced_on)
                    values(?,?,?,1,?,?,?,?)
                    """,id,batch.task(),batch.language(),accepted,passed,passed,day);
            } catch (DuplicateKeyException concurrent) {
                db.update(update,args);
            }
        }
    }

    record Result(String task,String language,int attempts,int accepted,int best,int last,LocalDate day) {}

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
        var results=db.query("""
            select task,lang,submissions,accepted,best,last_score,practiced_on from practice_results
            where learner=? order by practiced_on desc, task, lang
            """,(rs,n)->new Result(rs.getString(1),rs.getString(2),rs.getInt(3),rs.getInt(4),
                rs.getInt(5),rs.getInt(6),rs.getObject(7,LocalDate.class)),id);
        return Map.of("results",results,"weekly",points,"solved",solved,"streak",streak,"xp",correct*10+solved.size()*25);
    }
}
