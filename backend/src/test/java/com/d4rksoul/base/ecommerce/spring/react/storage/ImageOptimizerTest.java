package com.d4rksoul.base.ecommerce.spring.react.storage;

import com.d4rksoul.base.ecommerce.spring.react.constant.Constants;
import com.d4rksoul.base.ecommerce.spring.react.enums.ImageFormat;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidImageException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImageOptimizerTest {

    private static final int OPAQUE_WHITE = 0xFFFFFFFF;
    private static final int TRANSPARENT = 0x00000000;

    private final ImageOptimizer optimizer = new ImageOptimizer();

    @Test
    @DisplayName("optimize: a WebP image is returned untouched")
    void optimizeKeepsWebpAsIs() {
        byte[] content = {1, 2, 3, 4};

        OptimizedImage result = optimizer.optimize(content, ImageFormat.WEBP);

        assertThat(result.content()).isSameAs(content);
        assertThat(result.format()).isEqualTo(ImageFormat.WEBP);
    }

    @Test
    @DisplayName("optimize: an opaque PNG is converted to JPEG")
    void optimizeConvertsAnOpaquePngToJpeg() throws IOException {
        byte[] content = png(image(100, 80, BufferedImage.TYPE_INT_RGB));

        OptimizedImage result = optimizer.optimize(content, ImageFormat.PNG);

        assertThat(result.format()).isEqualTo(ImageFormat.JPEG);
        assertThat(isJpeg(result.content())).isTrue();
    }

    @Test
    @DisplayName("optimize: a PNG with an alpha channel but no transparent pixel is converted to JPEG")
    void optimizeConvertsAnAlphaPngWithoutTransparencyToJpeg() throws IOException {
        byte[] content = png(image(100, 80, BufferedImage.TYPE_INT_ARGB));

        OptimizedImage result = optimizer.optimize(content, ImageFormat.PNG);

        assertThat(result.format()).isEqualTo(ImageFormat.JPEG);
    }

    @Test
    @DisplayName("optimize: a PNG with a transparent pixel stays PNG")
    void optimizeKeepsPngWhenThereIsTransparency() throws IOException {
        BufferedImage source = image(100, 80, BufferedImage.TYPE_INT_ARGB);
        source.setRGB(50, 40, TRANSPARENT);

        OptimizedImage result = optimizer.optimize(png(source), ImageFormat.PNG);

        assertThat(result.format()).isEqualTo(ImageFormat.PNG);
        assertThat(isJpeg(result.content())).isFalse();
    }

    @Test
    @DisplayName("optimize: an image wider than the maximum width is resized keeping the aspect ratio")
    void optimizeResizesAWideImage() throws IOException {
        byte[] content = png(image(2400, 1000, BufferedImage.TYPE_INT_RGB));

        BufferedImage result = decode(optimizer.optimize(content, ImageFormat.PNG).content());

        assertThat(result.getWidth()).isEqualTo(Constants.IMAGE_MAX_WIDTH);
        assertThat(result.getHeight()).isEqualTo(500);
    }

    @Test
    @DisplayName("optimize: an image within the maximum width keeps its dimensions")
    void optimizeKeepsTheDimensionsOfASmallImage() throws IOException {
        byte[] content = png(image(800, 600, BufferedImage.TYPE_INT_RGB));

        BufferedImage result = decode(optimizer.optimize(content, ImageFormat.PNG).content());

        assertThat(result.getWidth()).isEqualTo(800);
        assertThat(result.getHeight()).isEqualTo(600);
    }

    @Test
    @DisplayName("optimize: content that is not an image is rejected")
    void optimizeRejectsContentThatIsNotAnImage() {
        byte[] content = "not an image".getBytes();

        assertThatThrownBy(() -> optimizer.optimize(content, ImageFormat.PNG))
            .isInstanceOf(InvalidImageException.class)
            .hasMessage("The image could not be read.");
    }

    @Test
    @DisplayName("optimize: an image with too many pixels is rejected before it is decoded")
    void optimizeRejectsAnImageWithTooManyPixels() throws IOException {
        BufferedImage huge = new BufferedImage(7000, 6000, BufferedImage.TYPE_BYTE_BINARY);
        byte[] content = png(huge);

        assertThatThrownBy(() -> optimizer.optimize(content, ImageFormat.PNG))
            .isInstanceOf(InvalidImageException.class)
            .hasMessage("The image dimensions are too large.");
    }

    private static BufferedImage image(int width, int height, int type) {
        BufferedImage image = new BufferedImage(width, height, type);

        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                image.setRGB(x, y, OPAQUE_WHITE);
            }
        }

        return image;
    }

    private static byte[] png(BufferedImage image) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "png", output);

        return output.toByteArray();
    }

    private static BufferedImage decode(byte[] content) throws IOException {
        return ImageIO.read(new ByteArrayInputStream(content));
    }

    private static boolean isJpeg(byte[] content) {
        return content.length > 2 && (content[0] & 0xFF) == 0xFF && (content[1] & 0xFF) == 0xD8;
    }
}
