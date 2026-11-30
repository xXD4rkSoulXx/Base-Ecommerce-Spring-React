package com.d4rksoul.base.ecommerce.spring.react.enums;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ReturnStatusTest {

    @Test
    @DisplayName("INACTIVE_STATUSES: only a rejected return frees its units to be returned again")
    void onlyRejectedReturnsAreInactive() {
        assertThat(ReturnStatus.INACTIVE_STATUSES).containsExactly(ReturnStatus.REJECTED);
    }

    @Test
    @DisplayName("PENDING_STATUSES: the returns waiting for the admin, in the order they are handled")
    void pendingStatusesKeepTheirOrder() {
        assertThat(ReturnStatus.PENDING_STATUSES)
            .containsExactly(ReturnStatus.REQUESTED, ReturnStatus.APPROVED, ReturnStatus.RECEIVED);
    }

    @Test
    @DisplayName("a finished return is neither pending nor inactive")
    void refundedIsNeitherPendingNorInactive() {
        assertThat(ReturnStatus.PENDING_STATUSES)
            .doesNotContain(ReturnStatus.REFUNDED, ReturnStatus.REJECTED);
        assertThat(ReturnStatus.INACTIVE_STATUSES).doesNotContain(ReturnStatus.REFUNDED);
    }
}
