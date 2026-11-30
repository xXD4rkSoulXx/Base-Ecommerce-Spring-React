package com.d4rksoul.base.ecommerce.spring.react.security;

import com.d4rksoul.base.ecommerce.spring.react.controller.ControllerSecurityTestBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SecurityConfigTest extends ControllerSecurityTestBase {

    private static final String REFRESH_PATH = "/api/auth/refresh";
    private static final String ALLOWED_ORIGIN = "http://localhost:5173";
    private static final String OTHER_ORIGIN = "https://evil.example.com";

    @Test
    @DisplayName("refresh: a request without X-Requested-With is denied before it reaches the controller")
    void refreshWithoutTheHeaderIsDenied() throws Exception {
        mockMvc.perform(post(REFRESH_PATH).servletPath(REFRESH_PATH))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.message")
                .value("Missing required request header."));
    }

    @ParameterizedTest(name = "{0} is exempt from CSRF")
    @ValueSource(strings = {
        "/api/auth/register",
        "/api/auth/login",
        REFRESH_PATH,
        "/api/webhooks/stripe"
    })
    @DisplayName("csrf: register, login, refresh and the Stripe webhook accept a POST without a CSRF token")
    void csrfExemptPathsReachTheController(String path) throws Exception {
        MvcResult result = mockMvc.perform(
            post(path)
                .servletPath(path)
                .header("X-Requested-With", "XMLHttpRequest")
                .header("Stripe-Signature", "t=1,v1=abc")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")
        ).andReturn();

        assertThat(result.getHandler()).isNotNull();
    }

    @Test
    @DisplayName("csrf: a cookie-based POST outside the exempt paths without a CSRF token is denied")
    void csrfIsEnforcedOutsideTheExemptPaths() throws Exception {
        mockMvc.perform(
            post("/api/cart/items")
                .contentType(MediaType.APPLICATION_JSON).content("{}")
        ).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("cors: a preflight from the allowed origin is accepted and allows credentials")
    void preflightFromTheAllowedOriginIsAccepted() throws Exception {
        mockMvc.perform(
            options("/api/products")
                .header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization, Content-Type")
        )
        .andExpect(status().isOk())
        .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ALLOWED_ORIGIN))
        .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
    }

    @Test
    @DisplayName("cors: a preflight from another origin is rejected")
    void preflightFromAnotherOriginIsRejected() throws Exception {
        mockMvc.perform(
            options("/api/products")
                .header(HttpHeaders.ORIGIN, OTHER_ORIGIN)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
        )
        .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("cors: a preflight asking for a header that is not allowed is rejected")
    void preflightWithAnUnknownHeaderIsRejected() throws Exception {
        mockMvc.perform(
            options("/api/products")
                .header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "X-Custom-Header")
        )
        .andExpect(status().isForbidden());
    }
}
