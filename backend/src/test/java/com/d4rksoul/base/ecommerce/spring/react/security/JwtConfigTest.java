package com.d4rksoul.base.ecommerce.spring.react.security;

import com.d4rksoul.base.ecommerce.spring.react.config.JwtProperties;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtConfigTest {

    private static KeyPair firstPair;
    private static KeyPair secondPair;

    @BeforeAll
    static void generateKeyPairs() throws NoSuchAlgorithmException {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");

        generator.initialize(2048);
        firstPair = generator.generateKeyPair();
        secondPair = generator.generateKeyPair();
    }

    private static JwtConfig configFor(KeyPair pair) {
        JwtProperties properties = new JwtProperties(
            Base64.getEncoder().encodeToString(pair.getPrivate().getEncoded()),
            Base64.getEncoder().encodeToString(pair.getPublic().getEncoded())
        );

        return new JwtConfig(new JwtKeyProvider(properties));
    }

    private static String tokenFor(JwtEncoder encoder, Duration lifetime) {
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
            .subject("ana@example.com")
            .issuedAt(now.minus(Duration.ofHours(1)))
            .expiresAt(now.plus(lifetime))
            .claim("permissions", List.of("ORDERS_READ", "ORDERS_WRITE"))
            .build();

        return encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    @Test
    @DisplayName("keyPair: exposes the configured key pair")
    void keyPairExposesTheConfiguredPair() {
        KeyPair loaded = configFor(firstPair).keyPair();

        assertThat(loaded.getPublic()).isEqualTo(firstPair.getPublic());
        assertThat(loaded.getPrivate()).isEqualTo(firstPair.getPrivate());
    }

    @Test
    @DisplayName("jwtDecoder: accepts a token created by the encoder and keeps its claims")
    void decoderAcceptsTokensFromTheEncoder() {
        JwtConfig config = configFor(firstPair);
        JwtEncoder encoder = config.jwtEncoder(firstPair);
        JwtDecoder decoder = config.jwtDecoder(firstPair);

        Jwt jwt = decoder.decode(tokenFor(encoder, Duration.ofMinutes(15)));

        assertThat(jwt.getSubject()).isEqualTo("ana@example.com");
        assertThat(jwt.getClaimAsStringList("permissions"))
            .containsExactly("ORDERS_READ", "ORDERS_WRITE");
    }

    @Test
    @DisplayName("jwtDecoder: rejects a token signed with a different key")
    void decoderRejectsTokensFromAnotherKey() {
        JwtEncoder foreignEncoder = configFor(secondPair).jwtEncoder(secondPair);
        JwtDecoder decoder = configFor(firstPair).jwtDecoder(firstPair);

        String token = tokenFor(foreignEncoder, Duration.ofMinutes(15));

        assertThatThrownBy(() -> decoder.decode(token))
            .isInstanceOf(JwtException.class);
    }

    @Test
    @DisplayName("jwtDecoder: rejects a token that has expired")
    void decoderRejectsExpiredTokens() {
        JwtConfig config = configFor(firstPair);
        JwtEncoder encoder = config.jwtEncoder(firstPair);
        JwtDecoder decoder = config.jwtDecoder(firstPair);

        String token = tokenFor(encoder, Duration.ofMinutes(-10));

        assertThatThrownBy(() -> decoder.decode(token))
            .isInstanceOf(JwtException.class);
    }
}
