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
    "JITSI_ORIGIN=https://meeting.example.org",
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
        var stats=(java.util.Map<?,?>)practice.practice(admin,manager,"view",new PracticeController.Input(null,null,null));
        assertTrue(stats.containsKey("metrics"));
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

    @Autowired AccountController accounts;
    @Autowired tools.jackson.databind.ObjectMapper json;
    @Autowired PracticeController practice;

    @Test
    void identityFlowRejectsInvalidStateAndReplayedCodes() throws Exception {
        var env=new org.springframework.mock.env.MockEnvironment()
            .withProperty("GOOGLE_CLIENT_ID","test-client").withProperty("GOOGLE_CLIENT_SECRET","test-secret")
            .withProperty("GOOGLE_REDIRECT_URI","http://localhost:8080/")
            .withProperty("RESEND_API_KEY","test").withProperty("OTP_FROM","test@example.org");
        var identity=new IdentityController(db,accounts,json,env) {
            String sent;
            @Override void sendCode(String address,String code) { sent=code; }
            @Override tools.jackson.databind.JsonNode exchange(java.net.http.HttpRequest.Builder request) {
                return request.build().uri().getHost().equals("oauth2.googleapis.com")
                    ? CommunityTest.this.json.readTree("{\"access_token\":\"test\"}")
                    : CommunityTest.this.json.readTree("{\"email_verified\":true,\"sub\":\"google-test\",\"email\":\"user@example.org\"}");
            }
        };
        var request=new MockHttpServletRequest();
        identity.begin(request.getSession());
        var flow=(IdentityController.Flow)request.getSession().getAttribute("googleFlow");
        assertThrows(ResponseStatusException.class,()->identity.login(new IdentityController.Callback("code","bad"),request));
        identity.login(new IdentityController.Callback("code",flow.state()),request);
        var session=request.getSession();
        UUID id=(UUID)session.getAttribute("learner");
        assertNotNull(id);
        var input=new IdentityController.Email("other@example.org",null);
        identity.email("send",id,input,session,request);
        assertThrows(ResponseStatusException.class,()->identity.email("send",id,input,session,request));
        var code=new IdentityController.Email(null,identity.sent);
        identity.email("verify",id,code,session,request);
        assertEquals("other@example.org",db.queryForObject("select verified_email from learners where id=?",String.class,id));
        assertThrows(ResponseStatusException.class,()->identity.email("verify",id,code,session,request));
    }

    @Autowired HubController hub;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void onlyInstructorsPublishAndPremiumLinksExpire() {
        var teacher=UUID.randomUUID();
        var reader=UUID.randomUUID();
        var instructor=student(teacher,"teacher").getSession();
        var session=student(reader,"reader").getSession();
        var admin=new UUID(0,1);
        var adminSession=new org.springframework.mock.web.MockHttpSession();
        adminSession.setAttribute("learner",admin);
        adminSession.setAttribute("version",0);
        if (db.queryForObject("select count(*) from learners where id=?",Integer.class,admin)==0)
            student(admin,"manager");
        var entry=new HubController.Entry(null,"Lecture","Joins","SQL course","https://example.org/lesson",null,true);
        assertThrows(ResponseStatusException.class,()->hub.hub(teacher,instructor,"publish",entry));
        community.community("instructor",admin,adminSession,new CommunityController.Action(teacher,null,null,true));
        hub.hub(teacher,instructor,"publish",entry);
        var view=(java.util.Map<?,?>)hub.hub(reader,session,"view",entry);
        var item=(HubController.Listing)((java.util.List<?>)view.get("items")).get(0);
        assertNull(item.entry().link());
        var ref=new HubController.Entry(item.entry().id(),null,null,null,null,null,false);
        hub.hub(reader,session,"save",ref);
        assertTrue(((java.util.List<?>)view.get("metrics")).isEmpty());
        var grant=new CommunityController.Action(reader,null,null,true);
        assertThrows(ResponseStatusException.class,()->community.community("analyst",reader,session,grant));
        community.community("analyst",admin,adminSession,grant);
        var report=(java.util.Map<?,?>)hub.hub(reader,session,"view",entry);
        assertTrue(report.get("metrics").toString().contains("saves=1"));
        assertFalse(report.toString().contains(entry.link()));
        assertThrows(ResponseStatusException.class,()->hub.hub(reader,session,"publish",entry));
        community.community("analyst",admin,adminSession,new CommunityController.Action(reader,null,null,false));
        assertEquals(false,((java.util.Map<?,?>)hub.hub(reader,session,"view",entry)).get("global"));
        assertThrows(ResponseStatusException.class,()->hub.hub(reader,session,"remove",ref));
        community.community("trial",admin,adminSession,new CommunityController.Action(reader,null,null,true));
        assertTrue(hub.hub(reader,session,"view",entry).toString().contains(entry.link()));
        db.update("update learners set premium_until=? where id=?",java.time.LocalDate.of(2020,1,1),reader);
        assertFalse(hub.hub(reader,session,"view",entry).toString().contains(entry.link()));
        hub.hub(teacher,instructor,"remove",ref);
        assertEquals(0,db.queryForObject("select count(*) from saved_listings where learner=?",Integer.class,reader));
    }

    @Autowired ClassroomController classroom;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void classroomChecksMembershipAndScopesAnswers() {
        var host=UUID.randomUUID();
        var learner=UUID.randomUUID();
        var other=UUID.randomUUID();
        var instructor=student(host,"class_teacher").getSession();
        var pupil=student(learner,"pupil").getSession();
        var peer=student(other,"peer").getSession();
        db.update("update learners set instructor=true where id=?",host);
        var room=UUID.randomUUID();
        var second=UUID.randomUUID();
        for (var listing:java.util.List.of(room,second)) {
            db.update("insert into listings(id,author,category,title,summary,link,premium) values(?,?,'Live class','SQL','Practice','https://meeting.example.org/ExampleRoom',true)",listing,host);
        }
        var question=new ClassroomController.Action(null,"How does a join work?");
        assertThrows(ResponseStatusException.class,()->classroom.classroom(learner,pupil,room,"meeting",question));
        assertFalse(new MeetingOrigin("https://meeting.example.org").allows("https://meeting.example.org.other.test/ExampleRoom"));
        assertFalse(new MeetingOrigin("").allows("https://meeting.example.org/ExampleRoom"));
        assertThrows(ResponseStatusException.class,()->classroom.classroom(learner,pupil,room,"ask",question));
        db.update("update learners set premium_until=? where id in (?,?)",java.time.LocalDate.now(java.time.ZoneOffset.UTC),learner,other);
        assertEquals(java.util.Map.of("url","https://meeting.example.org/ExampleRoom"),classroom.classroom(learner,pupil,room,"meeting",question));
        classroom.classroom(learner,pupil,room,"ask",question);
        var id=db.queryForObject("select id from classroom_questions where listing=?",UUID.class,room);
        var reply=new ClassroomController.Action(id,"It combines matching rows.");
        assertThrows(ResponseStatusException.class,()->classroom.classroom(other,peer,room,"delete",reply));
        assertThrows(ResponseStatusException.class,()->classroom.classroom(learner,pupil,room,"answer",reply));
        assertThrows(ResponseStatusException.class,()->classroom.classroom(host,instructor,second,"answer",reply));
        classroom.classroom(host,instructor,room,"answer",reply);
        assertTrue(classroom.classroom(learner,pupil,room,"view",reply).toString().contains(reply.text()));
        db.update("update learners set premium_until=? where id=?",java.time.LocalDate.of(2000,1,1),learner);
        assertThrows(ResponseStatusException.class,()->classroom.classroom(learner,pupil,room,"view",reply));
        assertThrows(ResponseStatusException.class,()->classroom.classroom(learner,pupil,room,"meeting",reply));
        db.update("delete from listings where id=?",room);
        assertEquals(0,db.queryForObject("select count(*) from classroom_questions where listing=?",Integer.class,room));
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void testPaymentsRequireProviderConfirmationAndCannotUnlockPremium() {
        var learner=UUID.randomUUID();
        var other=UUID.randomUUID();
        var session=student(learner,"checkout_sample").getSession();
        var otherSession=student(other,"checkout_other").getSession();
        var env=new org.springframework.mock.env.MockEnvironment()
            .withProperty("RAZORPAY_TEST_KEY_ID","rzp_live_rejected")
            .withProperty("RAZORPAY_TEST_KEY_SECRET","fixture");
        var disabled=new TestCheckoutController(accounts,db,json,env);
        assertEquals(java.util.Map.of("enabled",false),disabled.checkout("view",learner,session));
        assertThrows(ResponseStatusException.class,()->disabled.checkout("create",learner,session));
        env.setProperty("RAZORPAY_TEST_KEY_ID","rzp_test_demo");
        var sandbox=new TestCheckoutController(accounts,db,json,env) {
            int created;
            final java.util.Map<String,Object> response=new java.util.HashMap<>();
            @Override tools.jackson.databind.JsonNode exchange(String path,java.util.Map<String,Object> body) {
                if(body!=null) {
                    created++;
                    response.putAll(body);
                    response.put("id","plink_demo");
                    response.put("status","created");
                    response.put("short_url","https://rzp.io/i/example");
                } else assertEquals("/plink_demo",path);
                return CommunityTest.this.json.valueToTree(response);
            }
        };
        var initial=sandbox.checkout("create",learner,session);
        assertEquals(initial,sandbox.checkout("create",learner,session));
        assertEquals(1,sandbox.created);
        assertThrows(ResponseStatusException.class,()->sandbox.checkout("verify",learner,otherSession));
        assertThrows(ResponseStatusException.class,()->sandbox.checkout("verify",other,otherSession));
        sandbox.response.put("status","paid");
        sandbox.response.put("amount_paid",1);
        assertThrows(ResponseStatusException.class,()->sandbox.checkout("verify",learner,session));
        sandbox.response.put("amount_paid",10000);
        sandbox.response.put("currency","USD");
        assertThrows(ResponseStatusException.class,()->sandbox.checkout("verify",learner,session));
        sandbox.response.put("currency","INR");
        Object ref=sandbox.response.put("reference_id","unrelated");
        assertThrows(ResponseStatusException.class,()->sandbox.checkout("verify",learner,session));
        sandbox.response.put("reference_id",ref);
        var result=(java.util.Map<?,?>)sandbox.checkout("verify",learner,session);
        assertEquals("paid",result.get("state"));
        assertFalse(result.containsKey("url"));
        assertEquals(result,sandbox.checkout("verify",learner,session));
        assertNull(db.queryForObject("select premium_until from learners where id=?",java.time.LocalDate.class,learner));
    }
}
