package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.response.ProductDetailsResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSkuImage;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductColor;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductSize;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

class ProductMapperTest {

    private final ProductMapper mapper = new ProductMapper(new ProductSkuMapper());

    @Test
    @DisplayName("toDetailsDto: only active SKUs are included, with their images")
    void toDetailsDtoOmitsInactiveSkus() {
        Product product = product(
            sku(1L, ProductSize.M, true, "m-front.jpg", "m-back.jpg"),
            sku(2L, ProductSize.L, false, "l-front.jpg")
        );

        ProductDetailsResponse response = mapper.toDetailsDto(product, 4.5, 12L);

        assertThat(response.productSkus())
            .extracting("id", "size", "paths")
            .containsExactly(tuple(1L, ProductSize.M, List.of("m-front.jpg", "m-back.jpg")));
    }

    @Test
    @DisplayName("toDetailsDto: passes the rating and the number of reviews through")
    void toDetailsDtoKeepsTheRating() {
        ProductDetailsResponse response = mapper.toDetailsDto(product(), 4.5, 12L);

        assertThat(response.averageRating()).isEqualTo(4.5);
        assertThat(response.totalReviews()).isEqualTo(12L);
    }

    @Test
    @DisplayName("toDetailsDto: a product without reviews has a zero rating and zero reviews")
    void toDetailsDtoWithoutReviews() {
        ProductDetailsResponse response = mapper.toDetailsDto(
            product(), null, null
        );

        assertThat(response.averageRating()).isZero();
        assertThat(response.totalReviews()).isZero();
    }

    private static Product product(ProductSku... skus) {
        return Product.builder()
            .id(10L)
            .ref("REF-1")
            .name("Jacket")
            .description("Warm jacket")
            .price(new BigDecimal("100.00"))
            .discountPercentage(10)
            .productSkus(List.of(skus))
            .build();
    }

    private static ProductSku sku(
        Long id, ProductSize size, boolean active, String... paths
    ) {
        List<ProductSkuImage> images = java.util.Arrays.stream(paths)
            .map(path ->
                ProductSkuImage.builder()
                    .path(path)
                    .build()
            )
            .toList();

        return ProductSku.builder()
            .id(id)
            .size(size)
            .color(ProductColor.BLACK)
            .active(active)
            .productSkuImages(images)
            .build();
    }
}
