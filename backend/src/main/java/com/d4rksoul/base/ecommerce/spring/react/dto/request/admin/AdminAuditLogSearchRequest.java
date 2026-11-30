package com.d4rksoul.base.ecommerce.spring.react.dto.request.admin;

import com.d4rksoul.base.ecommerce.spring.react.enums.AuditAction;
import com.d4rksoul.base.ecommerce.spring.react.enums.AuditEntityType;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AdminAuditLogSearchRequest(
    String q,

    AuditEntityType entityType,

    AuditAction action,

    Integer page,

    Integer size
) {

    public AdminAuditLogSearchRequest {
        page = (page == null) ? 0 : Math.max(page, 0);
        size = (size == null || size == 0) ? 20 : Math.clamp(size, 1, 100);
    }
}
