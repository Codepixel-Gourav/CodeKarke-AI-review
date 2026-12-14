package com.codekarke.learning;

import java.util.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/account/community")
class CommunityController {
    private final JdbcTemplate db;
    private final AccountController accounts;
    private final ObjectMapper mapper;
    private final String admin;
    private final Map<String,Set<String>> builtIn = new HashMap<>();

    CommunityController(JdbcTemplate db, AccountController accounts, ObjectMapper mapper,
                        @Value("${ADMIN_LEARNER_ID:}") String admin) {
        this.db = db;
        this.accounts = accounts;
        this.mapper = mapper;
        this.admin = admin;
        var catalog = mapper.readTree(CommunityController.class.getResourceAsStream("/lessons.json"));
        for (String slug : catalog.propertyNames()) {
            var ids = new HashSet<String>();
            catalog.path(slug).forEach(item -> ids.add(item.asString()));
            builtIn.put(slug, ids);
        }
    }

    record Note(UUID id, String title, String body) {}
    record Member(UUID id, String username, boolean tutor, boolean instructor, boolean analyst, String until) {}
    record Action(UUID id, String title, String body, Boolean enabled) {}
    record Rank(String username, int lessons) {}

    private List<Rank> ranking() {
        var current = new HashMap<>(builtIn);
        db.query("select slug,published from course_editions where published is not null",
            (java.sql.ResultSet rs) -> {
                var ids = new HashSet<String>();
                mapper.readTree(rs.getString(2)).path("lessons").forEach(item -> ids.add(item.path("id").asString()));
                current.put(rs.getString(1), ids);
            });
        Map<String,Integer> totals = new HashMap<>();
        db.query("""
            select l.username,p.slot,p.payload from learners l join learning_progress p on p.learner=l.id
            where l.ranked=true and p.slot like '%.progress.v1'
            """, (java.sql.ResultSet rs) -> {
            var completed = new HashSet<String>();
            try {
                for (var item : mapper.readTree(rs.getString(3)).path("completed"))
                    if (item.isString() && item.asString().matches("[a-z0-9-]+")) completed.add(item.asString());
            } catch (tools.jackson.core.JacksonException ignored) { return; }
            String slug = rs.getString(2).split("[.]")[1];
            completed.retainAll(current.getOrDefault(slug, Set.of()));
            if (!completed.isEmpty()) totals.merge(rs.getString(1), completed.size(), Integer::sum);
        });
        return totals.entrySet().stream().map(e -> new Rank(e.getKey(),e.getValue()))
            .sorted(Comparator.comparingInt(Rank::lessons).reversed().thenComparing(Rank::username)).limit(10).toList();
    }

    @PostMapping("/{action}")
    Object community(@PathVariable String action, @RequestHeader("X-Student") UUID student,
                     HttpSession session, @RequestBody Action input) {
        accounts.require(session, student);
        boolean manager = student.toString().equals(admin);
        if (!manager && !Set.of("view","rank").contains(action))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        switch (action) {
            case "view" -> {}
            case "rank" -> db.update("update learners set ranked=? where id=?", Boolean.TRUE.equals(input.enabled()), student);
            case "analyst" -> db.update("update learners set analyst=? where id=?", Boolean.TRUE.equals(input.enabled()),input.id());
            case "instructor" -> db.update("update learners set instructor=? where id=?", Boolean.TRUE.equals(input.enabled()),input.id());
            case "trial" -> db.update("update learners set premium_until=? where id=?", Boolean.TRUE.equals(input.enabled()) ? java.time.LocalDate.now(java.time.ZoneOffset.UTC).plusDays(13) : null,input.id());
            case "tutor" -> db.update("update learners set tutor_allowed=? where id=?", Boolean.TRUE.equals(input.enabled()), input.id());
            case "remove" -> db.update("delete from study_notes where id=?", input.id());
            case "publish" -> {
                if (input.title()==null || input.body()==null || input.title().isBlank() || input.body().isBlank()
                        || input.title().length()>100 || input.body().length()>6000)
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                if (input.id()==null)
                    db.update("insert into study_notes(id,title,body) values(?,?,?)",UUID.randomUUID(),input.title(),input.body());
                else db.update("update study_notes set title=?,body=?,updated_at=current_timestamp where id=?",
                    input.title(),input.body(),input.id());
            }
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        var result = new HashMap<String,Object>();
        result.put("ranked",db.queryForObject("select ranked from learners where id=?",Boolean.class,student));
        result.put("leaders",ranking());
        result.put("notes",db.query("select id,title,body from study_notes order by updated_at desc limit 50",
            (rs,n) -> new Note(rs.getObject(1,UUID.class),rs.getString(2),rs.getString(3))));
        if (manager) {
            result.put("total",db.queryForObject("select count(*) from learners",Long.class));
            result.put("members",db.query("select id,username,tutor_allowed,instructor,analyst,premium_until from learners order by username",
                (rs,n) -> new Member(rs.getObject(1,UUID.class),rs.getString(2),rs.getBoolean(3),rs.getBoolean(4),rs.getBoolean(5),rs.getString(6))));
        }
        return result;
    }
}
