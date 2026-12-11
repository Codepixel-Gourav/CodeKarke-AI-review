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

class OpenAiTutorClientTest {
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
            var tutor = new OpenAiTutorClient(json, "test-token", "test-model", endpoint);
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
}
