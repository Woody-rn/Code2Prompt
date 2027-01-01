package ru.npepub.filter.impl;

import io.micronaut.context.annotation.Primary;
import ru.npepub.config.FilterConfig;
import jakarta.inject.Singleton;
import jakarta.inject.Inject;
import ru.npepub.filter.ConfigurableFilter;
import ru.npepub.filter.FileFilter;

import java.nio.file.Path;
import java.util.List;

@Singleton
@Primary
class CompositeFileFilter implements FileFilter, ConfigurableFilter {

    @Inject
    private List<FileFilter> filters;

    @Override
    public boolean shouldInclude(Path filePath) {
        for (FileFilter filter : filters) {
            if (!filter.shouldInclude(filePath)) {
                return false;
            }
        }
        return true;
    }

    @Override
    public void reloadConfig(FilterConfig config) {
        for (FileFilter filter : filters) {
            if (filter instanceof ConfigurableFilter configurable) {
                configurable.reloadConfig(config);
            }
        }
    }
}