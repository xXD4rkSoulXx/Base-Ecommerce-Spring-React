package com.d4rksoul.base.ecommerce.spring.react.storage;

import com.d4rksoul.base.ecommerce.spring.react.enums.ImageFormat;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OptimizedImageTest {

    @Test
    @DisplayName("equals: two images with the same bytes and format are equal")
    void equalsComparesTheContentOfTheArray() {
        OptimizedImage first = new OptimizedImage(new byte[]{1, 2, 3}, ImageFormat.JPEG);
        OptimizedImage second = new OptimizedImage(new byte[]{1, 2, 3}, ImageFormat.JPEG);

        assertThat(first).isEqualTo(second).hasSameHashCodeAs(second);
    }

    @Test
    @DisplayName("equals: images with different bytes or a different format are not equal")
    void equalsDetectsDifferences() {
        OptimizedImage image = new OptimizedImage(new byte[]{1, 2, 3}, ImageFormat.JPEG);

        assertThat(image)
            .isNotEqualTo(new OptimizedImage(new byte[]{1, 2, 4}, ImageFormat.JPEG))
            .isNotEqualTo(new OptimizedImage(new byte[]{1, 2, 3}, ImageFormat.PNG));
    }

    @Test
    @DisplayName("toString: shows the size and the format, not the bytes")
    void toStringDoesNotPrintTheBytes() {
        OptimizedImage image = new OptimizedImage(new byte[]{1, 2, 3}, ImageFormat.PNG);

        assertThat(image).hasToString("OptimizedImage[content=3 bytes, format=PNG]");
    }
}
