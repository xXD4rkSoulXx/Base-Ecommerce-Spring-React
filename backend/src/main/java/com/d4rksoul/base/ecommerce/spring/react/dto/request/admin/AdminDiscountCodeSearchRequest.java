package com.d4rksoul.base.ecommerce.spring.react.dto.request.admin;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AdminDiscountCodeSearchRequest(
    String q,

    Boolean active,

    Integer page,

    Integer size
) {

    public AdminDiscountCodeSearchRequest {
        q = q == null || q.isBlank() ? null : q.trim();
        page = (page == null) ? 0 : Math.max(page, 0);
        size = (size == null) ? 10 : Math.clamp(size, 1, 50);
    }
}
