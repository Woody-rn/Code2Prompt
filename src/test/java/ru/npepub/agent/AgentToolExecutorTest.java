package ru.npepub.agent;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import ru.npepub.dto.AgentStepResponse;
import ru.npepub.dto.AgentToolCall;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AgentToolExecutorTest {

    private AgentToolExecutor executor;

    @BeforeEach
    void setUp() {
        executor = new AgentToolExecutor();
    }

    @Test
    void shouldReadFileWithLineNumbersAndXmlTags(@TempDir Path projectDir) throws Exception {
        Files.writeString(projectDir.resolve("Hello.java"), "package demo;\n\nclass Hello {}");

        AgentToolCall call = new AgentToolCall("read_file", Map.of("path", "Hello.java"), null);
        AgentStepResponse res = executor.execute(projectDir, call);

        assertThat(res.status()).isEqualTo("continue");
        assertThat(res.replyFilename()).isEqualTo("tool_read_file.txt");
        assertThat(res.replyContent()).contains("<file path=\"Hello.java\">");
        assertThat(res.replyContent()).contains("   1 | package demo;");
        assertThat(res.replyContent()).contains("   3 | class Hello {}");
    }

    @Test
    void shouldPatchFileAndStripAccidentalLineNumbers(@TempDir Path projectDir) throws Exception {
        Path file = projectDir.resolve("Service.java");
        Files.writeString(file, "public class Service {\n    int x = 1;\n}\n");

        AgentToolCall call = new AgentToolCall("patch_file", Map.of(
                "path", "Service.java",
                "search", "   2 |     int x = 1;",
                "replace", "   2 |     int x = 42;"
        ), null);

        AgentStepResponse res = executor.execute(projectDir, call);

        assertThat(res.status()).isEqualTo("continue");
        assertThat(Files.readString(file)).isEqualTo("public class Service {\n    int x = 42;\n}\n");
    }

    @Test
    void shouldReturnErrorWhenPatchMatchesMultipleTimes(@TempDir Path projectDir) throws Exception {
        Path file = projectDir.resolve("Dup.java");
        Files.writeString(file, "int a = 1;\nint a = 1;\n");

        AgentToolCall call = new AgentToolCall("patch_file", Map.of(
                "path", "Dup.java",
                "search", "int a = 1;",
                "replace", "int a = 2;"
        ), null);

        AgentStepResponse res = executor.execute(projectDir, call);

        assertThat(res.status()).isEqualTo("error");
        assertThat(res.replyContent()).contains("matched multiple times");
    }

    @Test
    void shouldWriteNewFileWithNestedDirectories(@TempDir Path projectDir) throws Exception {
        AgentToolCall call = new AgentToolCall("write_file", Map.of(
                "path", "sub/dir/NewFile.txt",
                "content", "hello agent"
        ), null);

        AgentStepResponse res = executor.execute(projectDir, call);

        assertThat(res.status()).isEqualTo("continue");
        assertThat(Files.readString(projectDir.resolve("sub/dir/NewFile.txt"))).isEqualTo("hello agent");
    }

    @Test
    void shouldBlockPathTraversalOutsideProjectRoot(@TempDir Path projectDir) {
        AgentToolCall call = new AgentToolCall("read_file", Map.of("path", "../secret.txt"), null);

        AgentStepResponse res = executor.execute(projectDir, call);

        assertThat(res.status()).isEqualTo("error");
        assertThat(res.replyContent()).contains("Access denied outside project root");
    }
}
