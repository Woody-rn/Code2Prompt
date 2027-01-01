package ru.npepub.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import jakarta.inject.Singleton;

/**
 * Exports and imports AppConfig as JSON using Jackson.
 */
@Singleton
public class ConfigJsonExporter {

    private static final ObjectMapper MAPPER = new ObjectMapper()
            .enable(SerializationFeature.INDENT_OUTPUT);


    /** Serializes config to JSON string. */
    public String toJson(AppConfig config) {
        try {
            return MAPPER.writeValueAsString(config);
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize config", e);
        }
    }

    /** Deserializes config from JSON string. */
    public AppConfig fromJson(String json) {
        try {
            return MAPPER.readValue(json, AppConfig.class);
        } catch (Exception e) {
            throw new RuntimeException("Failed to deserialize config", e);
        }
    }
}