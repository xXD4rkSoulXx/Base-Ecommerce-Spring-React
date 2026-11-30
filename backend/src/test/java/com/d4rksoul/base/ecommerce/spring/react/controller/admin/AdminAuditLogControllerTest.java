package com.d4rksoul.base.ecommerce.spring.react.controller.admin;

import com.d4rksoul.base.ecommerce.spring.react.controller.ControllerSecurityTestBase;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminAuditLogSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.PageResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminAuditLogResponse;
import com.d4rksoul.base.ecommerce.spring.react.enums.AuditAction;
import com.d4rksoul.base.ecommerce.spring.react.enums.AuditEntityType;
import com.d4rksoul.base.ecommerce.spring.react.service.admin.AdminAuditLogService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;

import java.time.Instant;
import java.util.List;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminAuditLogControllerTest extends ControllerSecurityTestBase {

    private static final String AUDIT_LOGS_URL = "/api/admin/audit-logs";

    @Autowired
    private AdminAuditLogService adminAuditLogService;

    private static PageResponse<AdminAuditLogResponse> pageOf(AdminAuditLogResponse entry) {
        return PageResponse.<AdminAuditLogResponse>builder()
            .content(List.of(entry))
            .page(0)
            .size(20)
            .totalElements(1)
            .totalPages(1)
            .first(true)
            .last(true)
            .build();
    }

    @Test
    @DisplayName("getAuditLogs: binds the filters from the query string and returns the page")
    void getAuditLogsBindsTheFilters() throws Exception {
        AdminAuditLogResponse entry = AdminAuditLogResponse.builder()
            .id(1L)
            .actorEmail("admin@example.com")
            .action(AuditAction.CREATED)
            .entityType(AuditEntityType.PRODUCT)
            .entityId(7L)
            .entityLabel("Shell Jacket")
            .createdAt(Instant.parse("2026-01-15T10:00:00Z"))
            .build();

        given(adminAuditLogService.getAuditLogs(
            new AdminAuditLogSearchRequest("jacket", AuditEntityType.PRODUCT, AuditAction.CREATED, 2, 50)
        )).willReturn(pageOf(entry));

        mockMvc.perform(
                get(AUDIT_LOGS_URL)
                    .header(HttpHeaders.AUTHORIZATION, bearer("AUDIT_READ"))
                    .param("q", "jacket")
                    .param("entityType", "PRODUCT")
                    .param("action", "CREATED")
                    .param("page", "2")
                    .param("size", "50")
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content[0].actorEmail").value("admin@example.com"))
            .andExpect(jsonPath("$.content[0].entityLabel").value("Shell Jacket"))
            .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @DisplayName("getAuditLogs: without parameters it asks for the first page with 20 entries")
    void getAuditLogsUsesTheDefaults() throws Exception {
        given(adminAuditLogService.getAuditLogs(new AdminAuditLogSearchRequest(null, null, null, 0, 20)))
            .willReturn(pageOf(AdminAuditLogResponse.builder().id(1L).build()));

        mockMvc.perform(
                get(AUDIT_LOGS_URL).header(HttpHeaders.AUTHORIZATION, bearer("AUDIT_READ"))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content[0].id").value(1));
    }

    @Test
    @DisplayName("getAuditLogs: a size above the maximum is limited to 100 and a negative page to 0")
    void getAuditLogsLimitsTheSizeAndThePage() throws Exception {
        given(adminAuditLogService.getAuditLogs(new AdminAuditLogSearchRequest(null, null, null, 0, 100)))
            .willReturn(pageOf(AdminAuditLogResponse.builder().id(1L).build()));

        mockMvc.perform(
                get(AUDIT_LOGS_URL)
                    .header(HttpHeaders.AUTHORIZATION, bearer("AUDIT_READ"))
                    .param("page", "-3")
                    .param("size", "500")
            )
            .andExpect(status().isOk());

        verify(adminAuditLogService).getAuditLogs(
            new AdminAuditLogSearchRequest(null, null, null, 0, 100)
        );
    }

    @Test
    @DisplayName("getAuditLogs: an entity type that does not exist answers 400")
    void getAuditLogsRejectsUnknownEntityType() throws Exception {
        mockMvc.perform(
                get(AUDIT_LOGS_URL)
                    .header(HttpHeaders.AUTHORIZATION, bearer("AUDIT_READ"))
                    .param("entityType", "SPACESHIP")
            )
            .andExpect(status().isBadRequest());
    }
}
