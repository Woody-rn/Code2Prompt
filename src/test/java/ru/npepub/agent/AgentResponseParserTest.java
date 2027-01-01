package ru.npepub.agent;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import ru.npepub.dto.AgentToolCall;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AgentResponseParserTest {

    private AgentResponseParser parser;

    @BeforeEach
    void setUp() {
        parser = new AgentResponseParser();
    }

    @Test
    void shouldExtractJsonFromLastCodeBlock() {
        String html = """
                <html><body>
                  <pre><code>{"tool": "read_file", "args": {"path": "old.java"}}</code></pre>
                  <div>Думаю дальше...</div>
                  <pre><code class="language-json">{"tool": "patch_file", "args": {"path": "Main.java", "search": "a", "replace": "b"}}</code></pre>
                </body></html>
                """;

        AgentToolCall call = parser.parse(html);

        assertThat(call.tool()).isEqualTo("patch_file");
        assertThat(call.args()).containsEntry("path", "Main.java");
        assertThat(call.args()).containsEntry("search", "a");
        assertThat(call.args()).containsEntry("replace", "b");
    }

    @Test
    void shouldFallbackToBodyTextWhenNoCodeTagPresent() {
        String html = "<div>Вот команда: {\"tool\": \"done\", \"message\": \"Готово\"}</div>";

        AgentToolCall call = parser.parse(html);

        assertThat(call.tool()).isEqualTo("done");
        assertThat(call.message()).isEqualTo("Готово");
    }

    @Test
    void shouldSanitizeEscapedDollarSignsInJson() {
        String html = """
                <pre><code>{"tool": "done", "message": "Port: \\${SERVER_PORT:8080}"}</code></pre>
                """;

        AgentToolCall call = parser.parse(html);

        assertThat(call.tool()).isEqualTo("done");
        assertThat(call.message()).isEqualTo("Port: ${SERVER_PORT:8080}");
    }

    @Test
    void shouldThrowExceptionWhenNoJsonFound() {
        String html = "<div>Обычный текстовый ответ без JSON</div>";

        assertThatThrownBy(() -> parser.parse(html))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("No JSON object found");
    }
}
