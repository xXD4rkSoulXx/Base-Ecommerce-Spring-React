package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.UpdateProfileRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ProfileResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.UserResponse;
import com.d4rksoul.base.ecommerce.spring.react.enums.UserRole;
import com.d4rksoul.base.ecommerce.spring.react.service.UserService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.time.Instant;
import java.util.Set;
import java.util.stream.Stream;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class UserControllerTest extends ControllerSecurityTestBase {

    private static final String PROFILE_URL = "/api/users/me";

    @Autowired
    private UserService userService;

    static Stream<Arguments> invalidNames() {
        return Stream.of(
            Arguments.of(
                "{\"firstName\":\"   \",\"lastName\":\"Silva\"}",
                "First name is required"
            ),
            Arguments.of(
                "{\"lastName\":\"Silva\"}",
                "First name is required"
            ),
            Arguments.of(
                "{\"firstName\":\"Ana\",\"lastName\":\"   \"}",
                "Last name is required"
            ),
            Arguments.of(
                "{\"firstName\":\"%s\",\"lastName\":\"Silva\"}".formatted("a".repeat(101)),
                "First name must be at most 100 characters"
            ),
            Arguments.of(
                "{\"firstName\":\"Ana\",\"lastName\":\"%s\"}".formatted("a".repeat(101)),
                "Last name must be at most 100 characters"
            )
        );
    }

    @Test
    @DisplayName("getProfile: returns the profile of the current user")
    void getProfileReturnsTheProfile() throws Exception {
        UserResponse user = UserResponse.builder()
            .email("ana@example.com")
            .firstName("Ana")
            .lastName("Silva")
            .role(UserRole.CUSTOMER)
            .permissions(Set.of())
            .build();

        given(userService.getProfile())
            .willReturn(
                ProfileResponse.builder()
                    .user(user)
                    .createdAt(Instant.parse("2026-01-15T10:00:00Z"))
                    .totalOrders(3)
                    .build()
            );

        mockMvc.perform(get(PROFILE_URL).header(HttpHeaders.AUTHORIZATION, bearer()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.email").value("ana@example.com"))
            .andExpect(jsonPath("$.user.role").value("CUSTOMER"))
            .andExpect(jsonPath("$.totalOrders").value(3));
    }

    @Test
    @DisplayName("updateProfile: trims the names before passing them to the service")
    void updateProfileTrimsTheNames() throws Exception {
        UserResponse updated = UserResponse.builder()
            .email("ana@example.com")
            .firstName("Ana")
            .lastName("Silva")
            .role(UserRole.CUSTOMER)
            .permissions(Set.of())
            .build();

        given(userService.updateProfile(new UpdateProfileRequest("Ana", "Silva")))
            .willReturn(updated);

        mockMvc.perform(
            patch(PROFILE_URL)
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"  Ana \",\"lastName\":\" Silva  \"}")
                .with(csrf())
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.firstName").value("Ana"))
        .andExpect(jsonPath("$.lastName").value("Silva"));
    }

    @ParameterizedTest(name = "updateProfile: {1} -> 400")
    @MethodSource("invalidNames")
    @DisplayName("updateProfile: a missing, blank or too long name answers 400")
    void updateProfileRejectsInvalidNames(String body, String message) throws Exception {
        mockMvc.perform(
            patch(PROFILE_URL)
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value(message));

        verifyNoInteractions(userService);
    }
}
