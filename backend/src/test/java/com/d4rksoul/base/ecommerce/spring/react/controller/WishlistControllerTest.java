package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.response.ProductResponse;
import com.d4rksoul.base.ecommerce.spring.react.exception.ProductNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.service.WishlistService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.LongStream;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class WishlistControllerTest extends ControllerSecurityTestBase {

    @Autowired
    private WishlistService wishlistService;

    @Test
    @DisplayName("getWishlist: returns the products in the wishlist")
    void getWishlistReturnsTheProducts() throws Exception {
        given(wishlistService.getWishlist())
            .willReturn(List.of(
                ProductResponse.builder()
                    .id(1L)
                    .name("Shell Jacket")
                    .build()
            ));

        mockMvc.perform(get("/api/wishlist").header(HttpHeaders.AUTHORIZATION, bearer()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Shell Jacket"));
    }

    @Test
    @DisplayName("addToWishlist: adds the product and answers 204")
    void addToWishlistAnswers204() throws Exception {
        mockMvc.perform(
            post("/api/wishlist/1")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(wishlistService).addToWishlist(1L);
    }

    @Test
    @DisplayName("addToWishlist: a product that is not found answers 404")
    void addToWishlistAnswers404() throws Exception {
        willThrow(new ProductNotFoundException("Product not found with id: 1"))
            .given(wishlistService).addToWishlist(1L);

        mockMvc.perform(
            post("/api/wishlist/1")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.message").value("Product not found with id: 1"));
    }

    @Test
    @DisplayName("mergeWishlist: merges the guest products and answers 204")
    void mergeWishlistAnswers204() throws Exception {
        mockMvc.perform(
            post("/api/wishlist/merge")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productIds\":[1,2]}")
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(wishlistService).mergeWishlist(List.of(1L, 2L));
    }

    @Test
    @DisplayName("mergeWishlist: more than 100 products answers 400")
    void mergeWishlistRejectsTooManyProducts() throws Exception {
        String ids = LongStream.rangeClosed(1, 101)
            .mapToObj(String::valueOf)
            .collect(Collectors.joining(","));

        mockMvc.perform(
            post("/api/wishlist/merge")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productIds\":[" + ids + "]}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Too many items."));

        verifyNoInteractions(wishlistService);
    }

    @Test
    @DisplayName("mergeWishlist: a null product id answers 400")
    void mergeWishlistRejectsNullProductId() throws Exception {
        mockMvc.perform(
            post("/api/wishlist/merge")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productIds\":[1,null]}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Items cannot be null."));

        verifyNoInteractions(wishlistService);
    }

    @Test
    @DisplayName("removeFromWishlist: removes the product and answers 204")
    void removeFromWishlistAnswers204() throws Exception {
        mockMvc.perform(
            delete("/api/wishlist/1")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(wishlistService).removeFromWishlist(1L);
    }

    @Test
    @DisplayName("clearWishlist: empties the wishlist and answers 204")
    void clearWishlistAnswers204() throws Exception {
        mockMvc.perform(
            delete("/api/wishlist")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(wishlistService).clearWishlist();
    }
}
