package com.d4rksoul.base.ecommerce.spring.react.security;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class HashServiceTest {

    private final HashService service = new HashService();

    @Test
    @DisplayName("hash: returns the SHA-256 of the input as lowercase hexadecimal")
    void hashReturnsTheSha256InHexadecimal() {
        assertThat(service.hash("abc"))
            .isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }

    @Test
    @DisplayName("hash: the hash of an empty input is the SHA-256 of nothing")
    void hashOfAnEmptyInput() {
        assertThat(service.hash(""))
            .isEqualTo("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    }

    @Test
    @DisplayName("hash: the same input always gives the same hash, and different inputs do not")
    void hashIsDeterministic() {
        String first = service.hash("refresh-token");

        assertThat(service.hash("refresh-token")).isEqualTo(first);
        assertThat(service.hash("refresh-token-2")).isNotEqualTo(first);
    }

    @Test
    @DisplayName("hash: always has 64 characters, whatever the length of the input")
    void hashHasAFixedLength() {
        assertThat(service.hash("a")).hasSize(64);
        assertThat(service.hash("a".repeat(10_000))).hasSize(64);
    }
}
