package com.d4rksoul.base.ecommerce.spring.react.enums;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OrderStatusTest {

    @Test
    @DisplayName("FULFILLMENT_STATUSES: paid orders come before the ones in processing")
    void fulfillmentStatusesKeepTheirOrder() {
        assertThat(OrderStatus.FULFILLMENT_STATUSES)
            .containsExactly(OrderStatus.PAID, OrderStatus.PROCESSING);
    }

    @Test
    @DisplayName("DISCOUNT_UNUSED_STATUSES: orders that were never completed, canceled or refunded free the code")
    void unusedDiscountStatusesFreeTheCode() {
        assertThat(OrderStatus.DISCOUNT_UNUSED_STATUSES).containsExactlyInAnyOrder(
            OrderStatus.PENDING,
            OrderStatus.FAILED,
            OrderStatus.CANCELED,
            OrderStatus.REFUNDED,
            OrderStatus.CANCELED_REFUNDED
        );
    }

    @Test
    @DisplayName("DISCOUNT_UNUSED_STATUSES: paid, shipped, delivered and returning orders keep the code used")
    void activeOrdersKeepTheCodeUsed() {
        assertThat(OrderStatus.DISCOUNT_UNUSED_STATUSES).doesNotContain(
            OrderStatus.PAID,
            OrderStatus.PROCESSING,
            OrderStatus.SHIPPED,
            OrderStatus.DELIVERED,
            OrderStatus.RETURN_REQUESTED
        );
    }

    @Test
    @DisplayName("VISIBLE_STATUSES: the customer never sees unpaid, failed or canceled-before-payment orders")
    void visibleStatusesHideUnpaidOrders() {
        assertThat(OrderStatus.VISIBLE_STATUSES).doesNotContain(
            OrderStatus.PENDING, OrderStatus.FAILED, OrderStatus.CANCELED
        );
    }

    @Test
    @DisplayName("HISTORY_STATUSES: only paid orders count and a canceled-and-refunded order does not")
    void historyStatusesOnlyCountPaidOrders() {
        assertThat(OrderStatus.HISTORY_STATUSES)
            .doesNotContain(
                OrderStatus.PENDING,
                OrderStatus.FAILED,
                OrderStatus.CANCELED,
                OrderStatus.CANCELED_REFUNDED
            )
            .contains(OrderStatus.PAID, OrderStatus.DELIVERED, OrderStatus.REFUNDED);
    }

    @Test
    @DisplayName("every status in the history is also visible to the customer")
    void historyIsAlwaysVisible() {
        assertThat(OrderStatus.VISIBLE_STATUSES).containsAll(OrderStatus.HISTORY_STATUSES);
    }
}
