package ru.npepub.service.impl;

import ru.npepub.di.api.C2PComponent;
import ru.npepub.model.Chunk;
import ru.npepub.model.FileInfo;
import ru.npepub.service.ChunkFormatter;

/**
 * Formats chunks with separators and relative file paths.
 */
@C2PComponent
class ChunkFormatterImpl implements ChunkFormatter {

    @Override
    public String format(Chunk chunk, String separator) {
        return format(chunk, separator, false);
    }

    public String format(Chunk chunk, String separator, boolean withLineNumbers) {
        StringBuilder sb = new StringBuilder();

        for (FileInfo file : chunk.files()) {
            sb.append(separator).append("\n");
            sb.append("File: ").append(file.relativePath()).append("\n");
            sb.append(separator).append("\n");

            if (withLineNumbers) {
                appendWithLineNumbers(file.content(), sb);
            } else {
                sb.append(file.content()).append("\n");
            }
        }

        return sb.toString();
    }

    private void appendWithLineNumbers(String content, StringBuilder sb) {
        String[] lines = content.split("\r?\n", -1);
        for (int i = 0; i < lines.length; i++) {
            sb.append(String.format("%4d | %s%n", i + 1, lines[i]));
        }
    }
}