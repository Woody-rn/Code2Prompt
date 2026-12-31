package ru.npepub.agent.tool;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import ru.npepub.di.api.C2PComponent;
import ru.npepub.dto.AgentStepResponse;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * Executes allowlisted build, test, or read-only git commands inside the project root directory.
 */
@C2PComponent
public class RunCommandTool implements AgentToolHandler {

    private static final Logger log = LoggerFactory.getLogger(RunCommandTool.class);

    private static final List<String> ALLOWED_COMMAND_PREFIXES = List.of(
            "gradlew", "./gradlew", "gradlew.bat",
            "mvn", "./mvnw", "mvnw.cmd",
            "npm ", "npx ",
            "git status", "git diff", "git log"
    );

    private static final int COMMAND_TIMEOUT_SECONDS = 60;
    private static final int MAX_OUTPUT_LINES = 150;

    @Override
    public String toolName() {
        return "run_command";
    }

    @Override
    public AgentStepResponse execute(Path projectRoot, Map<String, Object> args) throws Exception {
        String command = args.get("command") != null ? String.valueOf(args.get("command")).trim() : "";
        if (command.isEmpty()) {
            return AgentStepResponse.error("Command must not be empty.");
        }
        if (!isCommandAllowed(command)) {
            return AgentStepResponse.error(
                    "Command is not allowed: '" + command + "'. Allowed prefixes: " + ALLOWED_COMMAND_PREFIXES
            );
        }

        boolean isWindows = System.getProperty("os.name").toLowerCase(Locale.ROOT).contains("win");
        ProcessBuilder pb = isWindows
                ? new ProcessBuilder("cmd.exe", "/c", "chcp 65001 > nul && " + command)
                : new ProcessBuilder("sh", "-c", command);

        pb.directory(projectRoot.toAbsolutePath().normalize().toFile());
        pb.redirectErrorStream(true);

        log.info("Agent run_command started: {}", command);
        Process process = pb.start();
        process.getOutputStream().close();

        List<String> outputLines = new ArrayList<>();
        Thread readerThread = new Thread(() -> {
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    outputLines.add(line);
                }
            } catch (Exception ignored) {
            }
        });
        readerThread.start();

        boolean finished = process.waitFor(COMMAND_TIMEOUT_SECONDS, TimeUnit.SECONDS);
        if (!finished) {
            process.descendants().forEach(ProcessHandle::destroyForcibly);
            process.destroyForcibly();
            return AgentStepResponse.error("Command timed out after " + COMMAND_TIMEOUT_SECONDS + "s: " + command);
        }
        readerThread.join(2000);

        int exitCode = process.exitValue();
        int fromIdx = Math.max(0, outputLines.size() - MAX_OUTPUT_LINES);
        List<String> tail = outputLines.subList(fromIdx, outputLines.size());

        StringBuilder sb = new StringBuilder();
        sb.append("Command: ").append(command).append("\n");
        sb.append("Exit code: ").append(exitCode).append("\n");
        if (fromIdx > 0) {
            sb.append("... (truncated ").append(fromIdx).append(" earlier lines)\n");
        }
        sb.append("Output:\n");
        tail.forEach(l -> sb.append(l).append("\n"));

        log.info("Agent run_command finished: '{}' with exitCode={}", command, exitCode);
        return AgentStepResponse.cont(toolName(), "tool_command_result.txt", sb.toString());
    }

    private boolean isCommandAllowed(String command) {
        if (command.contains("&") || command.contains("|") || command.contains(";") || command.contains("`")) {
            return false;
        }
        String lower = command.toLowerCase(Locale.ROOT);
        return ALLOWED_COMMAND_PREFIXES.stream().anyMatch(lower::startsWith);
    }
}
