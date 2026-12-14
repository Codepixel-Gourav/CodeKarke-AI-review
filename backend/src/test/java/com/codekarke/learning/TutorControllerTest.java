package com.codekarke.learning;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import tools.jackson.databind.ObjectMapper;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TutorController.class)
@Import({ResponseHeaders.class, MeetingOrigin.class, TutorControllerTest.TestBeans.class})
class TutorControllerTest {
    private static final String QUESTION = """
            {"topic":"Core Java / Loops","messages":[{"role":"user","content":"Teach me in Hindi."}]}
            """;

    @Autowired MockMvc mvc;
    @Autowired TestTutor tutor;

    @BeforeEach
    void resetProvider() {
        tutor.available = false;
        tutor.calls = 0;
    }

    @TestConfiguration
    static class TestBeans {
        @Bean
        TestTutor tutor(ObjectMapper mapper) {
            return new TestTutor(mapper);
        }
    }

    static class TestTutor extends TutorClient {
        boolean available;
        int calls;

        TestTutor(ObjectMapper mapper) {
            super(mapper, "", "test-model", "", "");
        }

        @Override
        boolean isAvailable() {
            return available;
        }

        @Override
        String answer(TutorRequest request) {
            calls++;
            return request.topic() + ": " + request.messages().get(0).content();
        }
    }

    @Test
    void healthAndOfflineAvailabilityWorkWithoutProviderCredentials() throws Exception {
        mvc.perform(get("/healthz"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(jsonPath("$.status").value("ok"));
        mvc.perform(get("/api/tutor"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.available").value(false));
        mvc.perform(post("/api/tutor").contentType(MediaType.APPLICATION_JSON).content(QUESTION))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").isString());
    }

    @Test
    void sendsValidatedLessonAndQuestionToTutor() throws Exception {
        tutor.available = true;
        mvc.perform(post("/api/tutor").contentType(MediaType.APPLICATION_JSON).content(QUESTION))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.text").value("Core Java / Loops: Teach me in Hindi."));
    }

    @Test
    void disabledTutorRejectsEvenLoopbackWithConfiguredProvider() throws Exception {
        tutor.available = true;
        var disabled = new TutorController(new ObjectMapper(), tutor, false);
        var request = new MockHttpServletRequest();
        assertEquals(Boolean.FALSE, disabled.availability(request).getBody().get("available"));
        assertEquals(403, disabled.teach(request).getStatusCode().value());
        assertEquals(0, tutor.calls);
    }

    @Test
    void blocksPublicTutorWithoutCallingProvider() throws Exception {
        tutor.available = true;
        mvc.perform(get("/api/tutor").with(request -> {
                    request.setRemoteAddr("192.0.2.42");
                    return request;
                }))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));
        mvc.perform(post("/api/tutor").with(request -> {
                    request.setServerName("learn.example");
                    return request;
                }).contentType(MediaType.APPLICATION_JSON).content(QUESTION))
                .andExpect(status().isForbidden());
        assertEquals(0, tutor.calls);
    }

    @Test
    void rejectsCrossOriginAndInvalidRequests() throws Exception {
        mvc.perform(post("/api/tutor").header(HttpHeaders.ORIGIN, "https://elsewhere.example")
                        .contentType(MediaType.APPLICATION_JSON).content(QUESTION))
                .andExpect(status().isForbidden());
        tutor.available = true;
        mvc.perform(post("/api/tutor").contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/tutor").contentType(MediaType.APPLICATION_JSON)
                        .content(QUESTION.replace("\"user\"", "\"system\"")))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/tutor").contentType(MediaType.APPLICATION_JSON).content("x".repeat(192_001)))
                .andExpect(status().is(413));
        assertEquals(0, tutor.calls);
    }
}
