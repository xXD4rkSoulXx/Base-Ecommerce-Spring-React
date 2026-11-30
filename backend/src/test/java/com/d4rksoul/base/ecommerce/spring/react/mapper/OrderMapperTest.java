package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.CheckoutAddressRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.OrderDetailsResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ShippingRateResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.DiscountCode;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class OrderMapperTest {

    private static final BigDecimal SHIPPING = new BigDecimal("7.50");

    private final OrderMapper mapper = new OrderMapper();

    @Test
    @DisplayName("toEntity: starts the order as pending and snapshots the discount, shipping and address")
    void toEntityBuildsAPendingOrder() {
        User user = new User();

        DiscountCode discountCode = DiscountCode.builder()
            .code("SAVE15")
            .discountPercentage(15)
            .build();

        Order order = mapper.toEntity(user, discountCode, "eur", address(), rate());

        assertThat(order)
            .hasFieldOrPropertyWithValue("user", user)
            .hasFieldOrPropertyWithValue("status", OrderStatus.PENDING)
            .hasFieldOrPropertyWithValue("discountCode", discountCode)
            .hasFieldOrPropertyWithValue("discountPercentage", 15)
            .hasFieldOrPropertyWithValue("currency", "eur")
            .hasFieldOrPropertyWithValue("taxAmount", BigDecimal.ZERO)
            .hasFieldOrPropertyWithValue("shippingCost", SHIPPING)
            .hasFieldOrPropertyWithValue("shippingCarrier", "UPS")
            .hasFieldOrPropertyWithValue("shippingService", "Standard")
            .hasFieldOrPropertyWithValue("recipientName", "Ana Silva")
            .hasFieldOrPropertyWithValue("addressLine1", "Rua das Flores 1")
            .hasFieldOrPropertyWithValue("addressLine2", "2 Esq")
            .hasFieldOrPropertyWithValue("city", "Porto")
            .hasFieldOrPropertyWithValue("state", "Porto")
            .hasFieldOrPropertyWithValue("postalCode", "4000-001")
            .hasFieldOrPropertyWithValue("country", "PT")
            .hasFieldOrPropertyWithValue("phone", "+351912345678");
    }

    @Test
    @DisplayName("toEntity: without a discount code the order has no code and a zero percentage")
    void toEntityWithoutADiscountCode() {
        Order order = mapper.toEntity(new User(), null, "eur", address(), rate());

        assertThat(order.getDiscountCode()).isNull();
        assertThat(order.getDiscountPercentage()).isZero();
    }

    @Test
    @DisplayName("toDetailsDto: includes the discount code and passes the calculated values through")
    void toDetailsDtoIncludesTheDiscountCode() {
        DiscountCode discountCode = DiscountCode.builder()
            .code("SAVE15")
            .discountPercentage(15)
            .build();

        Order order = Order.builder()
            .id(1L)
            .status(OrderStatus.PAID)
            .discountCode(discountCode)
            .build();

        BigDecimal subtotal = new BigDecimal("100.00");
        BigDecimal discountAmount = new BigDecimal("15.00");

        Instant returnableUntil = Instant.parse("2026-12-01T10:00:00Z");

        OrderDetailsResponse response = mapper.toDetailsDto(
            order, List.of(), subtotal, discountAmount, List.of(), List.of(), List.of(), returnableUntil
        );

        assertThat(response.discountCode()).isEqualTo("SAVE15");
        assertThat(response.subtotal()).isSameAs(subtotal);
        assertThat(response.discountAmount()).isSameAs(discountAmount);
        assertThat(response.returnableUntil()).isEqualTo(returnableUntil);
    }

    @Test
    @DisplayName("toDetailsDto: an order without a discount code has no code in the response")
    void toDetailsDtoWithoutADiscountCode() {
        Order order = Order.builder()
            .id(1L)
            .status(OrderStatus.PAID)
            .build();

        OrderDetailsResponse response = mapper.toDetailsDto(
            order,
            List.of(),
            BigDecimal.ZERO,
            BigDecimal.ZERO,
            List.of(),
            List.of(),
            List.of(),
            null
        );

        assertThat(response.discountCode()).isNull();
        assertThat(response.returnableUntil()).isNull();
    }

    private static CheckoutAddressRequest address() {
        return new CheckoutAddressRequest(
            "Ana Silva",
            "Rua das Flores 1",
            "2 Esq",
            "Porto",
            "Porto", "4000-001", "PT", "+351912345678"
        );
    }

    private static ShippingRateResponse rate() {
        return ShippingRateResponse.builder()
            .rateId("rate-1")
            .carrier("UPS")
            .service("Standard")
            .amount(SHIPPING)
            .currency("eur")
            .build();
    }
}
