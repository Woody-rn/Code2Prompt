package ru.npepub.server;

import ru.npepub.config.PromptConfig;
import ru.npepub.model.ProjectInfo;

import java.nio.file.Path;
import java.util.List;

/**
 * HTTP/HTTPS server interface for serving project context to browser extension.
 *
 * @author Nikitin Ruslan
 * @version 1.0.0
 */
public interface ContextServer {

    /**
     * Starts the server on the specified port.
     *
     * @param port        port to listen on (typically 9090)
     * @param files       list of chunk files to serve
     * @param projectInfo project metadata
     * @throws Exception if server startup fails
     */
    void start(int port, List<Path> files, ProjectInfo projectInfo, Path sourceDir) throws Exception;

    /**
     * Stops the server gracefully.
     */
    void stop();

    /**
     * @return true if the server is currently running
     */
    boolean isRunning();

    /** Updates prompt config on the fly. */
    void updatePrompt(PromptConfig promptConfig);
}
