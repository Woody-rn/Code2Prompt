package ru.npepub.agent.tool;

import ru.npepub.di.api.C2PComponent;
import ru.npepub.di.api.C2PInject;
import ru.npepub.dto.AgentStepResponse;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Lists relative file paths inside the project directory, skipping build and VCS folders.
 */
@C2PComponent
public class ListFilesTool implements AgentToolHandler {

    private static final int MAX_LISTED_FILES = 500;

    @C2PInject
    private ProjectPathGuard pathGuard;

    @Override
    public String toolName() {
        return "list_files";
    }

    @Override
    public AgentStepResponse execute(Path projectRoot, Map<String, Object> args) throws Exception {
        String subDir = args.get("path") != null ? String.valueOf(args.get("path")) : "";
        Path normalizedRoot = projectRoot.toAbsolutePath().normalize();
        Path targetRoot = subDir.isBlank() ? normalizedRoot : pathGuard.resolveSafePath(projectRoot, subDir);

        if (!Files.exists(targetRoot) || !Files.isDirectory(targetRoot)) {
            return AgentStepResponse.error("Directory not found: " + subDir);
        }

        List<String> files = new ArrayList<>();
        try (Stream<Path> walk = Files.walk(targetRoot)) {
            walk.filter(Files::isRegularFile)
                    .filter(p -> !pathGuard.isInsideIgnoredDir(normalizedRoot.relativize(p)))
                    .map(p -> normalizedRoot.relativize(p).toString().replace('\\', '/'))
                    .sorted()
                    .limit(MAX_LISTED_FILES)
                    .forEach(files::add);
        }

        StringBuilder sb = new StringBuilder("Project files (").append(files.size()).append("):\n");
        files.forEach(f -> sb.append(f).append("\n"));

        return AgentStepResponse.cont(toolName(), "tool_list_files.txt", sb.toString());
    }
}
