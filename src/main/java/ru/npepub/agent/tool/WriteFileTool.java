package ru.npepub.agent.tool;

import ru.npepub.di.api.C2PComponent;
import ru.npepub.di.api.C2PInject;
import ru.npepub.dto.AgentStepResponse;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/**
 * Creates a new file, or overwrites an existing file only when {@code overwrite=true} is explicitly passed.
 */
@C2PComponent
public class WriteFileTool implements AgentToolHandler {

    @C2PInject
    private ProjectPathGuard pathGuard;

    @Override
    public String toolName() {
        return "write_file";
    }

    @Override
    public AgentStepResponse execute(Path projectRoot, Map<String, Object> args) throws Exception {
        String relPath = String.valueOf(args.get("path"));
        Path file = pathGuard.resolveSafePath(projectRoot, relPath);
        boolean overwrite = Boolean.parseBoolean(String.valueOf(args.getOrDefault("overwrite", false)));

        if (Files.exists(file) && !overwrite) {
            return AgentStepResponse.error(
                    "File already exists: " + relPath + ". Use patch_file for edits or pass \"overwrite\": true."
            );
        }

        if (file.getParent() != null) {
            Files.createDirectories(file.getParent());
        }
        String content = pathGuard.stripLineNumbers(String.valueOf(args.get("content")));
        Files.writeString(file, content);

        return AgentStepResponse.cont(toolName(), "tool_write_result.txt",
                "SUCCESS: File " + relPath + " written.");
    }
}
