package com.d4rksoul.base.ecommerce.spring.react.config;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

class ShippoConfigTest {

    private static final String API_KEY = "shippo_test_abc";

    private final AtomicReference<String> authorization = new AtomicReference<>();
    private final AtomicReference<String> path = new AtomicReference<>();

    private HttpServer server;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress(
            InetAddress.getLoopbackAddress(), 0), 0
        );
        server.createContext("/", exchange -> {
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            path.set(exchange.getRequestURI().getPath());

            byte[] body = "{}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);

            try (OutputStream output = exchange.getResponseBody()) {
                output.write(body);
            }
        });
        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    private RestClient clientForTheServer() {
        String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/v1";

        return new ShippoConfig().shippoRestClient(new ShippoProperties(API_KEY, baseUrl));
    }

    @Test
    @DisplayName("shippoRestClient: sends the API key as a ShippoToken in the Authorization header")
    void sendsTheApiKeyInTheAuthorizationHeader() {
        clientForTheServer().get().uri("/shipments").retrieve().toBodilessEntity();

        assertThat(authorization.get()).isEqualTo("ShippoToken " + API_KEY);
    }

    @Test
    @DisplayName("shippoRestClient: resolves the requests against the configured base URL")
    void resolvesRequestsAgainstTheBaseUrl() {
        clientForTheServer().get().uri("/shipments").retrieve().toBodilessEntity();

        assertThat(path.get()).isEqualTo("/v1/shipments");
    }
}
