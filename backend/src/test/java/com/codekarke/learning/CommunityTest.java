package com.codekarke.learning;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:community",
    "ADMIN_LEARNER_ID=00000000-0000-0000-0000-000000000001",
    "codekarke.tutor.local-enabled=false"
})
class CommunityTest {
    @Autowired JdbcTemplate db;
    @Autowired CommunityController community;
    @Autowired TutorAccess tutor;

    private MockHttpServletRequest student(UUID id, String username) {
        db.update("insert into learners(id,username,password_hash,display_name) values(?,?,?,?)",id,username,"unused",username);
        var request = new MockHttpServletRequest();
        request.getSession().setAttribute("learner",id);
        request.getSession().setAttribute("version",0);
        return request;
    }

    @Test
    void adminManagesNotesAndTutorAllowance() {
        var admin = new UUID(0,1);
        var learner = UUID.randomUUID();
        var manager = student(admin,"manager").getSession();
        var request = student(learner,"student");
        var note = new CommunityController.Action(null,"Study plan","Practice SQL",false);
        assertThrows(ResponseStatusException.class, () -> community.community("publish",learner,request.getSession(),note));
        community.community("publish",admin,manager,note);
        var noteId = db.queryForObject("select id from study_notes", UUID.class);
        community.community("publish",admin,manager,new CommunityController.Action(noteId,"Update","Practice Java",false));
        assertEquals("Practice Java", db.queryForObject("select body from study_notes",String.class));
        community.community("remove",admin,manager,new CommunityController.Action(noteId,null,null,false));
        assertEquals(0,db.queryForObject("select count(*) from study_notes",Integer.class));
        assertFalse(tutor.allowed(request,false));
        community.community("tutor",admin,manager,new CommunityController.Action(learner,null,null,true));
        assertTrue(tutor.allowed(request,false));
        for(int i=0;i<20;i++) assertTrue(tutor.allowed(request,true));
        assertFalse(tutor.allowed(request,true));
        community.community("tutor",admin,manager,new CommunityController.Action(learner,null,null,false));
        assertFalse(tutor.allowed(request,false));
    }
}
