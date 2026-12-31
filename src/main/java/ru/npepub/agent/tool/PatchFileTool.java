package ru.npepub.agent.tool;

import ru.npepub.di.api.C2PComponent;
import ru.npepub.di.api.C2PInject;
import ru.npepub.dto.AgentStepResponse;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/**
 * Replaces a unique matching code block inside an existing project file.
 */
@C2PComponent
public class PatchFileTool implements AgentToolHandler {

    @C2PInject
    private ProjectPathGuard pathGuard;

    @Override
    public String toolName() {
        return "patch_file";
    }

    @Override
    public AgentStepResponse execute(Path projectRoot, Map<String, Object> args) throws Exception {
        String relPath = String.valueOf(args.get("path"));
        Path file = pathGuard.resolveSafePath(projectRoot, relPath);
        if (!Files.exists(file)) {
            return AgentStepResponse.error("File not found: " + relPath);
        }

        String search = pathGuard.stripLineNumbers(String.valueOf(args.get("search"))).replace("\r\n", "\n");
        String replace = pathGuard.stripLineNumbers(String.valueOf(args.get("replace"))).replace("\r\n", "\n");
        String content = Files.readString(file).replace("\r\n", "\n");

        int firstIdx = content.indexOf(search);
        if (firstIdx == -1) {
            return AgentStepResponse.error("Search block not found in file: " + relPath);
        }
        if (content.indexOf(search, firstIdx + 1) != -1) {
            return AgentStepResponse.error("Search block matched multiple times. Provide more surrounding context lines.");
        }

        Files.writeString(file, content.replace(search, replace));
        return AgentStepResponse.cont(toolName(), "tool_patch_result.txt",
                "SUCCESS: File " + relPath + " updated successfully.");
    }
}
