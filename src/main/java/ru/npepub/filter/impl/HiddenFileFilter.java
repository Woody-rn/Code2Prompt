package ru.npepub.filter.impl;

import jakarta.inject.Singleton;
import ru.npepub.filter.FileFilter;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Skips hidden files and directories.
 */
@Singleton
class HiddenFileFilter implements FileFilter {

    @Override
    public boolean shouldInclude(Path filePath) {
        try {
            return !Files.isHidden(filePath);
        } catch (Exception e) {
            return true;
        }
    }
}