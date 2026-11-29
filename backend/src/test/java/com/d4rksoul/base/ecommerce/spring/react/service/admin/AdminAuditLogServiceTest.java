package com.d4rksoul.base.ecommerce.spring.react.service.admin;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminAuditLogSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.PageResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminAuditLogResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.AuditLog;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.enums.AuditAction;
import com.d4rksoul.base.ecommerce.spring.react.enums.AuditEntityType;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductColor;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductSize;
import com.d4rksoul.base.ecommerce.spring.react.mapper.PageMapper;
import com.d4rksoul.base.ecommerce.spring.react.mapper.admin.AdminAuditLogMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.AuditLogRepository;
import com.d4rksoul.base.ecommerce.spring.react.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAuditLogServiceTest {

    private static final String ADMIN_EMAIL = "admin@velociti.com";

    @Mock
    private AuditLogRepository auditLogRepository;
    @Mock
    private UserService userService;
    @Mock
    private AdminAuditLogMapper adminAuditLogMapper;

    private AdminAuditLogService service;

    @BeforeEach
    void setUp() {
        service = new AdminAuditLogService(
            auditLogRepository, userService, adminAuditLogMapper, new PageMapper()
        );
    }

    @Test
    @DisplayName("register: saves an audit entry with the current admin and no details")
    void registerSavesEntryWithoutDetails() {
        AuditLog entry = AuditLog.builder().id(1L).build();

        when(userService.getCurrentUser()).thenReturn(
            User.builder()
                .email(ADMIN_EMAIL)
                .build()
        );
        when(adminAuditLogMapper.toEntity(
            ADMIN_EMAIL,
            AuditAction.HIDDEN,
            AuditEntityType.REVIEW,
            5L,
            "#5",
            null
        )).thenReturn(entry);

        service.register(AuditAction.HIDDEN, AuditEntityType.REVIEW, 5L, "#5");

        verify(auditLogRepository).save(entry);
    }

    @ParameterizedTest
    @CsvSource({"10, 10", "500, 500", "501, 500", "800, 500"})
    @DisplayName("register: details longer than 500 characters are cut to 500")
    void registerTruncatesLongDetails(int length, int expectedLength) {
        AuditLog entry = AuditLog.builder().id(1L).build();

        when(userService.getCurrentUser()).thenReturn(User.builder().email(ADMIN_EMAIL).build());
        when(adminAuditLogMapper.toEntity(
            ADMIN_EMAIL,
            AuditAction.UPDATED,
            AuditEntityType.PRODUCT,
            3L,
            "VC-001",
            "a".repeat(expectedLength)
        )).thenReturn(entry);

        service.register(
            AuditAction.UPDATED,
            AuditEntityType.PRODUCT,
            3L,
            "VC-001",
            "a".repeat(length)
        );

        verify(auditLogRepository).save(entry);
    }

    @Test
    @DisplayName("registerVariant: labels the entry with the product ref, the size and the color")
    void registerVariantBuildsTheLabelFromTheSku() {
        AuditLog entry = AuditLog.builder()
            .id(1L)
            .build();

        ProductSku sku = ProductSku.builder()
            .id(21L)
            .product(
                Product.builder()
                    .ref("VC-001")
                    .build()
            )
            .size(ProductSize.M)
            .color(ProductColor.BLACK)
            .build();

        when(userService.getCurrentUser()).thenReturn(
            User.builder()
                .email(ADMIN_EMAIL)
                .build()
        );
        when(adminAuditLogMapper.toEntity(
            ADMIN_EMAIL,
            AuditAction.STOCK_SET,
            AuditEntityType.VARIANT,
            21L,
            "VC-001 · M BLACK",
            "5 -> 8"
        )).thenReturn(entry);

        service.registerVariant(AuditAction.STOCK_SET, sku, "5 -> 8");

        verify(auditLogRepository).save(entry);
    }

    @Test
    @DisplayName("getAuditLogs: uses the default page size of 20 and maps the entries")
    void getAuditLogsMapsEntries() {
        Pageable pageable = PageRequest.of(0, 20);

        AuditLog entry = AuditLog.builder()
            .id(1L)
            .build();

        AdminAuditLogResponse response = AdminAuditLogResponse.builder()
            .id(1L)
            .build();

        when(auditLogRepository.findAll(ArgumentMatchers.<Specification<AuditLog>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(entry), pageable, 1));
        when(adminAuditLogMapper.toDto(entry)).thenReturn(response);

        PageResponse<AdminAuditLogResponse> result = service.getAuditLogs(
            new AdminAuditLogSearchRequest(
                "login",
                AuditEntityType.REVIEW,
                AuditAction.HIDDEN,
                0,
                0
            )
        );

        assertThat(result.content()).containsExactly(response);
        assertThat(result.size()).isEqualTo(20);
        assertThat(result.totalElements()).isEqualTo(1);
    }
}
