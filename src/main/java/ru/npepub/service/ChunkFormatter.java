package ru.npepub.service;

import ru.npepub.model.Chunk;

/**
 * Formats a chunk into a string suitable for output.
 */
public interface ChunkFormatter {

    /**
     * @param chunk           chunk to format
     * @param withLineNumbers whether to prepend line numbers to each line
     * @return formatted string with XML file tags and contents
     */
    String format(Chunk chunk, boolean withLineNumbers);
}
