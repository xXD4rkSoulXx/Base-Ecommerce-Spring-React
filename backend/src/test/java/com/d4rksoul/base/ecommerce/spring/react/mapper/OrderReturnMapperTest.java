package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.response.OrderReturnResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderReturn;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderReturnItem;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReturnReason;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReturnStatus;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

class OrderReturnMapperTest {

    private final OrderReturnMapper mapper = new OrderReturnMapper(new OrderReturnItemMapper());

    @Test
    @DisplayName("toEntity: a new return always starts as requested")
    void toEntityStartsAsRequested() {
        Order order = new Order();

        OrderReturn orderReturn = mapper.toEntity(order, ReturnReason.DEFECTIVE, "Broken zip");

        assertThat(orderReturn)
            .hasFieldOrPropertyWithValue("order", order)
            .hasFieldOrPropertyWithValue("status", ReturnStatus.REQUESTED)
            .hasFieldOrPropertyWithValue("reason", ReturnReason.DEFECTIVE)
            .hasFieldOrPropertyWithValue("comment", "Broken zip");
    }

    @Test
    @DisplayName("toDto: copies the return data and maps every item")
    void toDtoMapsTheReturnAndItsItems() {
        Instant createdAt = Instant.parse("2026-11-01T10:00:00Z");

        OrderReturn orderReturn = OrderReturn.builder()
            .id(9L)
            .status(ReturnStatus.REJECTED)
            .reason(ReturnReason.CHANGED_MIND)
            .comment("Not for me")
            .refundAmount(new BigDecimal("10.00"))
            .createdAt(createdAt)
            .rejectionReason("Used item")
            .build();

        List<OrderReturnItem> items = List.of(
            returnItem(1L, 2),
            returnItem(2L, 1)
        );

        OrderReturnResponse response = mapper.toDto(orderReturn, items);

        assertThat(response.id()).isEqualTo(9L);
        assertThat(response.status()).isEqualTo(ReturnStatus.REJECTED);
        assertThat(response.reason()).isEqualTo(ReturnReason.CHANGED_MIND);
        assertThat(response.comment()).isEqualTo("Not for me");
        assertThat(response.refundAmount()).isEqualByComparingTo("10.00");
        assertThat(response.createdAt()).isEqualTo(createdAt);
        assertThat(response.refundedAt()).isNull();
        assertThat(response.rejectionReason()).isEqualTo("Used item");
        assertThat(response.items())
            .extracting("orderItemId", "quantity")
            .containsExactly(tuple(1L, 2), tuple(2L, 1));
    }

    private static OrderReturnItem returnItem(Long orderItemId, int quantity) {
        return OrderReturnItem.builder()
            .orderItem(
                OrderItem.builder()
                    .id(orderItemId)
                    .build()
            )
            .quantity(quantity)
            .build();
    }
}
