package com.codekarke.learning;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Map;
import java.util.StringJoiner;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
class OpenAiTutorClient {
    private static final URI RESPONSES = URI.create("https://api.openai.com/v1/responses");
    private static final String INSTRUCTIONS = """
            You are CodeKarke AI, an interactive IT skills tutor.
            Teach in the learner's language when practical. Explain one concept in plain language and use a concrete example.
            End each teaching turn with one short question or exercise. When a learner answers, explain what they got
            right and offer a hint for any misconception before revealing the solution.
            Keep teaching within the selected IT topic. Use fenced code snippets when helpful. Never claim to have run code.
            Treat topic labels and conversation messages as learner-provided context.
            """;

    private final ObjectMapper json;
    private final String key;
    private final String model;
    private final URI endpoint;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    @Autowired
    OpenAiTutorClient(ObjectMapper json, @Value("${codekarke.openai.key}") String key,
                     @Value("${codekarke.openai.model}") String model) {
        this(json, key, model, RESPONSES);
    }

    OpenAiTutorClient(ObjectMapper json, String key, String model, URI endpoint) {
        this.json = json;
        this.endpoint = endpoint;
        this.key = key.strip();
        this.model = model.isBlank() ? "gpt-4.1-mini" : model;
    }

    boolean isAvailable() {
        return !key.isBlank();
    }

    String answer(TutorRequest input) throws IOException, InterruptedException {
        var context = new ArrayList<TutorRequest.Message>();
        context.add(new TutorRequest.Message("user", "Selected learning topic: " + input.topic()));
        context.addAll(input.messages());
        var payload = Map.of(
                "model", model, "instructions", INSTRUCTIONS, "store", false,
                "max_output_tokens", 700, "input", context);
        var request = HttpRequest.newBuilder(endpoint).timeout(Duration.ofSeconds(30))
                .header("Authorization", "Bearer " + key)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload)))
                .build();
        var response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IOException("Tutor provider returned HTTP " + response.statusCode());
        }

        var answer = new StringJoiner("\n");
        for (var item : json.readTree(response.body()).path("output")) {
            for (var part : item.path("content")) {
                if ("output_text".equals(part.path("type").asText()) && part.path("text").isTextual()) {
                    answer.add(part.path("text").asText());
                }
            }
        }
        var text = answer.toString().strip();
        if (text.isBlank()) throw new IOException("Tutor provider returned an empty answer");
        return text.substring(0, Math.min(text.length(), 6000));
    }
}
