package ru.npepub.service.impl;

import ru.npepub.di.api.C2PComponent;
import ru.npepub.model.Chunk;
import ru.npepub.model.FileInfo;
import ru.npepub.service.ChunkFormatter;

/**
 * Formats chunks using XML <file path="..."> tags for optimal LLM parsing.
 */
@C2PComponent
class ChunkFormatterImpl implements ChunkFormatter {

    @Override
    public String format(Chunk chunk, boolean withLineNumbers) {
        StringBuilder sb = new StringBuilder();

        for (FileInfo file : chunk.files()) {
            String normalizedPath = file.relativePath().toString().replace('\\', '/');
            sb.append("<file path=\"").append(normalizedPath).append("\">\n");

            if (withLineNumbers) {
                appendWithLineNumbers(file.content(), sb);
            } else {
                sb.append(file.content());
                if (!file.content().endsWith("\n")) {
                    sb.append("\n");
                }
            }

            sb.append("</file>\n\n");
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