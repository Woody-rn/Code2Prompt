package ru.npepub.agent.tool;

import ru.npepub.di.api.C2PComponent;
import ru.npepub.di.api.C2PInject;
import ru.npepub.dto.AgentStepResponse;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

/**
 * Reads a project file (optionally bounded by {@code startLine} and {@code endLine}) with line numbers.
 */
@C2PComponent
public class ReadFileTool implements AgentToolHandler {

    @C2PInject
    private ProjectPathGuard pathGuard;

    @Override
    public String toolName() {
        return "read_file";
    }

    @Override
    public AgentStepResponse execute(Path projectRoot, Map<String, Object> args) throws Exception {
        String relPath = String.valueOf(args.get("path"));
        Path file = pathGuard.resolveSafePath(projectRoot, relPath);
        if (!Files.exists(file)) {
            return AgentStepResponse.error("File not found: " + relPath);
        }

        List<String> lines = Files.readAllLines(file);
        int totalLines = lines.size();
        int startLine = parsePositiveInt(args.get("startLine"), 1);
        int endLine = Math.min(parsePositiveInt(args.get("endLine"), totalLines), totalLines);

        if (startLine > totalLines && totalLines > 0) {
            return AgentStepResponse.error("startLine (" + startLine + ") exceeds file length (" + totalLines + " lines).");
        }

        StringBuilder sb = new StringBuilder("<file path=\"").append(relPath)
                .append("\" lines=\"").append(startLine).append("-").append(endLine)
                .append("\" totalLines=\"").append(totalLines).append("\">\n");

        for (int i = startLine - 1; i < endLine; i++) {
            sb.append(String.format("%4d | %s%n", i + 1, lines.get(i)));
        }
        sb.append("</file>");

        return AgentStepResponse.cont(toolName(), "tool_read_file.txt", sb.toString());
    }

    private int parsePositiveInt(Object val, int defaultVal) {
        if (val == null) return defaultVal;
        try {
            int parsed = Integer.parseInt(String.valueOf(val));
            return parsed > 0 ? parsed : defaultVal;
        } catch (NumberFormatException e) {
            return defaultVal;
        }
    }
}
