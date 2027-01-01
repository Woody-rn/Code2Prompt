package ru.npepub.agent;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import ru.npepub.di.ContainerDI;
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
        ContainerDI container = new ContainerDI();
        executor = container.get(AgentToolExecutor.class);
    }

    @Test
    void shouldReadFileWithLineNumbersAndXmlTags(@TempDir Path projectDir) throws Exception {
        Files.writeString(projectDir.resolve("Hello.java"), "package demo;\n\nclass Hello {}");

        AgentToolCall call = new AgentToolCall("read_file", Map.of("path", "Hello.java"), null);
        AgentStepResponse res = executor.execute(projectDir, call);

        assertThat(res.status()).isEqualTo("continue");
        assertThat(res.replyFilename()).isEqualTo("tool_read_file.txt");
        assertThat(res.replyContent()).contains("<file path=\"Hello.java\" lines=\"1-3\" totalLines=\"3\">");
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
    void shouldPreventOverwritingExistingFileWithoutFlag(@TempDir Path projectDir) throws Exception {
        Path file = projectDir.resolve("Existing.java");
        Files.writeString(file, "original");

        AgentToolCall blocked = new AgentToolCall("write_file", Map.of(
                "path", "Existing.java",
                "content", "new content"
        ), null);
        assertThat(executor.execute(projectDir, blocked).status()).isEqualTo("error");
        assertThat(Files.readString(file)).isEqualTo("original");

        AgentToolCall allowed = new AgentToolCall("write_file", Map.of(
                "path", "Existing.java",
                "content", "new content",
                "overwrite", true
        ), null);
        assertThat(executor.execute(projectDir, allowed).status()).isEqualTo("continue");
        assertThat(Files.readString(file)).isEqualTo("new content");
    }

    @Test
    void shouldListFilesAndSearchCode(@TempDir Path projectDir) throws Exception {
        Files.createDirectories(projectDir.resolve("src"));
        Files.writeString(projectDir.resolve("src/App.java"), "public class App {\n    void runAgent() {}\n}");

        AgentStepResponse listRes = executor.execute(projectDir, new AgentToolCall("list_files", Map.of(), null));
        assertThat(listRes.status()).isEqualTo("continue");
        assertThat(listRes.replyContent()).contains("src/App.java");

        AgentStepResponse searchRes = executor.execute(projectDir, new AgentToolCall("search_code", Map.of("query", "runAgent"), null));
        assertThat(searchRes.status()).isEqualTo("continue");
        assertThat(searchRes.replyContent()).contains("src/App.java:2: void runAgent() {}");
    }

    @Test
    void shouldBlockDisallowedCommands(@TempDir Path projectDir) {
        AgentStepResponse res = executor.execute(projectDir, new AgentToolCall("run_command", Map.of("command", "rm -rf /"), null));
        assertThat(res.status()).isEqualTo("error");
        assertThat(res.replyContent()).contains("Command is not allowed");
    }

    @Test
    void shouldBlockPathTraversalOutsideProjectRoot(@TempDir Path projectDir) {
        AgentStepResponse res = executor.execute(projectDir, new AgentToolCall("read_file", Map.of("path", "../secret.txt"), null));
        assertThat(res.status()).isEqualTo("error");
        assertThat(res.replyContent()).contains("Access denied outside project root");
    }
}
