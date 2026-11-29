package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.MergeCartItemRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.CartResponse;
import com.d4rksoul.base.ecommerce.spring.react.exception.CartLimitException;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidDiscountCodeException;
import com.d4rksoul.base.ecommerce.spring.react.service.CartService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CartControllerTest extends ControllerSecurityTestBase {

    private static final String QUANTITY_MESSAGE = "Quantity must be between 1 and 10";

    @Autowired
    private CartService cartService;

    private static CartResponse cart(String discountCode, int discountPercentage) {
        return CartResponse.builder()
            .items(List.of())
            .discountCode(discountCode)
            .discountPercentage(discountPercentage)
            .build();
    }

    @Test
    @DisplayName("getCart: returns the cart of the signed in customer")
    void getCartReturnsTheCart() throws Exception {
        given(cartService.getCart()).willReturn(cart("SAVE10", 10));

        mockMvc.perform(get("/api/cart").header(HttpHeaders.AUTHORIZATION, bearer()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.discountCode").value("SAVE10"))
            .andExpect(jsonPath("$.discountPercentage").value(10));
    }

    @Test
    @DisplayName("addToCart: a valid request adds the item and returns the cart")
    void addToCartAddsTheItem() throws Exception {
        given(cartService.addToCart(3L, 2))
            .willReturn(cart(null, 0));

        mockMvc.perform(
            post("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productSkuId\":3,\"quantity\":2}")
                .with(csrf())
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.discountPercentage").value(0));

        verify(cartService).addToCart(3L, 2);
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 11, -1})
    @DisplayName("addToCart: a quantity outside 1 to 10 answers 400")
    void addToCartRejectsInvalidQuantity(int quantity) throws Exception {
        mockMvc.perform(
            post("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productSkuId\":3,\"quantity\":" + quantity + "}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value(QUANTITY_MESSAGE));

        verifyNoInteractions(cartService);
    }

    @Test
    @DisplayName("addToCart: a request without the product answers 400")
    void addToCartRejectsMissingProduct() throws Exception {
        mockMvc.perform(
            post("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"quantity\":1}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Product is required"));

        verifyNoInteractions(cartService);
    }

    @Test
    @DisplayName("addToCart: a cart that is too big answers 400 with the service message")
    void addToCartAnswers400WhenTheCartIsFull() throws Exception {
        given(cartService.addToCart(3L, 1))
            .willThrow(new CartLimitException("Cart limit reached"));

        mockMvc.perform(
            post("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"productSkuId\":3,\"quantity\":1}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Cart limit reached"));
    }

    @Test
    @DisplayName("mergeCart: merges the guest items and answers 204")
    void mergeCartAnswers204() throws Exception {
        mockMvc.perform(
            post("/api/cart/merge")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"productSkuId\":3,\"quantity\":2}]}")
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(cartService).mergeCart(List.of(new MergeCartItemRequest(3L, 2)));
    }

    @Test
    @DisplayName("mergeCart: more than 20 guest items answers 400")
    void mergeCartRejectsTooManyItems() throws Exception {
        String items = IntStream.rangeClosed(1, 21)
            .mapToObj(id -> "{\"productSkuId\":" + id + ",\"quantity\":1}")
            .collect(Collectors.joining(","));

        mockMvc.perform(
            post("/api/cart/merge")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[" + items + "]}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Too many items."));

        verifyNoInteractions(cartService);
    }

    @Test
    @DisplayName("mergeCart: an item with an invalid quantity answers 400")
    void mergeCartRejectsInvalidItem() throws Exception {
        mockMvc.perform(
            post("/api/cart/merge")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"productSkuId\":3,\"quantity\":0}]}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value(QUANTITY_MESSAGE));

        verifyNoInteractions(cartService);
    }

    @Test
    @DisplayName("applyDiscountCode: a valid code is applied and the cart is returned")
    void applyDiscountCodeReturnsTheCart() throws Exception {
        given(cartService.applyDiscountCode("SAVE10"))
            .willReturn(cart("SAVE10", 10));

        mockMvc.perform(
            post("/api/cart/discount")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"SAVE10\"}")
                .with(csrf())
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.discountCode").value("SAVE10"));
    }

    @Test
    @DisplayName("applyDiscountCode: a blank code answers 400")
    void applyDiscountCodeRejectsBlankCode() throws Exception {
        mockMvc.perform(
            post("/api/cart/discount")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"   \"}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Code is required"));

        verifyNoInteractions(cartService);
    }

    @Test
    @DisplayName("applyDiscountCode: a code longer than 20 characters answers 400")
    void applyDiscountCodeRejectsLongCode() throws Exception {
        mockMvc.perform(
            post("/api/cart/discount")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"" + "A".repeat(21) + "\"}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Invalid discount code"));

        verifyNoInteractions(cartService);
    }

    @Test
    @DisplayName("applyDiscountCode: a code the service rejects answers 400 with its message")
    void applyDiscountCodeAnswers400ForInvalidCode() throws Exception {
        given(cartService.applyDiscountCode("EXPIRED"))
            .willThrow(new InvalidDiscountCodeException("Invalid discount code"));

        mockMvc.perform(
            post("/api/cart/discount")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"EXPIRED\"}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Invalid discount code"));
    }

    @Test
    @DisplayName("updateQuantity: changes the quantity of the item and returns the cart")
    void updateQuantityChangesTheItem() throws Exception {
        given(cartService.updateQuantity(3L, 4))
            .willReturn(cart(null, 0));

        mockMvc.perform(
            put("/api/cart/3")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"quantity\":4}")
                .with(csrf())
        )
        .andExpect(status().isOk());

        verify(cartService).updateQuantity(3L, 4);
    }

    @Test
    @DisplayName("updateQuantity: a quantity above 10 answers 400")
    void updateQuantityRejectsInvalidQuantity() throws Exception {
        mockMvc.perform(
            put("/api/cart/3")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"quantity\":11}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value(QUANTITY_MESSAGE));

        verifyNoInteractions(cartService);
    }

    @Test
    @DisplayName("removeFromCart: removes the item and returns the cart")
    void removeFromCartRemovesTheItem() throws Exception {
        given(cartService.removeFromCart(3L))
            .willReturn(cart(null, 0));

        mockMvc.perform(
            delete("/api/cart/3")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isOk());

        verify(cartService).removeFromCart(3L);
    }

    @Test
    @DisplayName("removeDiscountCode: removes the discount code and returns the cart")
    void removeDiscountCodeRemovesTheCode() throws Exception {
        given(cartService.removeDiscountCode()).willReturn(cart(null, 0));

        mockMvc.perform(
            delete("/api/cart/discount")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isOk());

        verify(cartService).removeDiscountCode();
    }

    @Test
    @DisplayName("clearCart: empties the cart and answers 204")
    void clearCartAnswers204() throws Exception {
        mockMvc.perform(
            delete("/api/cart")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(cartService).clearCart();
    }
}
