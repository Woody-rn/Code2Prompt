package ru.npepub.service.impl;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import ru.npepub.di.api.C2PComponent;
import ru.npepub.model.Chunk;
import ru.npepub.model.FileInfo;
import ru.npepub.service.FileAggregator;

import java.util.ArrayList;
import java.util.List;

/**
 * Packs whole files into chunks respecting the symbol limit.
 * Never splits a single file across multiple chunks.
 */
@C2PComponent
class FileAggregatorImpl implements FileAggregator {

    private static final Logger log = LoggerFactory.getLogger(FileAggregatorImpl.class);

    private static final int HEADER_BASE_SIZE = 80;
    private static final int CHUNK_FILL_THRESHOLD = 95;

    @Override
    public List<Chunk> aggregate(List<FileInfo> files, int symbolLimit, boolean oneFilePerChunk) {
        log.info("Aggregating {} whole files with limit {} symbols, oneFilePerChunk={}",
                files.size(), symbolLimit, oneFilePerChunk);

        if (files.isEmpty()) {
            log.info("No files to aggregate");
            return List.of();
        }

        if (symbolLimit <= HEADER_BASE_SIZE) {
            throw new IllegalArgumentException("Symbol limit too small: " + symbolLimit);
        }

        List<Chunk> chunks = oneFilePerChunk
                ? aggregatePerFile(files)
                : aggregateByLimit(files, symbolLimit);

        logAggregationResult(chunks);
        return chunks;
    }

    /**
     * Each whole file goes into its own chunk.
     */
    private List<Chunk> aggregatePerFile(List<FileInfo> files) {
        List<Chunk> chunks = new ArrayList<>(files.size());
        int chunkIndex = 1;

        for (FileInfo file : files) {
            chunks.add(createChunk(chunkIndex++, List.of(file)));
        }

        return chunks;
    }

    /**
     * Whole files are packed into chunks until the limit is reached.
     * If a file does not fit into the current chunk, a new chunk is started.
     */
    private List<Chunk> aggregateByLimit(List<FileInfo> files, int symbolLimit) {
        List<Chunk> chunks = new ArrayList<>();
        List<FileInfo> currentFiles = new ArrayList<>();
        int currentSize = 0;
        int chunkIndex = 1;

        for (FileInfo file : files) {
            int fileSize = calculateTotalSize(file);

            if (fileSize > symbolLimit) {
                log.warn("File '{}' ({} symbols) exceeds limit {} — placing whole file into a dedicated chunk",
                        file.relativePath(), fileSize, symbolLimit);
            }

            if (!currentFiles.isEmpty() && currentSize + fileSize > symbolLimit) {
                chunks.add(createChunk(chunkIndex++, List.copyOf(currentFiles)));
                currentFiles = new ArrayList<>();
                currentSize = 0;
            }

            currentFiles.add(file);
            currentSize += fileSize;

            if (currentSize >= symbolLimit * CHUNK_FILL_THRESHOLD / 100) {
                chunks.add(createChunk(chunkIndex++, List.copyOf(currentFiles)));
                currentFiles = new ArrayList<>();
                currentSize = 0;
            }
        }

        if (!currentFiles.isEmpty()) {
            chunks.add(createChunk(chunkIndex, List.copyOf(currentFiles)));
        }

        return chunks;
    }

    private Chunk createChunk(int index, List<FileInfo> files) {
        int totalSize = files.stream()
                .mapToInt(this::calculateTotalSize)
                .sum();
        return new Chunk(index, files, totalSize);
    }

    private int calculateTotalSize(FileInfo file) {
        return file.size() + estimateHeaderSize(file);
    }

    private int estimateHeaderSize(FileInfo file) {
        return HEADER_BASE_SIZE + file.relativePath().toString().length();
    }

    private void logAggregationResult(List<Chunk> chunks) {
        log.info("Aggregation complete. {} chunks created", chunks.size());
        if (log.isDebugEnabled()) {
            for (Chunk chunk : chunks) {
                log.debug("Chunk {}: {} files, {} symbols",
                        chunk.index(), chunk.files().size(), chunk.totalSize());
            }
        }
    }
}