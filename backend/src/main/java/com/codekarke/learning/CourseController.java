package com.codekarke.learning;

import java.util.*;
import org.springframework.transaction.annotation.Transactional;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@RestController
class CourseController {
    private final JdbcTemplate db;
    private final ObjectMapper mapper;
    private final AccountController accounts;
    private final String admin;

    CourseController(JdbcTemplate db, ObjectMapper mapper, AccountController accounts,
                     @Value("${ADMIN_LEARNER_ID:}") String admin) {
        this.db = db;
        this.mapper = mapper;
        this.accounts = accounts;
        this.admin = admin;
    }

    record Change(String slug, UUID revision, JsonNode course) {}
    record Edition(String slug, UUID revision, JsonNode course, boolean published) {}

    @GetMapping("/api/courses")
    List<JsonNode> published() {
        return db.query("select published from course_editions where published is not null order by slug",
            (rs,n) -> mapper.readTree(rs.getString(1)));
    }

    private void requireAdmin(UUID student, HttpSession session) {
        accounts.require(session,student);
        if (!student.toString().equals(admin)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }

    record AuditEvent(UUID actor, String slug, String operation, String occurredAt) {}

    @PostMapping("/api/account/courses/history")
    List<AuditEvent> history(@RequestHeader("X-Student") UUID student, HttpSession session) {
        requireAdmin(student,session);
        return db.query("select actor,slug,operation,occurred_at from course_audit order by event_id desc limit 50",
            (rs,n) -> new AuditEvent(rs.getObject(1,UUID.class),rs.getString(2),rs.getString(3),
                rs.getTimestamp(4).toInstant().toString()));
    }

    record Version(long id, String archivedAt) {}

    @PostMapping("/api/account/courses/versions/{slug}")
    List<Version> versions(@PathVariable String slug, @RequestHeader("X-Student") UUID student,
                           HttpSession session) {
        requireAdmin(student,session);
        return db.query("select version_id,archived_at from course_versions where slug=? order by version_id desc",
            (rs,n) -> new Version(rs.getLong(1),rs.getTimestamp(2).toInstant().toString()),slug);
    }

    @PostMapping("/api/account/courses/versions/{slug}/{id}")
    JsonNode version(@PathVariable String slug, @PathVariable long id,
                     @RequestHeader("X-Student") UUID student, HttpSession session) {
        requireAdmin(student,session);
        return db.query("select document from course_versions where slug=? and version_id=?",
            (rs,n) -> mapper.readTree(rs.getString(1)),slug,id).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @Transactional
    @PostMapping("/api/account/courses/{action}")
    List<Edition> edit(@PathVariable String action, @RequestHeader("X-Student") UUID student,
                       HttpSession session, @RequestBody Change input) {
        requireAdmin(student,session);
        String slug = input.slug();
        if (!action.equals("list")) {
            check(slug != null && slug.matches("[a-z][a-z0-9-]{1,59}") &&
                !Set.of("learning","library","lab","tutor","studio","constructor","prototype").contains(slug));
            UUID next = UUID.randomUUID();
            // Only archive a live document after the revision check succeeds.
            var previous = input.revision() != null && (action.equals("publish") || action.equals("unpublish"))
                ? db.query("select published from course_editions where slug=? and revision=? and published is not null",
                    (rs,n) -> rs.getString(1),slug,input.revision())
                : List.<String>of();
            int count;
            if (action.equals("remove")) {
                count = db.update("delete from course_editions where slug=? and revision=?",slug,input.revision());
            } else if (action.equals("unpublish")) {
                count = db.update("update course_editions set published=null, revision=? where slug=? and revision=?",
                    next,slug,input.revision());
            } else {
                check(action.equals("draft") || action.equals("publish"));
                var course = input.course();
                check(course != null && slug.equals(course.path("id").asString("")));
                String json = mapper.writeValueAsString(course);
                check(json.length() <= 500000);
                boolean publish = action.equals("publish");
                if (publish) validate(course);
                if (input.revision() == null) {
                    try {
                        count = db.update("insert into course_editions(slug,revision,draft,published) values(?,?,?,?)",
                            slug,next,json,publish ? json : null);
                    } catch (DuplicateKeyException duplicate) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT);
                    }
                } else {
                    count = publish
                        ? db.update("update course_editions set draft=?,published=?,revision=? where slug=? and revision=?",
                            json,json,next,slug,input.revision())
                        : db.update("update course_editions set draft=?,revision=? where slug=? and revision=?",
                            json,next,slug,input.revision());
                }
            }
            if (count != 1) throw new ResponseStatusException(HttpStatus.CONFLICT);
            if (!previous.isEmpty()) {
                db.update("insert into course_versions(slug,document) values(?,?)",slug,previous.get(0));
                db.update("""
                    delete from course_versions where slug=? and version_id not in
                    (select version_id from course_versions where slug=? order by version_id desc limit 20)
                    """,slug,slug);
            }
            db.update("insert into course_audit(actor,slug,operation,previous_revision,new_revision) values(?,?,?,?,?)",
                student,slug,action,input.revision(),action.equals("remove") ? null : next);
        }
        return db.query("select slug,revision,draft,published is not null from course_editions order by slug",
            (rs,n) -> new Edition(rs.getString(1),rs.getObject(2,UUID.class),mapper.readTree(rs.getString(3)),rs.getBoolean(4)));
    }

    private static void check(boolean ok) {
        if (!ok) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    private static void text(JsonNode value) {
        check(value.isString() && !value.asString().isBlank());
    }

    private static void validate(JsonNode course) {
        for (String key : List.of("title","description","language","category","level")) text(course.path(key));
        var lessons = course.path("lessons");
        check(lessons.isArray() && !lessons.isEmpty() && lessons.size() <= 100);
        Set<String> ids = new HashSet<>();
        for (var lesson : lessons) {
            String id = lesson.path("id").asString("");
            check(id.matches("[a-z0-9-]{1,60}") && !id.equals("project") && ids.add(id));
            for (String key : List.of("title","explanation","example","walkthrough","assignment")) text(lesson.path(key));
            var quiz = lesson.path("quiz");
            check(quiz.isArray() && !quiz.isEmpty());
            for (var question : quiz) {
                check(question.isArray() && question.size()==4);
                text(question.path(0));
                text(question.path(3));
                var choices = question.path(1);
                check(choices.isArray() && choices.size()>=2 && question.path(2).isIntegralNumber());
                int answer = question.path(2).asInt(-1);
                check(answer>=0 && answer<choices.size());
                var options = new HashSet<String>();
                for (var choice : choices) {
                    text(choice);
                    check(options.add(choice.asString().strip()));
                }
            }
        }
        var project = course.path("project");
        for (String key : List.of("title","goal","checks")) text(project.path(key));
        var milestones = project.path("milestones");
        check(milestones.isArray() && !milestones.isEmpty());
        ids.clear();
        for (var milestone : milestones) {
            check(milestone.isArray() && milestone.size()==2);
            text(milestone.path(0));
            text(milestone.path(1));
            check(ids.add(milestone.path(0).asString()));
        }
    }
}
