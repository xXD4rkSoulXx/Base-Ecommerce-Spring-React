package com.d4rksoul.base.ecommerce.spring.react.enums;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class ProductSizeTest {

    @Test
    @DisplayName("getLabel: ONE_SIZE is shown as \"One size\"")
    void labelOfOneSize() {
        assertThat(ProductSize.ONE_SIZE.getLabel()).isEqualTo("One size");
    }

    @ParameterizedTest(name = "{0} -> {1}")
    @CsvSource({
        "XS, XS",
        "M, M",
        "XXL, XXL"
    })
    @DisplayName("getLabel: a letter size keeps its name")
    void labelOfALetterSize(ProductSize size, String expected) {
        assertThat(size.getLabel()).isEqualTo(expected);
    }

    @ParameterizedTest(name = "{0} -> {1}")
    @CsvSource({
        "_15, 15",
        "_42, 42",
        "_46, 46"
    })
    @DisplayName("getLabel: a numeric size is shown without the leading underscore")
    void labelOfANumericSize(ProductSize size, String expected) {
        assertThat(size.getLabel()).isEqualTo(expected);
    }
}
