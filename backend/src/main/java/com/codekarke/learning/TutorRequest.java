package com.codekarke.learning;

import java.util.List;

record TutorRequest(String topic, List<Message> messages) {
    record Message(String role, String content) {}

    boolean isValid() {
        if (topic == null || topic.isBlank() || topic.length() > 160 || messages == null
                || messages.isEmpty() || messages.size() > 9 || messages.size() % 2 == 0) {
            return false;
        }
        for (int index = 0; index < messages.size(); index++) {
            var message = messages.get(index);
            boolean user = index % 2 == 0;
            if (message == null || !(user ? "user" : "assistant").equals(message.role())
                    || message.content() == null || message.content().isBlank()
                    || message.content().length() > (user ? 1500 : 6000)) {
                return false;
            }
        }
        return true;
    }
}
