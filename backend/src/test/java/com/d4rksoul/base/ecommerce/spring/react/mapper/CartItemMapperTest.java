package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.response.CartItemResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.CartItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductColor;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductSize;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class CartItemMapperTest {

    private final CartItemMapper mapper = new CartItemMapper();

    @Test
    @DisplayName("toDto: copies the product, SKU and quantity data and the cover")
    void toDtoCopiesTheData() {
        CartItemResponse response = mapper.toDto(
            cartItem(0, 0, true, true),
            "cover.jpg"
        );

        assertThat(response.id()).isEqualTo(5L);
        assertThat(response.productSkuId()).isEqualTo(20L);
        assertThat(response.productId()).isEqualTo(10L);
        assertThat(response.productName()).isEqualTo("Jacket");
        assertThat(response.productRef()).isEqualTo("REF-1");
        assertThat(response.size()).isEqualTo(ProductSize.M);
        assertThat(response.color()).isEqualTo(ProductColor.BLACK);
        assertThat(response.price()).isEqualByComparingTo("100.00");
        assertThat(response.stock()).isEqualTo(7);
        assertThat(response.quantity()).isEqualTo(3);
        assertThat(response.cover()).isEqualTo("cover.jpg");
    }

    @Test
    @DisplayName("toDto: uses the product discount when the SKU has none")
    void toDtoUsesTheProductDiscountWhenTheSkuHasNone() {
        CartItemResponse response = mapper.toDto(
            cartItem(20, 0, true, true),
            null
        );

        assertThat(response.discountPercentage()).isEqualTo(20);
    }

    @Test
    @DisplayName("toDto: the SKU discount wins over the product discount")
    void toDtoPrefersTheSkuDiscount() {
        CartItemResponse response = mapper.toDto(
            cartItem(20, 35, true, true),
            null
        );

        assertThat(response.discountPercentage()).isEqualTo(35);
    }

    @ParameterizedTest(name = "product active={0}, SKU active={1} -> available={2}")
    @CsvSource({
        "true, true, true",
        "false, true, false",
        "true, false, false",
        "false, false, false"
    })
    @DisplayName("toDto: the item is available only when both the product and the SKU are active")
    void toDtoRequiresBothToBeActive(boolean productActive, boolean skuActive, boolean expected) {
        CartItemResponse response = mapper.toDto(
            cartItem(0, 0, productActive, skuActive),
            null
        );

        assertThat(response.available()).isEqualTo(expected);
    }

    private static CartItem cartItem(
        int productDiscount, int skuDiscount, boolean productActive, boolean skuActive
    ) {
        Product product = Product.builder()
            .id(10L)
            .ref("REF-1")
            .name("Jacket")
            .price(new BigDecimal("100.00"))
            .discountPercentage(productDiscount)
            .active(productActive)
            .build();

        ProductSku sku = ProductSku.builder()
            .id(20L)
            .product(product)
            .size(ProductSize.M)
            .color(ProductColor.BLACK)
            .stock(7)
            .discountPercentage(skuDiscount)
            .active(skuActive)
            .build();

        return CartItem.builder()
            .id(5L)
            .productSku(sku)
            .quantity(3)
            .build();
    }
}
