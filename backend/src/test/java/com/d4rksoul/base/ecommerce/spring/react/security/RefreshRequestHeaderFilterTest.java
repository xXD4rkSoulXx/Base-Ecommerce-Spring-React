package com.d4rksoul.base.ecommerce.spring.react.security;

import jakarta.servlet.ServletException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.servlet.HandlerExceptionResolver;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class RefreshRequestHeaderFilterTest {

    private static final String REFRESH_PATH = "/api/auth/refresh";
    private static final String REQUESTED_WITH = "X-Requested-With";

    @Mock
    private HandlerExceptionResolver resolver;

    private RefreshRequestHeaderFilter filter;
    private MockHttpServletResponse response;
    private MockFilterChain chain;

    @BeforeEach
    void setUp() {
        filter = new RefreshRequestHeaderFilter(resolver);
        response = new MockHttpServletResponse();
        chain = new MockFilterChain();
    }

    private static MockHttpServletRequest request(String method, String path) {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setServletPath(path);

        return request;
    }

    @ParameterizedTest(name = "refresh with the header \"{0}\" is denied")
    @NullAndEmptySource
    @ValueSource(strings = {"fetch", "XMLHttpRequests"})
    @DisplayName("doFilter: a refresh request without the required header is denied")
    void deniesARefreshWithoutTheRequiredHeader(String headerValue) throws ServletException, IOException {
        MockHttpServletRequest request = request("POST", REFRESH_PATH);
        if (headerValue != null) {
            request.addHeader(REQUESTED_WITH, headerValue);
        }

        filter.doFilter(request, response, chain);

        ArgumentCaptor<Exception> captor = ArgumentCaptor.forClass(Exception.class);
        verify(resolver).resolveException(eq(request), eq(response), isNull(), captor.capture());

        assertThat(captor.getValue())
            .isInstanceOf(AccessDeniedException.class)
            .hasMessage("Missing required request header.");
        assertThat(chain.getRequest()).isNull();
    }

    @Test
    @DisplayName("doFilter: a refresh request with the required header goes through")
    void letsARefreshWithTheRequiredHeaderThrough() throws ServletException, IOException {
        MockHttpServletRequest request = request("POST", REFRESH_PATH);
        request.addHeader(REQUESTED_WITH, "XMLHttpRequest");

        filter.doFilter(request, response, chain);

        verify(resolver, never()).resolveException(any(), any(), any(), any());

        assertThat(chain.getRequest()).isSameAs(request);
    }

    @Test
    @DisplayName("doFilter: a request to another path is not checked")
    void doesNotCheckOtherPaths() throws ServletException, IOException {
        MockHttpServletRequest request = request("POST", "/api/auth/login");

        filter.doFilter(request, response, chain);

        verify(resolver, never()).resolveException(any(), any(), any(), any());

        assertThat(chain.getRequest()).isSameAs(request);
    }

    @Test
    @DisplayName("doFilter: a request to the refresh path with another method is not checked")
    void doesNotCheckOtherMethods() throws ServletException, IOException {
        MockHttpServletRequest request = request("GET", REFRESH_PATH);

        filter.doFilter(request, response, chain);

        verify(resolver, never()).resolveException(any(), any(), any(), any());

        assertThat(chain.getRequest()).isSameAs(request);
    }
}
