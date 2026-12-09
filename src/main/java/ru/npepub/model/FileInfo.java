package ru.npepub.model;

import java.nio.file.Path;

/**
 * Represents a scanned file with its relative path and content.
 * Supports splitting large files into multiple parts.
 */
public record FileInfo(
        Path relativePath,
        String content,
        int size
) {
    /**
     * Creates a FileInfo from an absolute file path and its content.
     */
    public static FileInfo of(Path rootDir, Path filePath, String content) {
        return new FileInfo(
                rootDir.relativize(filePath),
                content,
                content.length()
        );
    }
}