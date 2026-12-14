package com.codekarke.learning;

import java.net.URI;
import java.time.*;
import java.util.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account/hub")
class HubController {
    private final AccountController accounts;
    private final JdbcTemplate db;
    private final String admin;
    private final MeetingOrigin meeting;

    HubController(AccountController accounts, JdbcTemplate db, @Value("${ADMIN_LEARNER_ID:}") String admin, MeetingOrigin meeting) {
        this.meeting=meeting;
        this.accounts=accounts;
        this.db=db;
        this.admin=admin;
    }

    record Entry(UUID id, String category, String title, String summary, String link, Long eventTime, Boolean premium) {}
    record Listing(Entry entry, String author, boolean editable, boolean saved, Integer saves, boolean video) {}

    private void validate(Entry e) {
        var bad = new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (e.category()==null || !Set.of("Lecture","Live class","Job","Internship").contains(e.category())
            || e.title()==null || e.title().isBlank() || e.title().length()>120 ||
            e.summary()==null || e.summary().isBlank() || e.summary().length()>1500 ||
            e.link()==null || e.link().length()>1024 ||
            ("Live class".equals(e.category()) && (e.eventTime()==null || e.eventTime()<System.currentTimeMillis()
                || e.eventTime()>Instant.now().plus(Duration.ofDays(730)).toEpochMilli())) ||
            (Boolean.TRUE.equals(e.premium()) && Set.of("Job","Internship").contains(e.category()))) throw bad;
        try {
            var link = URI.create(e.link());
            if (!"https".equals(link.getScheme()) || link.getHost()==null || link.getUserInfo()!=null) throw bad;
        } catch (IllegalArgumentException ex) { throw bad; }
    }

    record Metrics(String title,String category,int saves,int questions,int answered) {}

    @PostMapping("/{action}")
    Object hub(@RequestHeader("X-Student") UUID id, HttpSession session,
               @PathVariable String action, @RequestBody Entry input) {
        accounts.require(session,id);
        boolean manager = id.toString().equals(admin);
        boolean instructor = manager || Boolean.TRUE.equals(db.queryForObject("select instructor from learners where id=?",Boolean.class,id));
        var expiry = db.queryForObject("select premium_until from learners where id=?",LocalDate.class,id);
        boolean active = expiry!=null && !expiry.isBefore(LocalDate.now(ZoneOffset.UTC));
        var forbidden = new ResponseStatusException(HttpStatus.FORBIDDEN);
        switch (action) {
            case "view" -> {}
            case "publish" -> {
                if (!instructor) throw forbidden;
                validate(input);
                Long event = "Live class".equals(input.category()) ? input.eventTime() : null;
                if (input.id()==null) {
                    db.update("insert into listings(id,author,category,title,summary,link,event_time,premium) values(?,?,?,?,?,?,?,?)",
                        UUID.randomUUID(),id,input.category(),input.title(),input.summary(),input.link(),event,Boolean.TRUE.equals(input.premium()));
                } else if (db.update("""
                    update listings set category=?,title=?,summary=?,link=?,event_time=?,premium=?
                    where id=? and (author=? or ?)
                    """,input.category(),input.title(),input.summary(),input.link(),event,Boolean.TRUE.equals(input.premium()),input.id(),id,manager)==0)
                    throw forbidden;
            }
            case "remove" -> {
                if (!instructor || db.update("delete from listings where id=? and (author=? or ?)",input.id(),id,manager)==0)
                    throw forbidden;
            }
            case "save" -> {
                try {
                    db.update("insert into saved_listings(learner,listing) select ?,id from listings where id=?",id,input.id());
                } catch (DuplicateKeyException alreadySaved) { /* Idempotent bookmark. */ }
            }
            case "unsave" -> db.update("delete from saved_listings where learner=? and listing=?",id,input.id());
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        var items = db.query("""
            select p.id,p.category,p.title,p.summary,p.link,p.event_time,p.premium,p.author,l.username,
            exists(select 1 from saved_listings s where s.listing=p.id and s.learner=?),
            (select count(*) from saved_listings s where s.listing=p.id)
            from listings p join learners l on l.id=p.author order by p.created desc
            """,(rs,n)->{
                boolean editable = manager || (instructor && id.equals(rs.getObject(8,UUID.class)));
                boolean premium = rs.getBoolean(7);
                String link = !premium || active || editable ? rs.getString(5) : null;
                var entry = new Entry(rs.getObject(1,UUID.class),rs.getString(2),rs.getString(3),rs.getString(4),
                    link,rs.getObject(6,Long.class),premium);
                return new Listing(entry,rs.getString(9),editable,rs.getBoolean(10),editable?rs.getInt(11):null,
                    "Live class".equals(entry.category()) && meeting.allows(link));
            },id);
        boolean global = manager || Boolean.TRUE.equals(db.queryForObject("select analyst from learners where id=?",Boolean.class,id));
        var metrics = global || instructor ? db.query("""
            select p.title,p.category,
            (select count(*) from saved_listings s where s.listing=p.id),
            (select count(*) from classroom_questions q where q.listing=p.id),
            (select count(*) from classroom_questions q where q.listing=p.id and q.answer is not null)
            from listings p where p.author=? or ? order by p.created desc
            """,(rs,n)->new Metrics(rs.getString(1),rs.getString(2),rs.getInt(3),rs.getInt(4),rs.getInt(5)),id,global)
            : List.<Metrics>of();
        return Map.of("metrics",metrics,"global",global,"items",items,"instructor",instructor,"active",active,"until",expiry==null?"":expiry.toString());
    }
}
