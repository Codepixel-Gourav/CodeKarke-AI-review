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
    record Profile(UUID id, String username, String name, String goal) {}
    record Edit(String name, String goal) {}
    record Progress(String slot, String payload, UUID revision, UUID previous) {}

    private synchronized void limit(String address) {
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
        return snapshot((UUID) session.getAttribute("learner"));
    }

    private Object snapshot(UUID id) {
        var profile = db.queryForObject("select username, display_name, goal from learners where id=?",
            (rs, n) -> new Profile(id, rs.getString(1), rs.getString(2), rs.getString(3)), id);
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
        if (action.equals("signup")) {
            id = UUID.randomUUID();
            try {
                db.update("insert into learners(id,username,password_hash,display_name) values(?,?,?,?)",
                    id, username, passwords.encode(password), username);
            } catch (DuplicateKeyException duplicate) {
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            }
        } else {
            var users = db.query("select id,password_hash from learners where username=?",
                (rs,n) -> Map.entry(rs.getObject(1, UUID.class), rs.getString(2)), username);
            if (!passwords.matches(password, users.isEmpty() ? dummy : users.get(0).getValue()) || users.isEmpty())
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            id = users.get(0).getKey();
        }
        var old = request.getSession(false);
        if (old != null) old.invalidate();
        request.getSession().setAttribute("learner", id);
        return snapshot(id);
    }

    private UUID require(HttpSession session, UUID expected) {
        if (!expected.equals(session.getAttribute("learner")))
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
        if (row.slot() == null || !row.slot().matches("codekarke[.](core-java|sql|spring-boot|ai-assisted-development|git|linux|networking|web|javascript|python)[.](progress|project)[.]v1") ||
            row.revision() == null || row.payload() == null || row.payload().length() > 32768)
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
