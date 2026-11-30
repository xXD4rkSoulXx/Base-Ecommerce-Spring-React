package com.d4rksoul.base.ecommerce.spring.react.controller.admin;

import com.d4rksoul.base.ecommerce.spring.react.controller.ControllerSecurityTestBase;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminProductSkuImageResponse;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidImageException;
import com.d4rksoul.base.ecommerce.spring.react.service.admin.AdminProductSkuImageService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminProductSkuImageControllerTest extends ControllerSecurityTestBase {

    private static final String IMAGES_URL = "/api/admin/products/1/skus/2/images";

    @Autowired
    private AdminProductSkuImageService adminProductSkuImageService;

    @Test
    @DisplayName("uploadImage: stores the image and answers 201 with its data")
    void uploadImageAnswers201() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
            "file", "front.png", MediaType.IMAGE_PNG_VALUE, new byte[]{1, 2, 3}
        );

        given(adminProductSkuImageService.uploadImage(1L, 2L, file))
            .willReturn(
                AdminProductSkuImageResponse.builder()
                    .id(9L)
                    .path("velo-citi/front.png")
                    .productCover(false)
                    .skuCover(true)
                    .build()
            );

        mockMvc.perform(
                multipart(IMAGES_URL)
                    .file(file)
                    .header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_WRITE"))
                    .with(csrf())
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(9))
            .andExpect(jsonPath("$.path").value("velo-citi/front.png"))
            .andExpect(jsonPath("$.skuCover").value(true));
    }

    @Test
    @DisplayName("uploadImage: an image that is not valid answers 400")
    void uploadImageRejectsInvalidImage() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
            "file", "front.png", MediaType.IMAGE_PNG_VALUE, new byte[]{1}
        );

        given(adminProductSkuImageService.uploadImage(1L, 2L, file))
            .willThrow(new InvalidImageException("The image could not be read."));

        mockMvc.perform(
                multipart(IMAGES_URL)
                    .file(file)
                    .header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_WRITE"))
                    .with(csrf())
            )
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("The image could not be read."));
    }

    @Test
    @DisplayName("uploadImage: a request without the file answers 400")
    void uploadImageRejectsMissingFile() throws Exception {
        mockMvc.perform(
                multipart(IMAGES_URL)
                    .header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_WRITE"))
                    .with(csrf())
            )
            .andExpect(status().isBadRequest());

        verifyNoInteractions(adminProductSkuImageService);
    }

    @Test
    @DisplayName("uploadImage: a body that is not multipart answers 415")
    void uploadImageRejectsNonMultipartBody() throws Exception {
        mockMvc.perform(
                org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(IMAGES_URL)
                    .header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_WRITE"))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{}")
                    .with(csrf())
            )
            .andExpect(status().isUnsupportedMediaType());

        verifyNoInteractions(adminProductSkuImageService);
    }

    @Test
    @DisplayName("getImages: returns the images of the variant")
    void getImagesReturnsTheImages() throws Exception {
        given(adminProductSkuImageService.getImages(1L, 2L))
            .willReturn(List.of(
                AdminProductSkuImageResponse.builder().id(9L).path("a.png").build()
            ));

        mockMvc.perform(
                get(IMAGES_URL).header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_READ"))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(9));
    }

    @Test
    @DisplayName("setProductCover: sets the product cover and answers 204")
    void setProductCoverAnswers204() throws Exception {
        mockMvc.perform(
                put(IMAGES_URL + "/9/product-cover")
                    .header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_WRITE"))
                    .with(csrf())
            )
            .andExpect(status().isNoContent());

        verify(adminProductSkuImageService).setProductCover(1L, 2L, 9L);
    }

    @Test
    @DisplayName("setSkuCover: sets the variant cover and answers 204")
    void setSkuCoverAnswers204() throws Exception {
        mockMvc.perform(
                put(IMAGES_URL + "/9/sku-cover")
                    .header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_WRITE"))
                    .with(csrf())
            )
            .andExpect(status().isNoContent());

        verify(adminProductSkuImageService).setSkuCover(1L, 2L, 9L);
    }

    @Test
    @DisplayName("deleteImage: deletes the image and answers 204")
    void deleteImageAnswers204() throws Exception {
        mockMvc.perform(
                delete(IMAGES_URL + "/9")
                    .header(HttpHeaders.AUTHORIZATION, bearer("PRODUCTS_WRITE"))
                    .with(csrf())
            )
            .andExpect(status().isNoContent());

        verify(adminProductSkuImageService).deleteImage(1L, 2L, 9L);
    }
}
