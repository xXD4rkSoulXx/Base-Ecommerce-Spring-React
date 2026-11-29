package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.CheckoutAddressRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.CreateOrderRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.CheckoutSessionResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ShippingRateResponse;
import com.d4rksoul.base.ecommerce.spring.react.exception.CheckoutInProgressException;
import com.d4rksoul.base.ecommerce.spring.react.exception.EmptyCartException;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidShippingRateException;
import com.d4rksoul.base.ecommerce.spring.react.service.PaymentService;
import com.d4rksoul.base.ecommerce.spring.react.service.ShippingRateService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CheckoutControllerTest extends ControllerSecurityTestBase {

    private static final String ADDRESS = """
        {"recipientName":" Ana Silva ","addressLine1":"Rua das Flores 1","city":"Lisbon",
         "postalCode":"1000-001","country":" pt ","phone":"+351912345678"}
    """;

    @Autowired
    private ShippingRateService shippingRateService;
    @Autowired
    private PaymentService paymentService;

    private static CheckoutAddressRequest address() {
        return new CheckoutAddressRequest(
            "Ana Silva",
            "Rua das Flores 1",
            null,
            "Lisbon",
            null,
            "1000-001",
            "PT",
            "+351912345678"
        );
    }

    @Test
    @DisplayName("getShippingRates: trims and normalizes the address before asking for rates")
    void getShippingRatesNormalizesTheAddress() throws Exception {
        ShippingRateResponse rate = ShippingRateResponse.builder()
            .rateId("rate-1")
            .carrier("DHL")
            .amount(new BigDecimal("6.50"))
            .currency("EUR")
            .build();

        given(shippingRateService.getShippingRates(address())).willReturn(List.of(rate));

        mockMvc.perform(
            post("/api/checkout/shipping-rates")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(ADDRESS)
                .with(csrf())
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].rateId").value("rate-1"))
        .andExpect(jsonPath("$[0].carrier").value("DHL"));
    }

    @ParameterizedTest(name = "shipping-rates: phone \"{0}\" and country \"{1}\" -> 400")
    @CsvSource(delimiter = '|', value = {
        "912345678|PT|Phone must be in international format, e.g. +351912345678",
        "+351912345678|PRT|Country must be a 2-letter code, e.g. PT"
    })
    @DisplayName("getShippingRates: an invalid phone or country answers 400")
    void getShippingRatesRejectsInvalidAddress(
        String phone, String country, String message
    ) throws Exception {
        String body = """
            {"recipientName":"Ana Silva","addressLine1":"Rua das Flores 1","city":"Lisbon",
             "postalCode":"1000-001","country":"%s","phone":"%s"}
            """.formatted(country, phone);

        mockMvc.perform(
            post("/api/checkout/shipping-rates")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value(message));

        verifyNoInteractions(shippingRateService);
    }

    @Test
    @DisplayName("getShippingRates: a request without the city answers 400")
    void getShippingRatesRejectsMissingCity() throws Exception {
        String body = """
            {"recipientName":"Ana Silva","addressLine1":"Rua das Flores 1",
             "postalCode":"1000-001","country":"PT","phone":"+351912345678"}
        """;

        mockMvc.perform(
            post("/api/checkout/shipping-rates")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("City is required"));

        verifyNoInteractions(shippingRateService);
    }

    @Test
    @DisplayName("getShippingRates: an empty cart answers 400 with the service message")
    void getShippingRatesAnswers400ForAnEmptyCart() throws Exception {
        given(shippingRateService.getShippingRates(any(CheckoutAddressRequest.class)))
            .willThrow(new EmptyCartException("Your cart is empty"));

        mockMvc.perform(
            post("/api/checkout/shipping-rates")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(ADDRESS)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Your cart is empty"));
    }

    @Test
    @DisplayName("createSession: a valid request returns the payment page url")
    void createSessionReturnsTheUrl() throws Exception {
        String body = """
            {"address":%s,"rateId":"rate-1"}
        """.formatted(ADDRESS);

        given(paymentService.createCheckoutSession(new CreateOrderRequest(address(), "rate-1")))
            .willReturn(CheckoutSessionResponse.builder().url("https://stripe.test/pay/1").build());

        mockMvc.perform(
            post("/api/checkout/session")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.url").value("https://stripe.test/pay/1"));
    }

    @Test
    @DisplayName("createSession: a request without the shipping rate answers 400")
    void createSessionRejectsMissingRate() throws Exception {
        String body = """
            {"address":%s}
        """.formatted(ADDRESS);

        mockMvc.perform(
            post("/api/checkout/session")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Shipping rate is required"));

        verifyNoInteractions(paymentService);
    }

    @Test
    @DisplayName("createSession: a request without the address answers 400")
    void createSessionRejectsMissingAddress() throws Exception {
        mockMvc.perform(
            post("/api/checkout/session")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"rateId\":\"rate-1\"}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Address is required"));

        verifyNoInteractions(paymentService);
    }

    @Test
    @DisplayName("createSession: a shipping rate the service rejects answers 400")
    void createSessionAnswers400ForInvalidRate() throws Exception {
        String body = """
            {"address":%s,"rateId":"expired"}
        """.formatted(ADDRESS);

        given(paymentService.createCheckoutSession(any(CreateOrderRequest.class)))
            .willThrow(new InvalidShippingRateException("Shipping rate is no longer valid"));

        mockMvc.perform(
            post("/api/checkout/session")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Shipping rate is no longer valid"));
    }

    @Test
    @DisplayName("createSession: a checkout that is already in progress answers 409")
    void createSessionAnswers409WhenCheckoutIsInProgress() throws Exception {
        String body = """
            {"address":%s,"rateId":"rate-1"}
        """.formatted(ADDRESS);

        given(paymentService.createCheckoutSession(any(CreateOrderRequest.class)))
            .willThrow(new CheckoutInProgressException("A checkout is already in progress"));

        mockMvc.perform(
            post("/api/checkout/session")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.message").value("A checkout is already in progress"));
    }
}
