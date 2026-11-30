package com.d4rksoul.base.ecommerce.spring.react.storage;

import com.d4rksoul.base.ecommerce.spring.react.config.BackendProperties;
import com.d4rksoul.base.ecommerce.spring.react.config.StorageProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

class LocalImageStorageTest {

    private static final String BACKEND_URL = "https://api.example.com";
    private static final String URL_PREFIX = BACKEND_URL + "/uploads/";

    @TempDir
    private Path tempDir;

    private Path uploadDir;
    private LocalImageStorage storage;

    @BeforeEach
    void setUp() {
        uploadDir = tempDir.resolve("uploads");
        storage = new LocalImageStorage(
            new StorageProperties(uploadDir.toString()), new BackendProperties(BACKEND_URL)
        );
    }

    @Test
    @DisplayName("store: writes the file in the upload folder and returns its public URL")
    void storeWritesTheFileAndReturnsTheUrl() throws IOException {
        byte[] content = {1, 2, 3};

        String url = storage.store(content, "jpg");

        assertThat(url).startsWith(URL_PREFIX).endsWith(".jpg");

        Path file = uploadDir.resolve(url.substring(URL_PREFIX.length()));

        assertThat(Files.readAllBytes(file)).isEqualTo(content);
    }

    @Test
    @DisplayName("store: creates the upload folder when it does not exist")
    void storeCreatesTheUploadFolder() {
        assertThat(uploadDir).doesNotExist();

        storage.store(new byte[]{1}, "png");

        assertThat(uploadDir).isDirectory();
    }

    @Test
    @DisplayName("store: gives a different name to each file")
    void storeUsesADifferentNameEachTime() {
        String first = storage.store(new byte[]{1}, "jpg");
        String second = storage.store(new byte[]{1}, "jpg");

        assertThat(first).isNotEqualTo(second);
    }

    @Test
    @DisplayName("delete: removes the file that belongs to the URL")
    void deleteRemovesTheFile() {
        String url = storage.store(new byte[]{1}, "jpg");
        Path file = uploadDir.resolve(url.substring(URL_PREFIX.length()));

        storage.delete(url);

        assertThat(file).doesNotExist();
    }

    @Test
    @DisplayName("delete: does nothing when the file does not exist")
    void deleteIgnoresAMissingFile() {
        storage.delete(URL_PREFIX + "missing.jpg");

        assertThat(uploadDir).doesNotExist();
    }

    @Test
    @DisplayName("delete: ignores a URL that does not belong to this storage")
    void deleteIgnoresAForeignUrl() throws IOException {
        Path other = Files.write(tempDir.resolve("other.jpg"), new byte[]{1});

        storage.delete("https://res.cloudinary.com/demo/image/upload/other.jpg");

        assertThat(other).exists();
    }

    @Test
    @DisplayName("delete: never deletes a file outside the upload folder")
    void deleteRefusesToLeaveTheUploadFolder() throws IOException {
        Path outside = Files.write(tempDir.resolve("secret.txt"), new byte[]{1});

        storage.store(new byte[]{1}, "jpg");
        storage.delete(URL_PREFIX + "../secret.txt");

        assertThat(outside).exists();
    }
}
