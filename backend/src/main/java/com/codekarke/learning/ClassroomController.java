package com.codekarke.learning;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account/classroom")
class ClassroomController {
    private final AccountController accounts;
    private final JdbcTemplate db;
    private final String admin;
    private final MeetingOrigin meeting;

    ClassroomController(AccountController accounts, JdbcTemplate db, @Value("${ADMIN_LEARNER_ID:}") String admin, MeetingOrigin meeting) {
        this.meeting=meeting;
        this.accounts=accounts;
        this.db=db;
        this.admin=admin;
    }

    record Action(UUID id,String text) {}
    record Question(UUID id,String author,String question,String answer,boolean mine) {}
    record Access(boolean moderator,boolean premium,LocalDate until,String link) {}

    @PostMapping("/{room}/{action}")
    Object classroom(@RequestHeader("X-Student") UUID student,HttpSession session,
                     @PathVariable UUID room,@PathVariable String action,@RequestBody Action input) {
        accounts.require(session,student);
        var forbidden=new ResponseStatusException(HttpStatus.FORBIDDEN);
        var invalid=new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var access=db.query("""
            select p.author,l.instructor,p.premium,l.premium_until,p.link
            from listings p cross join learners l
            where p.id=? and p.category='Live class' and l.id=?
            """,(rs,n)->new Access(student.toString().equals(admin) ||
                (student.equals(rs.getObject(1,UUID.class)) && rs.getBoolean(2)),
                rs.getBoolean(3),rs.getObject(4,LocalDate.class),rs.getString(5)),room,student)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (access.premium() && !access.moderator() && (access.until()==null ||
            access.until().isBefore(LocalDate.now(ZoneOffset.UTC)))) throw forbidden;

        String body=input.text()==null?"":input.text().strip();
        switch(action) {
            case "meeting" -> {
                if (!meeting.allows(access.link())) throw forbidden;
                return Map.of("url",access.link());
            }
            case "view" -> {}
            case "ask" -> {
                if (body.isBlank() || body.length()>600) throw invalid;
                accounts.limit("classroom-"+student);
                db.update("insert into classroom_questions(id,listing,student,question) values(?,?,?,?)",
                    UUID.randomUUID(),room,student,body);
            }
            case "answer" -> {
                if (!access.moderator()) throw forbidden;
                if (body.isBlank() || body.length()>1800) throw invalid;
                if(db.update("update classroom_questions set answer=? where listing=? and id=?",body,room,input.id())==0)
                    throw invalid;
            }
            case "delete" -> {
                if(db.update("delete from classroom_questions where listing=? and id=? and (student=? or ?)",
                    room,input.id(),student,access.moderator())==0) throw forbidden;
            }
            default -> throw invalid;
        }
        var questions=db.query("""
            select q.id,l.username,q.question,q.answer,q.student from classroom_questions q
            join learners l on q.student=l.id where q.listing=? order by q.created desc,q.id limit 100
            """,(rs,n)->new Question(rs.getObject(1,UUID.class),rs.getString(2),rs.getString(3),
                rs.getString(4),student.equals(rs.getObject(5,UUID.class))),room);
        return Map.of("moderator",access.moderator(),"questions",questions);
    }
}
