package com.codekarke.learning;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
final class MeetingOrigin {
    private final String origin;

    MeetingOrigin(@Value("${JITSI_ORIGIN:}") String configured) {
        String candidate=configured.strip().replaceFirst("/$","");
        origin=candidate.matches("https://[a-zA-Z0-9.-]+") &&
            URI.create(candidate).getHost()!=null ? candidate : "";
    }

    String source() { return origin.isEmpty() ? "'none'" : origin; }

    boolean allows(String url) {
        if (origin.isEmpty() || url==null || !url.startsWith(origin+"/")) return false;
        return url.substring(origin.length()+1).matches("[a-zA-Z0-9_-]{6,128}");
    }
}
