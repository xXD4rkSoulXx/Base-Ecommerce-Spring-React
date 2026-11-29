package com.d4rksoul.base.ecommerce.spring.react.service.admin;

import com.d4rksoul.base.ecommerce.spring.react.constant.Constants;
import com.d4rksoul.base.ecommerce.spring.react.dto.projection.CategoryUnitsProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.projection.DailyTotalProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.projection.StatusCountProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.projection.TopDiscountCodeProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.projection.TopProductProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminDashboardPeriodRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardCategoryUnitsResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardDiscountCodeResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardRecentOrderResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardSalesPointResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardStatusCountResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardSummaryResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardTopProductResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductCategory;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReturnStatus;
import com.d4rksoul.base.ecommerce.spring.react.mapper.admin.AdminDashboardMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderItemRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderReturnRepository;
import com.d4rksoul.base.ecommerce.spring.react.service.ProductSkuImageService;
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

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminDashboardSalesServiceTest {

    private static final Pageable LIST_LIMIT = PageRequest.of(
        0, Constants.DASHBOARD_LIST_LIMIT
    );

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderReturnRepository orderReturnRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private ProductSkuImageService productSkuImageService;

    private AdminDashboardSalesService service;

    @BeforeEach
    void setUp() {
        service = new AdminDashboardSalesService(
            orderRepository,
            orderReturnRepository,
            orderItemRepository,
            productSkuImageService,
            new AdminDashboardMapper()
        );
    }

    @Test
    @DisplayName("getSummary: computes net revenue, refunds and average order value against the previous period")
    void getSummaryCompaaresWithPreviousPeriod() {
        AdminDashboardSupport.Period range = period(30);

        stubTotals(range.from(), range.to(), "300.00", "50.00", 3L);
        stubTotals(range.previousFrom(), range.from(), "100.00", "10.00", 2L);

        AdminDashboardSummaryResponse summary = service.getSummary(new AdminDashboardPeriodRequest(30));

        assertThat(summary.netRevenue()).isEqualByComparingTo("250.00");
        assertThat(summary.refunded()).isEqualByComparingTo("50.00");
        assertThat(summary.orders()).isEqualTo(3L);
        assertThat(summary.averageOrderValue()).isEqualByComparingTo("100.00");
        assertThat(summary.previousNetRevenue()).isEqualByComparingTo("90.00");
        assertThat(summary.previousRefunded()).isEqualByComparingTo("10.00");
        assertThat(summary.previousOrders()).isEqualTo(2L);
        assertThat(summary.previousAverageOrderValue()).isEqualByComparingTo("50.00");
    }

    @Test
    @DisplayName("getSummary: a period without orders has an average order value of zero")
    void getSummaryWithoutOrdersHasZeroAverage() {
        AdminDashboardSupport.Period range = period(7);

        stubTotals(range.from(), range.to(), "0", "0", 0L);
        stubTotals(range.previousFrom(), range.from(), "0", "0", 0L);

        AdminDashboardSummaryResponse summary = service.getSummary(new AdminDashboardPeriodRequest(7));

        assertThat(summary.averageOrderValue()).isEqualByComparingTo("0");
        assertThat(summary.previousAverageOrderValue()).isEqualByComparingTo("0");
        assertThat(summary.netRevenue()).isEqualByComparingTo("0");
    }

    @Test
    @DisplayName("getSales: returns one point per day and fills the days without sales or refunds with zeros")
    void getSalesFillsEveryDayOfThePeriod() {
        AdminDashboardSupport.Period range = period(3);

        LocalDate today = range.end().minusDays(1);
        LocalDate yesterday = today.minusDays(1);

        when(orderRepository.sumTotalAmountByDay(OrderStatus.HISTORY_STATUSES, range.from(), range.to()))
            .thenReturn(List.of(day(yesterday, "100.00", 2L)));
        when(orderReturnRepository.sumRefundAmountByDay(ReturnStatus.REFUNDED, range.from(), range.to()))
            .thenReturn(List.of(day(today, "30.00", 1L)));

        List<AdminDashboardSalesPointResponse> points = service.getSales(
            new AdminDashboardPeriodRequest(3)
        );

        assertThat(points).extracting(AdminDashboardSalesPointResponse::date)
            .containsExactly(today.minusDays(2), yesterday, today);

        Map<LocalDate, AdminDashboardSalesPointResponse> byDate = points.stream()
            .collect(Collectors.toMap(AdminDashboardSalesPointResponse::date, Function.identity()));

        assertThat(byDate.get(today.minusDays(2)).sales()).isEqualByComparingTo("0");
        assertThat(byDate.get(today.minusDays(2)).refunds()).isEqualByComparingTo("0");
        assertThat(byDate.get(today.minusDays(2)).orders()).isZero();
        assertThat(byDate.get(yesterday).sales()).isEqualByComparingTo("100.00");
        assertThat(byDate.get(yesterday).orders()).isEqualTo(2L);
        assertThat(byDate.get(yesterday).refunds()).isEqualByComparingTo("0");
        assertThat(byDate.get(today).sales()).isEqualByComparingTo("0");
        assertThat(byDate.get(today).refunds()).isEqualByComparingTo("30.00");
        assertThat(byDate.get(today).orders()).isZero();
    }

    @Test
    @DisplayName("getSales: with no data at all it still returns a zeroed point for every day")
    void getSalesWithoutDataReturnsZeroedPoints() {
        AdminDashboardSupport.Period range = period(5);

        when(orderRepository.sumTotalAmountByDay(OrderStatus.HISTORY_STATUSES, range.from(), range.to()))
            .thenReturn(List.of());
        when(orderReturnRepository.sumRefundAmountByDay(ReturnStatus.REFUNDED, range.from(), range.to()))
            .thenReturn(List.of());

        List<AdminDashboardSalesPointResponse> points = service.getSales(
            new AdminDashboardPeriodRequest(5)
        );

        assertThat(points)
            .hasSize(5)
            .allSatisfy(point -> {
                assertThat(point.sales()).isEqualByComparingTo("0");
                assertThat(point.refunds()).isEqualByComparingTo("0");
                assertThat(point.orders()).isZero();
            });
    }

    @Test
    @DisplayName("getSalesByCategory: maps the units sold per category")
    void getSalesByCategoryMapsUnits() {
        AdminDashboardSupport.Period range = period(30);

        when(orderItemRepository.sumUnitsByCategory(OrderStatus.HISTORY_STATUSES, range.from(), range.to()))
            .thenReturn(List.of(
                new CategoryUnitsProjection(ProductCategory.OUTERWEAR, 4L),
                new CategoryUnitsProjection(ProductCategory.TOPS, 2L)
            ));

        List<AdminDashboardCategoryUnitsResponse> result =
            service.getSalesByCategory(new AdminDashboardPeriodRequest(null));

        assertThat(result)
            .extracting(
                AdminDashboardCategoryUnitsResponse::category,
                AdminDashboardCategoryUnitsResponse::unitsSold
            )
            .containsExactly(
                org.assertj.core.groups.Tuple.tuple(ProductCategory.OUTERWEAR, 4L),
                org.assertj.core.groups.Tuple.tuple(ProductCategory.TOPS, 2L)
            );
    }

    @Test
    @DisplayName("getOrdersByStatus: lists every history status in order, with zero for the ones without orders")
    void getOrdersByStatusIncludesMissingStatusesAsZero() {
        AdminDashboardSupport.Period range = period(30);

        when(orderRepository.countByStatusInPeriod(OrderStatus.HISTORY_STATUSES, range.from(), range.to()))
            .thenReturn(List.of(
                new StatusCountProjection(OrderStatus.PAID, 3L),
                new StatusCountProjection(OrderStatus.DELIVERED, 1L)
            ));

        List<AdminDashboardStatusCountResponse> result =
            service.getOrdersByStatus(new AdminDashboardPeriodRequest(30));

        assertThat(result).extracting(AdminDashboardStatusCountResponse::status)
            .containsExactlyElementsOf(OrderStatus.HISTORY_STATUSES);

        Map<OrderStatus, Long> counts = result.stream()
            .collect(Collectors.toMap(
                AdminDashboardStatusCountResponse::status, AdminDashboardStatusCountResponse::count
            ));

        assertThat(counts)
            .containsEntry(OrderStatus.PAID, 3L)
            .containsEntry(OrderStatus.DELIVERED, 1L);
        assertThat(counts.entrySet().stream()
            .filter(entry ->
                entry.getKey() != OrderStatus.PAID && entry.getKey() != OrderStatus.DELIVERED
            )
            .map(Map.Entry::getValue)
        ).allMatch(count -> count == 0L);
    }

    @Test
    @DisplayName("getTopProducts: adds the cover to each product and asks for the dashboard list limit")
    void getTopProductsAddsCovers() {
        AdminDashboardSupport.Period range = period(30);

        when(orderItemRepository.findTopProducts(
            OrderStatus.HISTORY_STATUSES, range.from(), range.to(), LIST_LIMIT
        ))
        .thenReturn(List.of(
            new TopProductProjection(1L, "VC-001", "Shell Jacket", 9L),
            new TopProductProjection(2L, "VC-002", "Cargo Pants", 5L)
        ));
        when(productSkuImageService.findCoversByProductId(List.of(1L, 2L)))
            .thenReturn(Map.of(1L, "cover-1"));

        List<AdminDashboardTopProductResponse> result =
            service.getTopProducts(new AdminDashboardPeriodRequest(30));

        assertThat(result).extracting(
            AdminDashboardTopProductResponse::productId,
            AdminDashboardTopProductResponse::name,
            AdminDashboardTopProductResponse::cover,
            AdminDashboardTopProductResponse::unitsSold
        ).containsExactly(
            org.assertj.core.groups.Tuple.tuple(1L, "Shell Jacket", "cover-1", 9L),
            org.assertj.core.groups.Tuple.tuple(2L, "Cargo Pants", null, 5L)
        );
    }

    @Test
    @DisplayName("getTopProducts: with no sales it returns an empty list")
    void getTopProductsWithoutSalesReturnsEmptyList() {
        AdminDashboardSupport.Period range = period(30);

        when(orderItemRepository.findTopProducts(
            OrderStatus.HISTORY_STATUSES, range.from(), range.to(), LIST_LIMIT
        )).thenReturn(List.of());
        when(productSkuImageService.findCoversByProductId(List.of())).thenReturn(Map.of());

        assertThat(service.getTopProducts(new AdminDashboardPeriodRequest(30))).isEmpty();
    }

    @Test
    @DisplayName("getTopDiscountCodes: maps the most used codes of the period")
    void getTopDiscountCodesMapsCodes() {
        AdminDashboardSupport.Period range = period(14);

        when(orderRepository.findTopDiscountCodes(
            OrderStatus.HISTORY_STATUSES, range.from(), range.to(), LIST_LIMIT
        )).thenReturn(List.of(new TopDiscountCodeProjection("SAVE10", 6L)));

        List<AdminDashboardDiscountCodeResponse> result =
            service.getTopDiscountCodes(new AdminDashboardPeriodRequest(14));

        assertThat(result).extracting(
            AdminDashboardDiscountCodeResponse::code,
            AdminDashboardDiscountCodeResponse::orders
        ).containsExactly(org.assertj.core.groups.Tuple.tuple("SAVE10", 6L));
    }

    @Test
    @DisplayName("getRecentOrders: maps the latest orders with the customer full name")
    void getRecentOrdersMapsLatestOrders() {
        Instant createdAt = Instant.parse("2026-11-01T10:15:30Z");

        Order order = Order.builder()
            .id(11L)
            .user(User.builder().firstName("Ana").lastName("Silva").build())
            .status(OrderStatus.PAID)
            .totalAmount(new BigDecimal("89.90"))
            .createdAt(createdAt)
            .build();

        when(orderRepository.findAll(ArgumentMatchers.<Specification<Order>>any(), eq(LIST_LIMIT)))
            .thenReturn(new PageImpl<>(List.of(order), LIST_LIMIT, 1));

        List<AdminDashboardRecentOrderResponse> result = service.getRecentOrders();

        assertThat(result).containsExactly(
            AdminDashboardRecentOrderResponse.builder()
                .id(11L)
                .customerName("Ana Silva")
                .status(OrderStatus.PAID)
                .totalAmount(new BigDecimal("89.90"))
                .createdAt(createdAt)
                .build()
        );

        verify(orderRepository).findAll(ArgumentMatchers.<Specification<Order>>any(), eq(LIST_LIMIT));
    }

    private AdminDashboardSupport.Period period(int days) {
        return AdminDashboardSupport.periodOf(new AdminDashboardPeriodRequest(days));
    }

    private void stubTotals(
        Instant from, Instant to, String revenue, String refunds, long orders
    ) {
        when(orderRepository.sumTotalAmountInPeriod(OrderStatus.HISTORY_STATUSES, from, to))
            .thenReturn(new BigDecimal(revenue));
        when(orderReturnRepository.sumRefundAmountInPeriod(ReturnStatus.REFUNDED, from, to))
            .thenReturn(new BigDecimal(refunds));
        when(orderRepository.countInPeriod(OrderStatus.HISTORY_STATUSES, from, to))
            .thenReturn(orders);
    }

    private DailyTotalProjection day(LocalDate date, String total, long count) {
        return new DailyTotalProjection(
            date.getYear(), date.getMonthValue(), date.getDayOfMonth(), new BigDecimal(total), count
        );
    }
}
