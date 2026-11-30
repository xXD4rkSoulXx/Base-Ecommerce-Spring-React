package com.d4rksoul.base.ecommerce.spring.react.controller.admin;

import com.d4rksoul.base.ecommerce.spring.react.controller.ControllerSecurityTestBase;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.enums.ShipmentStatus;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidOrderTransitionException;
import com.d4rksoul.base.ecommerce.spring.react.exception.OrderNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.service.admin.AdminOrderService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminOrderControllerTest extends ControllerSecurityTestBase {

    @Autowired
    private AdminOrderService adminOrderService;

    @Test
    @DisplayName("getShippingSlip: returns the PDF as an attachment named after the order")
    void getShippingSlipReturnsThePdf() throws Exception {
        byte[] pdf = {1, 2, 3};

        given(adminOrderService.getShippingSlip(7L)).willReturn(pdf);

        mockMvc.perform(
            get("/api/admin/orders/7/shipping-slip")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_READ"))
        )
        .andExpect(status().isOk())
        .andExpect(content().contentType(MediaType.APPLICATION_PDF))
        .andExpect(header().string(
            HttpHeaders.CONTENT_DISPOSITION,
            "attachment; filename=\"order-7-shipping-slip.pdf\""
        ))
        .andExpect(content().bytes(pdf));
    }

    @Test
    @DisplayName("getShippingSlip: an order that is not found answers 404")
    void getShippingSlipAnswers404() throws Exception {
        given(adminOrderService.getShippingSlip(7L))
            .willThrow(new OrderNotFoundException("Order not found with id: 7"));

        mockMvc.perform(
            get("/api/admin/orders/7/shipping-slip")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_READ"))
        )
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.message").value("Order not found with id: 7"));
    }

    @Test
    @DisplayName("changeStatus: changes the status and answers 204")
    void changeStatusAnswers204() throws Exception {
        mockMvc.perform(
            put("/api/admin/orders/7/status")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_WRITE"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"PROCESSING\"}")
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(adminOrderService).changeStatus(7L, OrderStatus.PROCESSING);
    }

    @Test
    @DisplayName("changeStatus: a transition that is not allowed answers 409")
    void changeStatusAnswers409() throws Exception {
        willThrow(new InvalidOrderTransitionException("Order 7 cannot move from SHIPPED to PROCESSING."))
            .given(adminOrderService).changeStatus(7L, OrderStatus.PROCESSING);

        mockMvc.perform(
            put("/api/admin/orders/7/status")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_WRITE"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"PROCESSING\"}")
                .with(csrf())
        )
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.message")
            .value("Order 7 cannot move from SHIPPED to PROCESSING."));
    }

    @Test
    @DisplayName("changeStatus: a missing status answers 400")
    void changeStatusRejectsMissingStatus() throws Exception {
        mockMvc.perform(
            put("/api/admin/orders/7/status")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_WRITE"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Status is required"));

        verifyNoInteractions(adminOrderService);
    }

    @Test
    @DisplayName("changeStatus: a status that does not exist answers 400")
    void changeStatusRejectsUnknownStatus() throws Exception {
        mockMvc.perform(
            put("/api/admin/orders/7/status")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_WRITE"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"TELEPORTED\"}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Malformed request body"));

        verifyNoInteractions(adminOrderService);
    }

    @Test
    @DisplayName("changeShipmentStatus: changes the shipment status and answers 204")
    void changeShipmentStatusAnswers204() throws Exception {
        mockMvc.perform(
            put("/api/admin/orders/7/shipments/3/status")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_WRITE"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"IN_TRANSIT\"}")
                .with(csrf())
        )
        .andExpect(status().isNoContent());

        verify(adminOrderService).changeShipmentStatus(7L, 3L, ShipmentStatus.IN_TRANSIT);
    }

    @Test
    @DisplayName("changeShipmentStatus: a missing status answers 400")
    void changeShipmentStatusRejectsMissingStatus() throws Exception {
        mockMvc.perform(
            put("/api/admin/orders/7/shipments/3/status")
                .header(HttpHeaders.AUTHORIZATION, bearer("ORDERS_WRITE"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}")
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Status is required"));

        verifyNoInteractions(adminOrderService);
    }
}
