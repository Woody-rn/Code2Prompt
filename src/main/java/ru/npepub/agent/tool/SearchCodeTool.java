package ru.npepub.agent.tool;

import ru.npepub.di.api.C2PComponent;
import ru.npepub.di.api.C2PInject;
import ru.npepub.dto.AgentStepResponse;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Performs a case-insensitive substring search across project source files.
 */
@C2PComponent
public class SearchCodeTool implements AgentToolHandler {

    private static final int MAX_SEARCH_MATCHES = 50;

    @C2PInject
    private ProjectPathGuard pathGuard;

    @Override
    public String toolName() {
        return "search_code";
    }

    @Override
    public AgentStepResponse execute(Path projectRoot, Map<String, Object> args) throws Exception {
        String query = args.get("query") != null ? String.valueOf(args.get("query")).trim() : "";
        if (query.isEmpty()) {
            return AgentStepResponse.error("Search query must not be empty.");
        }

        String lowerQuery = query.toLowerCase(Locale.ROOT);
        Path normalizedRoot = projectRoot.toAbsolutePath().normalize();
        List<String> matches = new ArrayList<>();

        try (Stream<Path> walk = Files.walk(normalizedRoot)) {
            List<Path> candidates = walk.filter(Files::isRegularFile)
                    .filter(p -> !pathGuard.isInsideIgnoredDir(normalizedRoot.relativize(p)))
                    .toList();

            for (Path file : candidates) {
                if (matches.size() >= MAX_SEARCH_MATCHES) break;
                searchInFile(normalizedRoot, file, lowerQuery, matches);
            }
        }

        StringBuilder sb = new StringBuilder("Search results for \"").append(query)
                .append("\" (").append(matches.size()).append(" matches):\n");
        if (matches.isEmpty()) {
            sb.append("No matches found.");
        } else {
            matches.forEach(m -> sb.append(m).append("\n"));
        }

        return AgentStepResponse.cont(toolName(), "tool_search_result.txt", sb.toString());
    }

    private void searchInFile(Path root, Path file, String lowerQuery, List<String> matches) {
        try {
            List<String> lines = Files.readAllLines(file);
            String relPath = root.relativize(file).toString().replace('\\', '/');
            for (int i = 0; i < lines.size(); i++) {
                if (lines.get(i).toLowerCase(Locale.ROOT).contains(lowerQuery)) {
                    matches.add(relPath + ":" + (i + 1) + ": " + lines.get(i).trim());
                    if (matches.size() >= MAX_SEARCH_MATCHES) break;
                }
            }
        } catch (Exception ignored) {
            // Skip binary or unreadable files
        }
    }
}
