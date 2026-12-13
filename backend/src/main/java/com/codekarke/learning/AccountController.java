package com.codekarke.learning;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account")
class AccountController {
    private final JdbcTemplate db;
    private final Pbkdf2PasswordEncoder passwords = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    private final String dummy = passwords.encode(UUID.randomUUID().toString());
    private final Map<String, AtomicInteger> attempts = new ConcurrentHashMap<>();
    private long window;

    AccountController(JdbcTemplate db) { this.db = db; }

    record Credentials(String username, String password) {}
    record Profile(UUID id, String username, String name, String goal, boolean google) {}
    record Edit(String name, String goal) {}
    record Progress(String slot, String payload, UUID revision, UUID previous) {}

    synchronized void limit(String address) {
        long minute = System.currentTimeMillis() / 60000;
        if (window != minute) {
            attempts.clear();
            window = minute;
        }
        if (attempts.computeIfAbsent(address, key -> new AtomicInteger()).incrementAndGet() > 20)
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
    }

    @GetMapping
    Object account(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null || session.getAttribute("learner") == null) return Map.of();
        var id = (UUID) session.getAttribute("learner");
        if (!version(id).equals(session.getAttribute("version"))) {
            session.invalidate();
            return Map.of();
        }
        return snapshot(id);
    }

    private Object snapshot(UUID id) {
        var profile = db.queryForObject("select username, display_name, goal, google_subject is not null from learners where id=?",
            (rs, n) -> new Profile(id, rs.getString(1), rs.getString(2), rs.getString(3), rs.getBoolean(4)), id);
        var rows = db.query("select slot,payload,revision from learning_progress where learner=?",
            (rs, n) -> new Progress(rs.getString(1), rs.getString(2), rs.getObject(3, UUID.class), null), id);
        return Map.of("profile", profile, "rows", rows);
    }

    @PostMapping(path="/{action:signup|login}", headers="X-Student=guest", consumes="application/json")
    Object login(@PathVariable String action, @RequestBody Credentials input, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        String username = input.username() == null ? "" : input.username().strip().toLowerCase(Locale.ROOT);
        String password = input.password();
        if (!username.matches("[a-z0-9_]{3,32}") || password == null || password.length() < 12 || password.length() > 128)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        UUID id;
        int sessionVersion = 0;
        if (action.equals("signup")) {
            id = UUID.randomUUID();
            try {
                db.update("insert into learners(id,username,password_hash,display_name) values(?,?,?,?)",
                    id, username, passwords.encode(password), username);
            } catch (DuplicateKeyException duplicate) {
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            }
        } else {
            record Login(UUID id, String hash, int version) {}
            var users = db.query("select id,password_hash,session_version from learners where username=?",
                (rs,n) -> new Login(rs.getObject(1, UUID.class), rs.getString(2), rs.getInt(3)), username);
            if (!passwords.matches(password, users.isEmpty() ? dummy : users.get(0).hash()) || users.isEmpty())
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            id = users.get(0).id();
            sessionVersion = users.get(0).version();
        }
        return establish(request,id,sessionVersion);
    }

    Object establish(HttpServletRequest request,UUID id,int sessionVersion) {
        var old = request.getSession(false);
        if (old != null) old.invalidate();
        request.getSession().setAttribute("learner", id);
        request.getSession().setAttribute("version", sessionVersion);
        return snapshot(id);
    }

    record Recovery(String username, String code, String password) {}

    @PostMapping("/recovery-code")
    Object recoveryCode(@RequestHeader("X-Student") UUID expected, HttpSession session,
                        @RequestBody Credentials input, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        UUID id = require(session, expected);
        String hash = db.queryForObject("select password_hash from learners where id=?", String.class, id);
        if (input.password() == null || !passwords.matches(input.password(), hash))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        String code = UUID.randomUUID().toString();
        if (db.update("update learners set recovery_hash=? where id=? and password_hash=?",
                passwords.encode(code), id, hash) != 1) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return Map.of("code", code);
    }

    @PostMapping(path="/reset", headers="X-Student=guest", consumes="application/json")
    void reset(@RequestBody Recovery recovery, HttpServletRequest request) {
        limit(request.getRemoteAddr());
        if (recovery.password() == null || recovery.password().length() < 12 || recovery.password().length() > 128 ||
            recovery.username() == null || recovery.code() == null || recovery.code().length() != 36)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String username = recovery.username().strip().toLowerCase(Locale.ROOT);
        var hashes = db.queryForList("select recovery_hash from learners where username=? and recovery_hash is not null",
            String.class, username);
        if (!passwords.matches(recovery.code(), hashes.isEmpty() ? dummy : hashes.get(0)) || hashes.isEmpty() ||
            db.update("update learners set password_hash=?,recovery_hash=null,session_version=session_version+1 where username=? and recovery_hash=?",
                passwords.encode(recovery.password()), username, hashes.get(0)) != 1)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    private Integer version(UUID id) {
        return db.queryForObject("select session_version from learners where id=?", Integer.class, id);
    }

    UUID require(HttpSession session, UUID expected) {
        if (!expected.equals(session.getAttribute("learner")) || !version(expected).equals(session.getAttribute("version")))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return expected;
    }

    @PostMapping("/logout")
    void logout(@RequestHeader("X-Student") UUID expected, HttpSession session) {
        require(session, expected);
        session.invalidate();
    }

    @PostMapping("/profile")
    void profile(@RequestHeader("X-Student") UUID expected, HttpSession session, @RequestBody Edit edit) {
        UUID id = require(session, expected);
        if (edit.name() == null || edit.name().isBlank() || edit.name().length() > 60 ||
            edit.goal() == null || edit.goal().length() > 160) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("update learners set display_name=?,goal=? where id=?", edit.name().strip(), edit.goal().strip(), id);
    }

    @PostMapping("/progress")
    void save(@RequestHeader("X-Student") UUID expected, HttpSession session, @RequestBody Progress row) {
        UUID id = require(session, expected);
        if (row.slot() == null || !row.slot().matches("codekarke[.][a-z][a-z0-9-]{1,59}[.](progress|project)[.]v1") ||
            row.revision() == null || row.payload() == null || row.payload().length() > 32768)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String slug = row.slot().split("[.]")[1];
        if (!java.util.Set.of("core-java","sql","spring-boot","ai-assisted-development","git","linux","networking","web","javascript","python").contains(slug)
                && db.queryForObject("select count(*) from course_editions where slug=? and published is not null",Integer.class,slug)==0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (row.previous() == null) {
            try {
                db.update("insert into learning_progress(learner,slot,payload,revision) values(?,?,?,?)",
                    id, row.slot(), row.payload(), row.revision());
            } catch (DuplicateKeyException duplicate) {
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            }
        } else if (db.update("update learning_progress set payload=?,revision=? where learner=? and slot=? and revision=?",
                row.payload(), row.revision(), id, row.slot(), row.previous()) != 1)
            throw new ResponseStatusException(HttpStatus.CONFLICT);
    }
}
