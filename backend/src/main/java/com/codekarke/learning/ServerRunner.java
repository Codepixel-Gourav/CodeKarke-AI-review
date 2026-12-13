package com.codekarke.learning;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@Component
class ServerRunner {
    private final Semaphore slots = new Semaphore(2);
    private final ObjectMapper json;
    private final String node;

    ServerRunner(ObjectMapper json, @Value("${JUDGE_NODE:}") String node) {
        this.json=json;
        this.node=node;
    }

    boolean enabled() { return !node.isBlank(); }

    List<Integer> run(String source,List<List<Integer>> tests) {
        if (!enabled()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (source==null || source.isBlank() || source.length()>4096)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (!slots.tryAcquire()) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
        Process child=null;
        try {
            Path script=Path.of("scripts/judge.mjs").toAbsolutePath();
            Path dependencies=Path.of("node_modules").toAbsolutePath();
            if (!Path.of(node).isAbsolute() || !Files.isExecutable(Path.of(node)) ||
                !Files.isRegularFile(script) || !Files.isDirectory(dependencies.resolve("quickjs-emscripten")))
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
            var builder = new ProcessBuilder(node,"--permission","--allow-fs-read="+script,
                "--allow-fs-read="+dependencies,"--max-old-space-size=80",script.toString());
            builder.environment().clear();
            builder.redirectError(ProcessBuilder.Redirect.DISCARD);
            child=builder.start();
            try (var input=child.getOutputStream()) {
                input.write(json.writeValueAsBytes(Map.of("source",source,"inputs",tests)));
            }
            if (!child.waitFor(6,TimeUnit.SECONDS) || child.exitValue()==2)
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY);
            if (child.exitValue()!=0) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
            try(var stream=child.getInputStream()) {
                Integer[] outputs=json.readValue(stream.readNBytes(1024),Integer[].class);
                if(outputs.length!=tests.size()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY);
                return Arrays.asList(outputs);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        } finally {
            if (child!=null && child.isAlive()) child.destroyForcibly();
            slots.release();
        }
    }
}
