package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.response.CartItemResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.CartResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.DiscountCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CartMapperTest {

    private final CartMapper mapper = new CartMapper();

    @Test
    @DisplayName("toDto: includes the code and the percentage of the applied discount code")
    void toDtoIncludesTheDiscountCode() {
        List<CartItemResponse> items = List.of();

        DiscountCode discountCode = DiscountCode.builder()
            .code("SAVE15")
            .discountPercentage(15)
            .build();

        CartResponse response = mapper.toDto(items, discountCode);

        assertThat(response.items()).isSameAs(items);
        assertThat(response.discountCode()).isEqualTo("SAVE15");
        assertThat(response.discountPercentage()).isEqualTo(15);
    }

    @Test
    @DisplayName("toDto: without a discount code there is no code and the percentage is zero")
    void toDtoWithoutADiscountCode() {
        CartResponse response = mapper.toDto(List.of(), null);

        assertThat(response.discountCode()).isNull();
        assertThat(response.discountPercentage()).isZero();
    }
}
