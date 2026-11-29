package com.d4rksoul.base.ecommerce.spring.react.service.admin;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminDashboardPeriodRequest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.LocalDate;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class AdminDashboardSupportTest {

    @ParameterizedTest
    @ValueSource(ints = {1, 7, 30, 365})
    @DisplayName("periodOf: the period covers the requested days ending today, tomorrow excluded")
    void periodOfCoversTheRequestedDays(int days) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        AdminDashboardSupport.Period period = AdminDashboardSupport.periodOf(
            new AdminDashboardPeriodRequest(days)
        );

        assertThat(period.start()).isEqualTo(today.minusDays(days - 1L));
        assertThat(period.end()).isEqualTo(today.plusDays(1));
        assertThat(period.start().datesUntil(period.end()).count()).isEqualTo(days);
    }

    @Test
    @DisplayName("periodOf: the instants are UTC midnights that match the start and end dates")
    void periodOfInstantsAreUtcMidnights() {
        AdminDashboardSupport.Period period = AdminDashboardSupport.periodOf(
            new AdminDashboardPeriodRequest(7)
        );

        assertThat(period.from()).isEqualTo(period.start().atStartOfDay(ZoneOffset.UTC).toInstant());
        assertThat(period.to()).isEqualTo(period.end().atStartOfDay(ZoneOffset.UTC).toInstant());
    }

    @Test
    @DisplayName("periodOf: the previous period starts the same number of days before the current one")
    void periodOfPreviousPeriodHasTheSameLength() {
        AdminDashboardSupport.Period period = AdminDashboardSupport.periodOf(
            new AdminDashboardPeriodRequest(7)
        );

        assertThat(period.previousFrom())
            .isEqualTo(period.start().minusDays(7).atStartOfDay(ZoneOffset.UTC).toInstant());
    }

    @Test
    @DisplayName("periodOf: without days it uses the default of 30")
    void periodOfUsesTheDefaultDays() {
        AdminDashboardSupport.Period period = AdminDashboardSupport.periodOf(
            new AdminDashboardPeriodRequest(null)
        );

        assertThat(period.start().datesUntil(period.end()).count()).isEqualTo(30);
    }
}
