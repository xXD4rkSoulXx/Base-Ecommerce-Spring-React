package com.d4rksoul.base.ecommerce.spring.react.persistence;

import com.d4rksoul.base.ecommerce.spring.react.entity.RefreshToken;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.repository.RefreshTokenRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;

class RefreshTokenRepositoryIT extends AbstractIntegrationTest {

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    private RefreshToken addToken(User user, String hashedToken, boolean revoked) {
        return persist(
            RefreshToken.builder()
                .user(user)
                .token(hashedToken)
                .expiresAt(Instant.now().plus(1, ChronoUnit.DAYS))
                .revoked(revoked)
                .build()
        );
    }

    private boolean revokedInDatabase(Long id) {
        flushAndClear();

        return refreshTokenRepository.findById(id).orElseThrow().isRevoked();
    }

    @Test
    @DisplayName("revoke: revokes a token that is still valid and reports one updated row")
    void revokeRevokesAValidToken() {
        RefreshToken token = addToken(addUser(), "hash-1", false);

        int updated = refreshTokenRepository.revoke(token.getId());

        assertThat(updated).isEqualTo(1);
        assertThat(revokedInDatabase(token.getId())).isTrue();
    }

    @Test
    @DisplayName("revoke: a token that is already revoked updates no row")
    void revokeIgnoresAnAlreadyRevokedToken() {
        RefreshToken token = addToken(addUser(), "hash-2", true);

        int updated = refreshTokenRepository.revoke(token.getId());

        assertThat(updated).isZero();
    }

    @Test
    @DisplayName("revoke: revoking the same token twice only succeeds the first time")
    void revokeSucceedsOnlyOnce() {
        RefreshToken token = addToken(addUser(), "hash-3", false);

        int first = refreshTokenRepository.revoke(token.getId());
        int second = refreshTokenRepository.revoke(token.getId());

        assertThat(first).isEqualTo(1);
        assertThat(second).isZero();
    }

    @Test
    @DisplayName("revoke: changes only that token and an unknown id updates no row")
    void revokeChangesOnlyThatToken() {
        User user = addUser();

        RefreshToken token = addToken(user, "hash-4", false);
        RefreshToken other = addToken(user, "hash-5", false);

        int unknown = refreshTokenRepository.revoke(-1L);

        refreshTokenRepository.revoke(token.getId());

        assertThat(unknown).isZero();
        assertThat(revokedInDatabase(other.getId())).isFalse();
    }
}
