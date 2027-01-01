package ru.npepub.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.inject.Inject;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import ru.npepub.config.ConfigPort;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Implementation of PromptAssistant using Ollama REST API.
 */
@Singleton
class PromptAssistantOllama implements PromptAssistant {

    private static final Logger log = LoggerFactory.getLogger(PromptAssistantOllama.class);

    @Inject
    private ConfigPort configPort;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public String improve(String text) {
        String prompt = "Перепиши этот промпт для AI-модели. Сделай его подробнее, конкретнее и эффективнее. " +
                "Верни ТОЛЬКО готовый текст промпта, без объяснений и комментариев.\n\n" + text;
        return generate(prompt);
    }

    @Override
    public String expand(String text) {
        String prompt = "Разверни эту короткую фразу в полноценный промпт для анализа кода проекта. " +
                "Верни ТОЛЬКО готовый текст промпта, без объяснений и комментариев.\n\n" + text;
        return generate(prompt);
    }

    @Override
    public String generateName(String text) {
        String prompt = "Придумай короткое имя (2-4 слова) для этого шаблона промпта. " +
                "Верни ТОЛЬКО имя, без пояснений.\n\n" + text;
        return generate(prompt);
    }

    @Override
    public boolean isAvailable() {
        try {
            AssistantConfig config = configPort.load().assistant();
            if (!config.enabled()) return false;

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(config.endpoint() + "/api/tags"))
                    .timeout(Duration.ofSeconds(2))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            return response.statusCode() == 200;
        } catch (Exception e) {
            log.warn("Assistant is not available: {}", e.getMessage());
            return false;
        }
    }

    private String generate(String prompt) {
        try {
            AssistantConfig config = configPort.load().assistant();
            if (!config.enabled()) {
                return "";
            }

            String json = String.format(
                    "{\"model\":\"%s\",\"prompt\":\"%s\",\"stream\":false}",
                    config.model(),
                    escapeJson(prompt)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(config.endpoint() + "/api/generate"))
                    .timeout(Duration.ofMinutes(5))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                log.warn("Ollama returned status {}", response.statusCode());
                return "";
            }

            JsonNode node = mapper.readTree(response.body());
            return node.get("response").asText();
        } catch (Exception e) {
            log.error("Failed to generate assistant response", e);
            return "";
        }
    }

    private String escapeJson(String text) {
        return text.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}