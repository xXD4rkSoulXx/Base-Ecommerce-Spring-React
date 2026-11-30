package com.d4rksoul.base.ecommerce.spring.react.mapper.admin;

import com.d4rksoul.base.ecommerce.spring.react.dto.projection.DailyTotalProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardSalesPointResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardSummaryResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.result.PeriodTotalsResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class AdminDashboardMapperTest {

    private static final LocalDate DAY = LocalDate.of(2026, 11, 20);

    private final AdminDashboardMapper mapper = new AdminDashboardMapper();

    @Test
    @DisplayName("toSummaryDto: net revenue is the gross revenue minus the refunds, for each period")
    void toSummaryDtoComputesTheNetRevenue() {
        AdminDashboardSummaryResponse response = mapper.toSummaryDto(
            totals("500.00", "50.00", 5),
            totals("300.00", "20.00", 3)
        );

        assertThat(response.netRevenue()).isEqualByComparingTo("450.00");
        assertThat(response.previousNetRevenue()).isEqualByComparingTo("280.00");
        assertThat(response.refunded()).isEqualByComparingTo("50.00");
        assertThat(response.previousRefunded()).isEqualByComparingTo("20.00");
        assertThat(response.orders()).isEqualTo(5);
        assertThat(response.previousOrders()).isEqualTo(3);
    }

    @Test
    @DisplayName("toSummaryDto: the average order value is the gross revenue per order, rounded half up to 2 decimals")
    void toSummaryDtoRoundsTheAverageOrderValue() {
        AdminDashboardSummaryResponse response = mapper.toSummaryDto(
            totals("100.00", "0.00", 3),
            totals("10.05", "0.00", 2)
        );

        assertThat(response.averageOrderValue()).isEqualByComparingTo("33.33");
        assertThat(response.previousAverageOrderValue()).isEqualByComparingTo("5.03");
    }

    @Test
    @DisplayName("toSummaryDto: a period without orders has a zero average order value")
    void toSummaryDtoWithoutOrders() {
        AdminDashboardSummaryResponse response = mapper.toSummaryDto(
            totals("0.00", "0.00", 0),
            totals("0.00", "0.00", 0)
        );

        assertThat(response.averageOrderValue()).isEqualByComparingTo("0");
        assertThat(response.previousAverageOrderValue()).isEqualByComparingTo("0");
    }

    @Test
    @DisplayName("toSalesPointDto: copies the sales, the refunds and the number of orders of the day")
    void toSalesPointDtoCopiesTheDay() {
        AdminDashboardSalesPointResponse response = mapper.toSalesPointDto(
            DAY, daily("120.50", 3L), daily("10.00", 1L)
        );

        assertThat(response.date()).isEqualTo(DAY);
        assertThat(response.sales()).isEqualByComparingTo("120.50");
        assertThat(response.refunds()).isEqualByComparingTo("10.00");
        assertThat(response.orders()).isEqualTo(3);
    }

    @Test
    @DisplayName("toSalesPointDto: a day without sales or refunds is filled with zeros")
    void toSalesPointDtoFillsMissingDaysWithZeros() {
        AdminDashboardSalesPointResponse response = mapper.toSalesPointDto(DAY, null, null);

        assertThat(response.sales()).isEqualByComparingTo("0");
        assertThat(response.refunds()).isEqualByComparingTo("0");
        assertThat(response.orders()).isZero();
    }

    @Test
    @DisplayName("toSalesPointDto: a day with refunds but no sales keeps the refunds and has no orders")
    void toSalesPointDtoWithOnlyRefunds() {
        AdminDashboardSalesPointResponse response = mapper.toSalesPointDto(
            DAY, null, daily("15.00", 1L)
        );

        assertThat(response.sales()).isEqualByComparingTo("0");
        assertThat(response.refunds()).isEqualByComparingTo("15.00");
        assertThat(response.orders()).isZero();
    }

    private static PeriodTotalsResult totals(
        String grossRevenue, String refunded, long orders
    ) {
        return PeriodTotalsResult.builder()
            .grossRevenue(new BigDecimal(grossRevenue))
            .refunded(new BigDecimal(refunded))
            .orders(orders)
            .build();
    }

    private static DailyTotalProjection daily(String total, Long count) {
        return new DailyTotalProjection(2026, 11, 20, new BigDecimal(total), count);
    }
}
