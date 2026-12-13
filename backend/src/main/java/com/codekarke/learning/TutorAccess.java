package com.codekarke.learning;

import java.util.UUID;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
class TutorAccess {
    private final JdbcTemplate db;
    TutorAccess(JdbcTemplate db) { this.db = db; }

    boolean allowed(HttpServletRequest request, boolean charge) {
        var session = request.getSession(false);
        if (session == null || !(session.getAttribute("learner") instanceof UUID id)) return false;
        var version = session.getAttribute("version");
        if (!charge) return db.queryForObject(
            "select count(*) from learners where id=? and session_version=? and tutor_allowed=true",
            Integer.class, id, version) == 1;
        return db.update("""
            update learners set tutor_count=case when tutor_day=current_date then tutor_count+1 else 1 end,
            tutor_day=current_date where id=? and session_version=? and tutor_allowed=true
            and (tutor_day is null or tutor_day<>current_date or tutor_count<20)
            """,id,version) == 1;
    }
}
