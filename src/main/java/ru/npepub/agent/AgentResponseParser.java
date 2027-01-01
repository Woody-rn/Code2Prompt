package ru.npepub.agent;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import jakarta.inject.Singleton;
import ru.npepub.dto.AgentToolCall;


/**
 * Extracts and deserializes structured {@link AgentToolCall} commands from raw HTML chat responses.
 */
@Singleton
public class AgentResponseParser {

    private static final Logger log = LoggerFactory.getLogger(AgentResponseParser.class);
    private final ObjectMapper mapper = new ObjectMapper();

    /**
     * Parses raw HTML captured from the chat stream and extracts the last JSON tool call.
     *
     * @param rawHtml raw HTML payload from the chat network stream
     * @return deserialized {@link AgentToolCall}
     * @throws IllegalArgumentException if no valid JSON tool call can be extracted
     */
    public AgentToolCall parse(String rawHtml) {
        Document doc = Jsoup.parse(rawHtml);

        Element lastCode = doc.select("code").last();
        String candidate = lastCode != null ? lastCode.text().trim() : "";

        if (!candidate.startsWith("{")) {
            candidate = doc.body().text();
        }

        String json = extractJsonObject(candidate);
        log.debug("Extracted agent tool JSON: {}", json);

        try {
            String sanitizedJson = json.replace("\\$", "$");
            return mapper.readValue(sanitizedJson, AgentToolCall.class);
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to parse tool call JSON: " + json, e);
        }
    }

    /**
     * Extracts the outermost JSON object substring bounded by {@code '{'} and {@code '}'}.
     */
    private String extractJsonObject(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start == -1 || end == -1 || end <= start) {
            throw new IllegalArgumentException("No JSON object found in model response");
        }
        return text.substring(start, end + 1);
    }
}
