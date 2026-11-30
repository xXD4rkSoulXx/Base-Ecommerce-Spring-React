package com.d4rksoul.base.ecommerce.spring.react.mapper.admin;

import com.d4rksoul.base.ecommerce.spring.react.constant.Constants;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminStockItemResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductColor;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductSize;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class AdminStockMapperTest {

    private final AdminStockMapper mapper = new AdminStockMapper();

    @Test
    @DisplayName("toDto: copies the product and SKU data, the stock and the cover")
    void toDtoCopiesTheData() {
        AdminStockItemResponse response = mapper.toDto(sku(20), "cover.jpg");

        assertThat(response.skuId()).isEqualTo(2L);
        assertThat(response.productId()).isEqualTo(1L);
        assertThat(response.productName()).isEqualTo("Jacket");
        assertThat(response.productRef()).isEqualTo("REF-1");
        assertThat(response.size()).isEqualTo(ProductSize.M);
        assertThat(response.color()).isEqualTo(ProductColor.BLACK);
        assertThat(response.cover()).isEqualTo("cover.jpg");
        assertThat(response.stock()).isEqualTo(20);
    }

    @ParameterizedTest(name = "stock {0} -> lowStock {1}")
    @CsvSource({
        "0, true",
        "4, true",
        "5, true",
        "6, false",
        "50, false"
    })
    @DisplayName("toDto: the stock is low when it is at or below the threshold")
    void toDtoMarksLowStockUpToTheThreshold(int stock, boolean expected) {
        assertThat(Constants.LOW_STOCK_THRESHOLD).isEqualTo(5);

        AdminStockItemResponse response = mapper.toDto(sku(stock), null);

        assertThat(response.lowStock()).isEqualTo(expected);
    }

    private static ProductSku sku(int stock) {
        Product product = Product.builder()
            .id(1L)
            .ref("REF-1")
            .name("Jacket")
            .build();

        return ProductSku.builder()
            .id(2L)
            .product(product)
            .size(ProductSize.M)
            .color(ProductColor.BLACK)
            .stock(stock)
            .build();
    }
}
