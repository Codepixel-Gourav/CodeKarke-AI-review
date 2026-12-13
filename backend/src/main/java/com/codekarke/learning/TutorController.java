package com.codekarke.learning;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Semaphore;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@RestController
class TutorController {
    private static final int MAX_BODY_BYTES = 192_000;
    private static final Set<String> LOOPBACK = Set.of("localhost", "127.0.0.1", "::1", "[::1]", "0:0:0:0:0:0:0:1");
    private final ObjectMapper json;
    private final TutorClient tutor;
    private final boolean localTutorEnabled;
    @org.springframework.beans.factory.annotation.Autowired(required=false)
    private TutorAccess accounts;
    private final Semaphore activeRequests = new Semaphore(4);
    private long windowStart;
    private int requestCount;

    TutorController(ObjectMapper json, TutorClient tutor,
                    @Value("${codekarke.tutor.local-enabled:true}") boolean localTutorEnabled) {
        this.json = json;
        this.tutor = tutor;
        this.localTutorEnabled = localTutorEnabled;
    }

    @GetMapping("/healthz")
    Map<String, String> health() {
        return Map.of("status", "ok");
    }

    @GetMapping("/api/tutor")
    ResponseEntity<Map<String, Object>> availability(HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(Map.of("available", tutorPermitted(request) && tutor.isAvailable(), "provider", tutor.provider()));
    }

    @PostMapping(path = "/api/tutor", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Map<String, String>> teach(HttpServletRequest request) throws IOException {
        var origin = request.getHeader(HttpHeaders.ORIGIN);
        var host = request.getHeader(HttpHeaders.HOST);
        if (origin != null && !origin.equals("https://" + host) && !origin.equals("http://" + host)) {
            return error(403, "Origin not allowed.");
        }
        if (!tutorPermitted(request)) {
            return error(403, "Live tutoring requires an approved account.");
        }
        if (!tutor.isAvailable()) {
            return error(503, "The AI tutor is offline. Ask the site operator to configure the AI provider.");
        }
        if (request.getContentLengthLong() > MAX_BODY_BYTES) return tooLarge();
        byte[] body = request.getInputStream().readNBytes(MAX_BODY_BYTES + 1);
        if (body.length > MAX_BODY_BYTES) return tooLarge();

        TutorRequest input;
        try {
            input = json.readValue(body, TutorRequest.class);
        } catch (JacksonException exception) {
            return error(400, "Tutor request is invalid.");
        }
        if (input == null || !input.isValid()) return error(400, "Enter a topic and a valid conversation.");
        if (!activeRequests.tryAcquire()) return busy();

        try {
            if (!takeRequest()) return busy();
            if (!localTutorEnabled && !accounts.allowed(request, true))
                return error(429, "Daily tutor allowance reached. Try again tomorrow.");
            return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .body(Map.of("text", tutor.answer(input)));
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return error(502, "The tutor could not respond. Try again shortly.");
        } catch (IOException | JacksonException exception) {
            return error(502, "The AI provider could not respond. Try again shortly.");
        } finally {
            activeRequests.release();
        }
    }

    private boolean tutorPermitted(HttpServletRequest request) {
        if (!localTutorEnabled) return accounts != null && accounts.allowed(request, false);
        return LOOPBACK.contains(request.getRemoteAddr())
                && LOOPBACK.contains(request.getServerName());
    }

    private synchronized boolean takeRequest() {
        long now = System.nanoTime();
        if (requestCount == 0 || now - windowStart >= 60_000_000_000L) {
            windowStart = now;
            requestCount = 0;
        }
        if (requestCount >= 24) return false;
        requestCount++;
        return true;
    }

    private ResponseEntity<Map<String, String>> tooLarge() {
        return error(413, "Tutor request is too large.");
    }

    private ResponseEntity<Map<String, String>> busy() {
        return ResponseEntity.status(429).cacheControl(CacheControl.noStore())
                .header(HttpHeaders.RETRY_AFTER, "60").body(Map.of("error", "The tutor is busy. Try again shortly."));
    }

    private ResponseEntity<Map<String, String>> error(int status, String message) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(Map.of("error", message));
    }
}
