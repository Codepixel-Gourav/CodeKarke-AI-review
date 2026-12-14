package com.codekarke.learning;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:studio",
    "ADMIN_LEARNER_ID=00000000-0000-0000-0000-000000000001",
    "codekarke.tutor.local-enabled=false"
})
class CourseControllerTest {
    @Autowired CourseController editor;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper mapper;

    @Test
    void draftsDoNotLeakAndStaleRevisionsCannotOverwritePublishedCourses() {
        UUID admin = new UUID(0,1);
        var session = new MockHttpSession();
        session.setAttribute("learner", admin);
        session.setAttribute("version", 0);
        db.update("merge into learners(id,username,password_hash,display_name) key(id) values(?,?,?,?)",
            admin,"manager","unused","manager");
        String document = """
            {"id":"rust","title":"Rust","description":"Introduction","language":"text","level":"Beginner",
            "category":"Programming","lessons":[{"id":"first","title":"Values","explanation":"Types",
            "example":"let x = 1;","walkthrough":"Read x","assignment":"Print x",
            "quiz":[["Which value?",["1","2"],0,"x is one"]]}],
            "project":{"title":"CLI","goal":"Create a CLI","milestones":[["run","Execute"]],"checks":"Verify output"}}
            """;
        var draft = new CourseController.Change("rust", null, mapper.readTree(document));
        var saved = editor.edit("draft",admin,session,draft).get(0);
        assertTrue(editor.published().isEmpty());
        assertThrows(ResponseStatusException.class, () -> editor.edit("publish",admin,session,
            new CourseController.Change("rust",saved.revision(),mapper.readTree(document.replace("1\"" + ",\"2","1\",\"1")))));
        var change = new CourseController.Change("rust",saved.revision(),draft.course());
        var live = editor.edit("publish",admin,session,change).get(0);
        assertEquals(1,editor.published().size());
        assertThrows(ResponseStatusException.class, () -> editor.edit("remove",admin,session,change));
        var revised = mapper.readTree(document.replace("Rust","Rust II"));
        var pending = editor.edit("draft",admin,session,new CourseController.Change("rust",live.revision(),revised)).get(0);
        assertTrue(editor.versions("rust",admin,session).isEmpty());
        var current = editor.edit("publish",admin,session,new CourseController.Change("rust",pending.revision(),revised)).get(0);
        var archive = editor.versions("rust",admin,session);
        assertEquals(1,archive.size());
        long id = archive.get(0).id();
        assertThrows(ResponseStatusException.class, () -> editor.version("other",id,admin,session));
        var old = editor.version("rust",id,admin,session);
        assertEquals(draft.course(),old);
        var restored = editor.edit("draft",admin,session,new CourseController.Change("rust",current.revision(),old)).get(0);
        assertEquals(revised,editor.published().get(0));
        var rollback = editor.edit("publish",admin,session,new CourseController.Change("rust",restored.revision(),old)).get(0);
        assertEquals(old,editor.published().get(0));
        var hide = new CourseController.Change("rust",rollback.revision(),null);
        var hidden = editor.edit("unpublish",admin,session,hide).get(0);
        assertTrue(editor.published().isEmpty());
        assertEquals(3,editor.versions("rust",admin,session).size());
        assertTrue(editor.edit("remove",admin,session,new CourseController.Change("rust",hidden.revision(),null)).isEmpty());
        assertTrue(editor.versions("rust",admin,session).isEmpty());
        var events = editor.history(admin,session);
        assertEquals(java.util.List.of("remove","unpublish","publish","draft","publish","draft","publish","draft"),
            events.stream().map(CourseController.AuditEvent::operation).toList());
        assertTrue(events.stream().allMatch(e -> e.actor().equals(admin) && e.slug().equals("rust")));
        assertThrows(ResponseStatusException.class, () -> editor.history(admin,new MockHttpSession()));
        var latest = editor.edit("publish",admin,session,draft).get(0);
        for (int i = 1; i <= 21; i++) {
            var next = mapper.readTree(document.replace("Rust","Rust " + i));
            latest = editor.edit("publish",admin,session,
                new CourseController.Change("rust",latest.revision(),next)).get(0);
        }
        var retained = editor.versions("rust",admin,session);
        assertEquals(20,retained.size());
        assertEquals("Rust 20",editor.version("rust",retained.get(0).id(),admin,session).path("title").asString());
        assertEquals("Rust 1",editor.version("rust",retained.get(19).id(),admin,session).path("title").asString());
        editor.edit("remove",admin,session,new CourseController.Change("rust",latest.revision(),null));
        UUID learner = new UUID(0,2);
        db.update("insert into learners(id,username,password_hash,display_name) values(?,?,?,?)",
            learner,"reader","unused","reader");
        session.setAttribute("learner", learner);
        assertEquals(403, assertThrows(ResponseStatusException.class,
            () -> editor.history(learner,session)).getStatusCode().value());
        assertEquals(403,assertThrows(ResponseStatusException.class,
            () -> editor.version("rust",id,learner,session)).getStatusCode().value());
        db.update("delete from learners where id=?",learner);
        db.update("delete from learners where id=?",admin);
    }
}
