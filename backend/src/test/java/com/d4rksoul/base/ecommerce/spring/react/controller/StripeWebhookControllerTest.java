package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.result.StripeCheckoutEventResult;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidWebhookSignatureException;
import com.d4rksoul.base.ecommerce.spring.react.integration.stripe.StripeApiClient;
import com.d4rksoul.base.ecommerce.spring.react.service.StripeWebhookService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.math.BigDecimal;
import java.util.Optional;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class StripeWebhookControllerTest extends ControllerSecurityTestBase {

    private static final String WEBHOOK_URL = "/api/webhooks/stripe";
    private static final String SIGNATURE_HEADER = "Stripe-Signature";
    private static final String PAYLOAD = "{\"id\":\"evt_1\"}";
    private static final String SIGNATURE = "t=1,v1=abc";

    @Autowired
    private StripeApiClient stripeApiClient;

    @Autowired
    private StripeWebhookService stripeWebhookService;

    @Test
    @DisplayName("handleStripeEvent: passes a checkout event to the service and answers 200")
    void handleStripeEventPassesTheCheckoutEvent() throws Exception {
        StripeCheckoutEventResult event = StripeCheckoutEventResult.builder()
            .type("checkout.session.completed")
            .sessionId("cs_1")
            .paymentStatus("paid")
            .paymentIntentId("pi_1")
            .taxAmount(BigDecimal.ONE)
            .totalAmount(BigDecimal.TEN)
            .build();

        given(stripeApiClient.parseCheckoutEvent(PAYLOAD, SIGNATURE))
            .willReturn(Optional.of(event));

        mockMvc.perform(
            post(WEBHOOK_URL)
                .header(SIGNATURE_HEADER, SIGNATURE)
                .contentType(MediaType.APPLICATION_JSON)
                .content(PAYLOAD)
        )
        .andExpect(status().isOk());

        verify(stripeWebhookService).handleEvent(event);
    }

    @Test
    @DisplayName("handleStripeEvent: an event that is not a checkout event answers 200 and is ignored")
    void handleStripeEventIgnoresOtherEvents() throws Exception {
        given(stripeApiClient.parseCheckoutEvent(PAYLOAD, SIGNATURE))
            .willReturn(Optional.empty());

        mockMvc.perform(
            post(WEBHOOK_URL)
                .header(SIGNATURE_HEADER, SIGNATURE)
                .contentType(MediaType.APPLICATION_JSON)
                .content(PAYLOAD)
        )
        .andExpect(status().isOk());

        verifyNoInteractions(stripeWebhookService);
    }

    @Test
    @DisplayName("handleStripeEvent: an invalid signature answers 400 and the event is not handled")
    void handleStripeEventRejectsInvalidSignature() throws Exception {
        given(stripeApiClient.parseCheckoutEvent(PAYLOAD, SIGNATURE))
            .willThrow(new InvalidWebhookSignatureException(
                "Invalid Stripe webhook signature. ", new RuntimeException("cause")
            ));

        mockMvc.perform(
            post(WEBHOOK_URL)
                .header(SIGNATURE_HEADER, SIGNATURE)
                .contentType(MediaType.APPLICATION_JSON)
                .content(PAYLOAD)
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message")
            .value("Invalid Stripe webhook signature. "));

        verifyNoInteractions(stripeWebhookService);
    }

    @Test
    @DisplayName("handleStripeEvent: a request without the signature header answers 400")
    void handleStripeEventRejectsMissingSignatureHeader() throws Exception {
        mockMvc.perform(
            post(WEBHOOK_URL)
                .contentType(MediaType.APPLICATION_JSON)
                .content(PAYLOAD)
        )
        .andExpect(status().isBadRequest());

        verifyNoInteractions(stripeApiClient, stripeWebhookService);
    }
}
