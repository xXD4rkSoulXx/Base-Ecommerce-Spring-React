package com.d4rksoul.base.ecommerce.spring.react.mapper.admin;

import com.d4rksoul.base.ecommerce.spring.react.dto.projection.CustomerOrderStatsProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminCustomerResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class AdminCustomerMapperTest {

    private final AdminCustomerMapper mapper = new AdminCustomerMapper();

    @Test
    @DisplayName("toDto: includes the number of orders and the date of the last one")
    void toDtoIncludesTheOrderStats() {
        Instant lastOrderAt = Instant.parse("2026-11-20T12:00:00Z");

        AdminCustomerResponse response = mapper.toDto(
            user(), new CustomerOrderStatsProjection(1L, 4L, lastOrderAt)
        );

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.email()).isEqualTo("ana@example.com");
        assertThat(response.firstName()).isEqualTo("Ana");
        assertThat(response.lastName()).isEqualTo("Silva");
        assertThat(response.orders()).isEqualTo(4L);
        assertThat(response.lastOrderAt()).isEqualTo(lastOrderAt);
    }

    @Test
    @DisplayName("toDto: a customer without orders has zero orders and no last order date")
    void toDtoWithoutOrders() {
        AdminCustomerResponse response = mapper.toDto(user(), null);

        assertThat(response.orders()).isZero();
        assertThat(response.lastOrderAt()).isNull();
    }

    private static User user() {
        return User.builder()
            .id(1L)
            .email("ana@example.com")
            .firstName("Ana")
            .lastName("Silva")
            .build();
    }
}
