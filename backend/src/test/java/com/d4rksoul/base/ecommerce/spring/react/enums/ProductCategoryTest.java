package com.d4rksoul.base.ecommerce.spring.react.enums;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.util.EnumSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class ProductCategoryTest {

    private static final Set<ProductSize> LETTER_SIZES = EnumSet.of(
        ProductSize.XS, ProductSize.S, ProductSize.M, ProductSize.L, ProductSize.XL, ProductSize.XXL
    );

    @ParameterizedTest
    @EnumSource(value = ProductCategory.class, names = {"OUTERWEAR", "TOPS", "BOTTOMS", "UNDERWEAR"})
    @DisplayName("clothing categories allow XS to XXL and nothing else")
    void clothingCategoriesAllowLetterSizes(ProductCategory category) {
        assertThat(category.getAllowedSizes()).containsExactlyInAnyOrderElementsOf(LETTER_SIZES);
    }

    @Test
    @DisplayName("FOOTWEAR allows the numeric sizes 15 to 46 and no letter size")
    void footwearAllowsNumericSizes() {
        Set<ProductSize> numericSizes = EnumSet.range(ProductSize._15, ProductSize._46);

        assertThat(ProductCategory.FOOTWEAR.getAllowedSizes())
            .containsExactlyInAnyOrderElementsOf(numericSizes)
            .doesNotContainAnyElementsOf(LETTER_SIZES)
            .doesNotContain(ProductSize.ONE_SIZE);
    }

    @Test
    @DisplayName("ACCESSORIES only allow one size")
    void accessoriesOnlyAllowOneSize() {
        assertThat(ProductCategory.ACCESSORIES.getAllowedSizes()).containsExactly(ProductSize.ONE_SIZE);
    }

    @Test
    @DisplayName("allowsSize: accepts a size of the category and rejects one from another")
    void allowsSizeChecksTheCategory() {
        assertThat(ProductCategory.TOPS.allowsSize(ProductSize.M)).isTrue();
        assertThat(ProductCategory.TOPS.allowsSize(ProductSize._42)).isFalse();
        assertThat(ProductCategory.FOOTWEAR.allowsSize(ProductSize._42)).isTrue();
        assertThat(ProductCategory.FOOTWEAR.allowsSize(ProductSize.M)).isFalse();
        assertThat(ProductCategory.ACCESSORIES.allowsSize(ProductSize.ONE_SIZE)).isTrue();
        assertThat(ProductCategory.ACCESSORIES.allowsSize(ProductSize.S)).isFalse();
    }

    @Test
    @DisplayName("the allowed sizes of a category cannot be changed")
    void allowedSizesAreUnmodifiable() {
        assertThat(ProductCategory.TOPS.getAllowedSizes()).isUnmodifiable();
    }
}
