package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.RegisterRequest;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.enums.UserRole;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class AuthenticationMapperTest {

    private static final String ENCODED_PASSWORD = "{bcrypt}encoded-hash";

    private final AuthenticationMapper mapper = new AuthenticationMapper();

    @Test
    @DisplayName("toEntity: creates a customer with the encoded password, never the raw one")
    void toEntityCreatesACustomerWithTheEncodedPassword() {
        RegisterRequest request = new RegisterRequest(
            "ana@example.com", "Password1", "Ana", "Silva"
        );

        User user = mapper.toEntity(request, ENCODED_PASSWORD);

        assertThat(user)
            .hasFieldOrPropertyWithValue("email", "ana@example.com")
            .hasFieldOrPropertyWithValue("password", ENCODED_PASSWORD)
            .hasFieldOrPropertyWithValue("firstName", "Ana")
            .hasFieldOrPropertyWithValue("lastName", "Silva")
            .hasFieldOrPropertyWithValue("role", UserRole.CUSTOMER);
    }
}
