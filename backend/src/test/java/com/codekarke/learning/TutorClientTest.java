package com.codekarke.learning;

import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

class TutorClientTest {
    @Test
    void buildsProviderRequestAndReadsTutorReply() throws Exception {
        var json = new ObjectMapper();
        var received = new AtomicReference<JsonNode>();
        var authorization = new AtomicReference<String>();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/responses", exchange -> {
            try (exchange) {
                authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
                received.set(json.readTree(exchange.getRequestBody()));
                byte[] response = """
                        {"output":[{"type":"message","content":[{"type":"output_text","text":"What does WHERE filter?"}]}]}
                        """.getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, response.length);
                exchange.getResponseBody().write(response);
            }
        });
        server.start();
        try {
            var endpoint = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/responses");
            var tutor = new TutorClient(json, "test-token", "test-model", endpoint, false);
            var request = new TutorRequest("SQL / Filtering", List.of(new TutorRequest.Message("user", "Quiz me.")));
            assertEquals("What does WHERE filter?", tutor.answer(request));
            assertEquals("Bearer test-token", authorization.get());
            assertEquals("test-model", received.get().path("model").asText());
            assertFalse(received.get().path("store").asBoolean(true));
            assertEquals("Selected learning topic: SQL / Filtering", received.get().path("input").get(0).path("content").asText());
            assertEquals("Quiz me.", received.get().path("input").get(1).path("content").asText());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void selectsGroqAndSendsChatMessagesToTheConfiguredProvider() throws Exception {
        var json = new ObjectMapper();
        assertEquals("Groq", new TutorClient(json, "openai", "", "groq", "").provider());
        assertEquals("OpenAI", new TutorClient(json, "openai", "", " ", "").provider());
        assertFalse(new TutorClient(json, "", "", "", "").isAvailable());
        var received = new AtomicReference<JsonNode>();
        var authorization = new AtomicReference<String>();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/chat/completions", exchange -> {
            try (exchange) {
                authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
                received.set(json.readTree(exchange.getRequestBody()));
                var response = """
                    {"choices":[{"message":{"content":"  A loop repeats.  "}}]}
                    """.getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(200, response.length);
                exchange.getResponseBody().write(response);
            }
        });
        server.start();
        try {
            var endpoint = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/chat/completions");
            var tutor = new TutorClient(json, "local-test", "", endpoint, true);
            var request = new TutorRequest("Loops", List.of(new TutorRequest.Message("user", "Explain")));
            assertEquals("A loop repeats.", tutor.answer(request));
            assertEquals("Bearer local-test", authorization.get());
            var payload = received.get();
            assertEquals("openai/gpt-oss-20b", payload.path("model").asString());
            assertEquals("system", payload.path("messages").path(0).path("role").asString());
            assertEquals("Selected learning topic: Loops", payload.path("messages").path(1).path("content").asString());
            assertEquals("Explain", payload.path("messages").path(2).path("content").asString());
            assertFalse(payload.has("input"));
        } finally {
            server.stop(0);
        }
    }
}
