package ru.npepub.agent;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import ru.npepub.di.api.C2PComponent;
import ru.npepub.dto.AgentStepResponse;
import ru.npepub.dto.AgentToolCall;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

/**
 * Executes file-system tools requested by the AI agent safely within the project root directory.
 */
@C2PComponent
public class AgentToolExecutor {

    private static final Logger log = LoggerFactory.getLogger(AgentToolExecutor.class);

    /**
     * Dispatches and executes a single {@link AgentToolCall} against the specified project root.
     *
     * @param projectRoot root directory of the active project
     * @param call        parsed tool invocation from the model
     * @return {@link AgentStepResponse} containing tool output or completion status
     */
    public AgentStepResponse execute(Path projectRoot, AgentToolCall call) {
        if (projectRoot == null) {
            return AgentStepResponse.error("Project root directory is not configured on the server.");
        }

        String tool = call.tool() != null ? call.tool().trim() : "";
        Map<String, Object> args = call.args() != null ? call.args() : Map.of();

        try {
            return switch (tool) {
                case "read_file" -> handleReadFile(projectRoot, args);
                case "patch_file" -> handlePatchFile(projectRoot, args);
                case "write_file" -> handleWriteFile(projectRoot, args);
                case "done" -> AgentStepResponse.done(call.message() != null ? call.message() : "Task completed");
                default -> AgentStepResponse.error("Unknown tool: " + tool);
            };
        } catch (Exception e) {
            log.error("Tool execution error: {}", tool, e);
            return AgentStepResponse.error("Error executing " + tool + ": " + e.getMessage());
        }
    }

    /**
     * Reads a project file and returns its contents wrapped in XML tags with line numbers.
     */
    private AgentStepResponse handleReadFile(Path root, Map<String, Object> args) throws Exception {
        String relPath = String.valueOf(args.get("path"));
        Path file = resolveSafePath(root, relPath);
        if (!Files.exists(file)) {
            return AgentStepResponse.error("File not found: " + relPath);
        }

        List<String> lines = Files.readAllLines(file);
        StringBuilder sb = new StringBuilder("<file path=\"").append(relPath).append("\">\n");
        for (int i = 0; i < lines.size(); i++) {
            sb.append(String.format("%4d | %s%n", i + 1, lines.get(i)));
        }
        sb.append("</file>");

        log.info("Agent read_file: {} ({} lines)", relPath, lines.size());
        return AgentStepResponse.cont("read_file", "tool_read_file.txt", sb.toString());
    }

    /**
     * Replaces a unique matching code block inside an existing project file.
     */
    private AgentStepResponse handlePatchFile(Path root, Map<String, Object> args) throws Exception {
        String relPath = String.valueOf(args.get("path"));
        Path file = resolveSafePath(root, relPath);
        if (!Files.exists(file)) {
            return AgentStepResponse.error("File not found: " + relPath);
        }

        String search = stripLineNumbers(String.valueOf(args.get("search"))).replace("\r\n", "\n");
        String replace = stripLineNumbers(String.valueOf(args.get("replace"))).replace("\r\n", "\n");
        String content = Files.readString(file).replace("\r\n", "\n");

        int firstIdx = content.indexOf(search);
        if (firstIdx == -1) {
            return AgentStepResponse.error("Search block not found in file: " + relPath);
        }
        if (content.indexOf(search, firstIdx + 1) != -1) {
            return AgentStepResponse.error("Search block matched multiple times. Provide more surrounding context lines.");
        }

        Files.writeString(file, content.replace(search, replace));
        log.info("Agent patch_file applied: {}", relPath);
        return AgentStepResponse.cont("patch_file", "tool_patch_result.txt",
                "SUCCESS: File " + relPath + " updated successfully.");
    }

    /**
     * Creates a new file or overwrites an existing file with the provided content.
     */
    private AgentStepResponse handleWriteFile(Path root, Map<String, Object> args) throws Exception {
        String relPath = String.valueOf(args.get("path"));
        Path file = resolveSafePath(root, relPath);
        if (file.getParent() != null) {
            Files.createDirectories(file.getParent());
        }
        String content = stripLineNumbers(String.valueOf(args.get("content")));
        Files.writeString(file, content);

        log.info("Agent write_file: {}", relPath);
        return AgentStepResponse.cont("write_file", "tool_write_result.txt",
                "SUCCESS: File " + relPath + " written.");
    }

    /**
     * Resolves a relative path against the project root and guards against path traversal.
     */
    private Path resolveSafePath(Path root, String relativePath) {
        Path normalizedRoot = root.toAbsolutePath().normalize();
        Path resolved = normalizedRoot.resolve(relativePath).normalize();
        if (!resolved.startsWith(normalizedRoot)) {
            throw new SecurityException("Access denied outside project root: " + relativePath);
        }
        return resolved;
    }

    /**
     * Strips accidental line-number prefixes (e.g., {@code "  12 | "}) from code blocks.
     */
    private String stripLineNumbers(String block) {
        return block.replaceAll("(?m)^\\s*\\d+\\s*\\|\\s?", "");
    }
}
