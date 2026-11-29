package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.OrderSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.OrderDetailsResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.OrderSummaryResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.PageResponse;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidOrderTransitionException;
import com.d4rksoul.base.ecommerce.spring.react.exception.OrderNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.service.OrderService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;

import java.time.Instant;
import java.util.List;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class OrderControllerTest extends ControllerSecurityTestBase {

    @Autowired
    private OrderService orderService;

    private static PageResponse<OrderSummaryResponse> page(List<OrderSummaryResponse> content) {
        return PageResponse.<OrderSummaryResponse>builder()
            .content(content)
            .page(0)
            .size(10)
            .totalElements(content.size())
            .totalPages(1)
            .first(true)
            .last(true)
            .build();
    }

    @Test
    @DisplayName("getOrders: reads the text, the dates, the page and the size from the query string")
    void getOrdersReadsTheFilter() throws Exception {
        Instant from = Instant.parse("2026-11-01T00:00:00Z");
        Instant to = Instant.parse("2026-11-30T00:00:00Z");

        OrderSummaryResponse summary = OrderSummaryResponse.builder()
            .id(4L)
            .status(OrderStatus.PAID)
            .currency("EUR")
            .build();

        given(orderService.getOrders(new OrderSearchRequest("jacket", from, to, 1, 5)))
            .willReturn(page(List.of(summary)));

        mockMvc.perform(
            get("/api/orders")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .param("q", "jacket")
                .param("from", "2026-11-01T00:00:00Z")
                .param("to", "2026-11-30T00:00:00Z")
                .param("page", "1")
                .param("size", "5")
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[0].id").value(4))
        .andExpect(jsonPath("$.content[0].status").value("PAID"));
    }

    @Test
    @DisplayName("getOrders: without parameters it asks for the first page of 10 orders")
    void getOrdersUsesTheDefaults() throws Exception {
        given(orderService.getOrders(
            new OrderSearchRequest(null, null, null, null, null)
        )).willReturn(page(List.of()));

        mockMvc.perform(get("/api/orders").header(HttpHeaders.AUTHORIZATION, bearer()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content").isEmpty());

        verify(orderService).getOrders(
            new OrderSearchRequest(null, null, null, 0, 10)
        );
    }

    @Test
    @DisplayName("getOrder: returns the details of the order")
    void getOrderReturnsDetails() throws Exception {
        given(orderService.getOrder(4L))
            .willReturn(
                OrderDetailsResponse.builder()
                    .id(4L)
                    .status(OrderStatus.SHIPPED)
                    .build()
            );

        mockMvc.perform(get("/api/orders/4").header(HttpHeaders.AUTHORIZATION, bearer()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(4))
            .andExpect(jsonPath("$.status").value("SHIPPED"));
    }

    @Test
    @DisplayName("getOrder: an order that is not found answers 404")
    void getOrderAnswers404() throws Exception {
        given(orderService.getOrder(4L)).willThrow(new OrderNotFoundException("Order not found"));

        mockMvc.perform(get("/api/orders/4").header(HttpHeaders.AUTHORIZATION, bearer()))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.message").value("Order not found"));
    }

    @Test
    @DisplayName("cancelOrder: cancels the paid order and answers 204")
    void cancelOrderAnswers204() throws Exception {
        mockMvc.perform(
            post("/api/orders/4/cancel")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(orderService).cancelPaidOrder(4L);
    }

    @Test
    @DisplayName("cancelOrder: an order that can no longer be cancelled answers 409")
    void cancelOrderAnswers409() throws Exception {
        willThrow(new InvalidOrderTransitionException("Order can no longer be cancelled"))
            .given(orderService).cancelPaidOrder(4L);

        mockMvc.perform(
            post("/api/orders/4/cancel")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.message")
        .value("Order can no longer be cancelled"));
    }

    @Test
    @DisplayName("cancelOrder: an order that is not found answers 404")
    void cancelOrderAnswers404() throws Exception {
        willThrow(new OrderNotFoundException("Order not found")).given(orderService).cancelPaidOrder(4L);

        mockMvc.perform(
            post("/api/orders/4/cancel")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .with(csrf())
        )
        .andExpect(status().isNotFound());
    }
}
