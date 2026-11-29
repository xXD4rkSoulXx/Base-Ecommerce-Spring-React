package com.d4rksoul.base.ecommerce.spring.react.service.admin;

import com.d4rksoul.base.ecommerce.spring.react.constant.Constants;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardCountResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardLowStockResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardReturnResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderReturn;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductColor;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductSize;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReturnStatus;
import com.d4rksoul.base.ecommerce.spring.react.mapper.admin.AdminDashboardMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderReturnRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.ProductSkuRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminDashboardOperationsServiceTest {

    private static final Pageable LIST_LIMIT = PageRequest.of(
        0, Constants.DASHBOARD_LIST_LIMIT
    );

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderReturnRepository orderReturnRepository;
    @Mock
    private ProductSkuRepository productSkuRepository;

    private AdminDashboardOperationsService service;

    @BeforeEach
    void setUp() {
        service = new AdminDashboardOperationsService(
            orderRepository, orderReturnRepository, productSkuRepository, new AdminDashboardMapper()
        );
    }

    @Test
    @DisplayName("getPendingOrders: counts the orders still waiting to be fulfilled")
    void getPendingOrdersCountsFulfillmentStatuses() {
        when(orderRepository.countByStatusIn(OrderStatus.FULFILLMENT_STATUSES)).thenReturn(7L);

        AdminDashboardCountResponse result = service.getPendingOrders();

        assertThat(result.count()).isEqualTo(7L);
    }

    @Test
    @DisplayName("getPendingReturns: counts the returns that are not finished yet")
    void getPendingReturnsCountsPendingStatuses() {
        when(orderReturnRepository.countByStatusIn(ReturnStatus.PENDING_STATUSES)).thenReturn(3L);

        AdminDashboardCountResponse result = service.getPendingReturns();

        assertThat(result.count()).isEqualTo(3L);
    }

    @Test
    @DisplayName("getLowStock: counts the active SKUs that are at or below the low stock threshold")
    void getLowStockCountsLowStockSkus() {
        when(productSkuRepository.count(ArgumentMatchers.<Specification<ProductSku>>any()))
            .thenReturn(4L);

        AdminDashboardCountResponse result = service.getLowStock();

        assertThat(result.count()).isEqualTo(4L);
    }

    @Test
    @DisplayName("getReturnsToHandle: maps the pending returns with the customer full name")
    void getReturnsToHandleMapsPendingReturns() {
        Instant createdAt = Instant.parse("2026-11-02T09:00:00Z");
        OrderReturn orderReturn = OrderReturn.builder()
            .id(5L)
            .order(
                Order.builder()
                    .id(11L)
                    .user(
                        User.builder()
                            .firstName("Ana")
                            .lastName("Silva")
                            .build()
                    )
                    .build()
            )
            .status(ReturnStatus.REQUESTED)
            .createdAt(createdAt)
            .build();

        when(orderReturnRepository.findAll(
            ArgumentMatchers.<Specification<OrderReturn>>any(), eq(LIST_LIMIT)
        )).thenReturn(new PageImpl<>(List.of(orderReturn), LIST_LIMIT, 1));

        List<AdminDashboardReturnResponse> result = service.getReturnsToHandle();

        assertThat(result).containsExactly(
            AdminDashboardReturnResponse.builder()
                .id(5L)
                .orderId(11L)
                .customerName("Ana Silva")
                .status(ReturnStatus.REQUESTED)
                .createdAt(createdAt)
                .build()
        );
    }

    @Test
    @DisplayName("getReturnsToHandle: with no pending returns it returns an empty list")
    void getReturnsToHandleWithoutReturnsReturnsEmptyList() {
        when(orderReturnRepository.findAll(
            ArgumentMatchers.<Specification<OrderReturn>>any(), eq(LIST_LIMIT)
        )).thenReturn(new PageImpl<>(List.of(), LIST_LIMIT, 0));

        assertThat(service.getReturnsToHandle()).isEmpty();
    }

    @Test
    @DisplayName("getLowestStock: maps the SKUs with the lowest stock together with their product")
    void getLowestStockMapsSkus() {
        ProductSku sku = ProductSku.builder()
            .id(21L)
            .product(
                Product.builder()
                    .id(3L)
                    .name("Shell Jacket")
                    .ref("VC-001")
                    .build()
            )
            .size(ProductSize.M)
            .color(ProductColor.BLACK)
            .stock(2)
            .build();

        when(productSkuRepository.findAll(
            ArgumentMatchers.<Specification<ProductSku>>any(), eq(LIST_LIMIT)
        )).thenReturn(new PageImpl<>(List.of(sku), LIST_LIMIT, 1));

        List<AdminDashboardLowStockResponse> result = service.getLowestStock();

        assertThat(result).containsExactly(
            AdminDashboardLowStockResponse.builder()
                .skuId(21L)
                .productId(3L)
                .productName("Shell Jacket")
                .ref("VC-001")
                .size(ProductSize.M)
                .color(ProductColor.BLACK)
                .stock(2)
                .build()
        );
    }
}
