package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.CreateReturnItemRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.CreateReturnRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.OrderReturnResponse;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReturnReason;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReturnStatus;
import com.d4rksoul.base.ecommerce.spring.react.exception.InvalidReturnRequestException;
import com.d4rksoul.base.ecommerce.spring.react.exception.OrderNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.exception.ReturnNotAllowedException;
import com.d4rksoul.base.ecommerce.spring.react.exception.ReturnNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.service.OrderReturnService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class OrderReturnControllerTest extends ControllerSecurityTestBase {

    private static final String VALID_RETURN = """
        {"reason":"DEFECTIVE","comment":"Zip broke","items":[{"orderItemId":8,"quantity":1}]}
    """;

    @Autowired
    private OrderReturnService orderReturnService;

    private org.springframework.test.web.servlet.ResultActions requestReturn(
        String body
    ) throws Exception {
        return mockMvc.perform(
            post("/api/orders/4/returns")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        );
    }

    @Test
    @DisplayName("requestReturn: a valid request answers 201 with the created return")
    void requestReturnAnswers201() throws Exception {
        CreateReturnRequest request = new CreateReturnRequest(
            ReturnReason.DEFECTIVE,
            "Zip broke",
            List.of(new CreateReturnItemRequest(8L, 1))
        );

        given(orderReturnService.requestReturn(4L, request))
            .willReturn(
                OrderReturnResponse.builder()
                    .id(2L)
                    .status(ReturnStatus.REQUESTED)
                    .build()
            );

        requestReturn(VALID_RETURN)
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(2))
            .andExpect(jsonPath("$.status").value("REQUESTED"));
    }

    @Test
    @DisplayName("requestReturn: a request without the reason answers 400")
    void requestReturnRejectsMissingReason() throws Exception {
        requestReturn("{\"items\":[{\"orderItemId\":8,\"quantity\":1}]}")
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Return reason is required."));

        verifyNoInteractions(orderReturnService);
    }

    @Test
    @DisplayName("requestReturn: a reason that does not exist answers 400")
    void requestReturnRejectsUnknownReason() throws Exception {
        requestReturn("{\"reason\":\"BORED\",\"items\":[{\"orderItemId\":8,\"quantity\":1}]}")
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Malformed request body"));

        verifyNoInteractions(orderReturnService);
    }

    @Test
    @DisplayName("requestReturn: a request without items answers 400")
    void requestReturnRejectsEmptyItems() throws Exception {
        requestReturn("{\"reason\":\"DEFECTIVE\",\"items\":[]}")
            .andExpect(status().isBadRequest())
            .andExpect(
                jsonPath("$.message")
                    .value("Select at least one item to return.")
            );

        verifyNoInteractions(orderReturnService);
    }

    @Test
    @DisplayName("requestReturn: an item with a quantity below 1 answers 400")
    void requestReturnRejectsInvalidQuantity() throws Exception {
        requestReturn("{\"reason\":\"DEFECTIVE\",\"items\":[{\"orderItemId\":8,\"quantity\":0}]}")
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Quantity must be at least 1."));

        verifyNoInteractions(orderReturnService);
    }

    @Test
    @DisplayName("requestReturn: a comment longer than 500 characters answers 400")
    void requestReturnRejectsLongComment() throws Exception {
        String body = """
            {"reason":"DEFECTIVE","comment":"%s","items":[{"orderItemId":8,"quantity":1}]}
            """.formatted("a".repeat(501));

        requestReturn(body)
            .andExpect(status().isBadRequest())
            .andExpect(
                jsonPath("$.message")
                    .value("Comment cannot exceed 500 characters.")
            );

        verifyNoInteractions(orderReturnService);
    }

    @Test
    @DisplayName("requestReturn: an order that is not found answers 404")
    void requestReturnAnswers404() throws Exception {
        given(orderReturnService.requestReturn(any(Long.class), any(CreateReturnRequest.class)))
            .willThrow(new OrderNotFoundException("Order not found"));

        requestReturn(VALID_RETURN)
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.message").value("Order not found"));
    }

    @Test
    @DisplayName("requestReturn: an order that cannot be returned answers 409")
    void requestReturnAnswers409() throws Exception {
        given(orderReturnService.requestReturn(any(Long.class), any(CreateReturnRequest.class)))
            .willThrow(new ReturnNotAllowedException("This order cannot be returned"));

        requestReturn(VALID_RETURN)
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.message").value("This order cannot be returned"));
    }

    @Test
    @DisplayName("requestReturn: items the service rejects answer 400")
    void requestReturnAnswers400ForInvalidItems() throws Exception {
        given(orderReturnService.requestReturn(any(Long.class), any(CreateReturnRequest.class)))
            .willThrow(new InvalidReturnRequestException("Invalid return items"));

        requestReturn(VALID_RETURN)
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Invalid return items"));
    }

    @Test
    @DisplayName("getReturnSlip: returns the pdf as an attachment named after the return")
    void getReturnSlipReturnsThePdf() throws Exception {
        byte[] pdf = "%PDF-1.4 slip".getBytes(StandardCharsets.UTF_8);

        given(orderReturnService.getReturnSlip(4L, 2L)).willReturn(pdf);

        mockMvc.perform(
            get("/api/orders/4/returns/2/slip")
                .header(HttpHeaders.AUTHORIZATION, bearer())
        )
        .andExpect(status().isOk())
        .andExpect(content().contentType(MediaType.APPLICATION_PDF))
        .andExpect(header().string(
            HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"return-2-slip.pdf\""
        ))
        .andExpect(content().bytes(pdf));
    }

    @Test
    @DisplayName("getReturnSlip: a return that is not found answers 404")
    void getReturnSlipAnswers404() throws Exception {
        given(orderReturnService.getReturnSlip(4L, 2L))
            .willThrow(new ReturnNotFoundException("Return not found"));

        mockMvc.perform(
            get("/api/orders/4/returns/2/slip")
                .header(HttpHeaders.AUTHORIZATION, bearer())
        )
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.message").value("Return not found"));
    }
}
