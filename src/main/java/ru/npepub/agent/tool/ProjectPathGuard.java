package ru.npepub.agent.tool;

import ru.npepub.di.api.C2PComponent;

import java.nio.file.Path;
import java.util.Set;

/**
 * Provides path traversal protection, ignored-directory filtering, and line-number stripping helpers.
 */
@C2PComponent
public class ProjectPathGuard {

    private static final Set<String> IGNORED_DIRS = Set.of(
            ".git", ".gradle", ".idea", "build", "target", "node_modules", "dist", "out"
    );

    /**
     * Resolves a relative path against the project root and prevents escaping outside it.
     */
    public Path resolveSafePath(Path root, String relativePath) {
        Path normalizedRoot = root.toAbsolutePath().normalize();
        Path resolved = normalizedRoot.resolve(relativePath).normalize();
        if (!resolved.startsWith(normalizedRoot)) {
            throw new SecurityException("Access denied outside project root: " + relativePath);
        }
        return resolved;
    }

    /**
     * Checks whether any segment of the relative path belongs to build, IDE, or VCS directories.
     */
    public boolean isInsideIgnoredDir(Path relativePath) {
        for (Path part : relativePath) {
            if (IGNORED_DIRS.contains(part.toString())) {
                return true;
            }
        }
        return false;
    }

    /**
     * Strips accidental line-number prefixes (e.g., {@code "  12 | "}) from code blocks.
     */
    public String stripLineNumbers(String block) {
        return block.replaceAll("(?m)^\\s*\\d+\\s*\\|\\s?", "");
    }
}
