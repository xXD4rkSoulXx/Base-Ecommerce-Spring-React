package com.d4rksoul.base.ecommerce.spring.react.persistence;

import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderShipment;
import com.d4rksoul.base.ecommerce.spring.react.entity.ShipmentTrackingEvent;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.enums.ShipmentStatus;
import com.d4rksoul.base.ecommerce.spring.react.repository.ShipmentTrackingEventRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static com.d4rksoul.base.ecommerce.spring.react.persistence.TestData.shipment;
import static org.assertj.core.api.Assertions.assertThat;

class ShipmentTrackingEventRepositoryIT extends AbstractIntegrationTest {

    private static final Instant NOW = Instant.parse("2026-11-20T12:00:00Z");
    private static final Instant LIMIT = NOW.minus(1, ChronoUnit.HOURS);
    private static final Instant BEFORE_LIMIT = NOW.minus(2, ChronoUnit.HOURS);
    private static final Instant AFTER_LIMIT = NOW.minus(30, ChronoUnit.MINUTES);

    @Autowired
    private ShipmentTrackingEventRepository shipmentTrackingEventRepository;

    private OrderShipment addShipment(ShipmentStatus status, boolean manuallyManaged) {
        Order order = addOrder(addUser(), OrderStatus.SHIPPED);
        order.setManuallyManaged(manuallyManaged);

        return persist(shipment(order, status));
    }

    private ShipmentTrackingEvent addEvent(
        OrderShipment shipment, ShipmentStatus status, Instant occurredAt
    ) {
        return persist(
            ShipmentTrackingEvent.builder()
                .shipment(shipment)
                .status(status)
                .occurredAt(occurredAt)
                .build()
        );
    }

    private List<Long> currentIds() {
        return shipmentTrackingEventRepository
            .findCurrentByStatusAndOccurredAtBefore(ShipmentStatus.IN_TRANSIT, LIMIT)
            .stream()
            .map(ShipmentTrackingEvent::getId)
            .toList();
    }

    @Test
    @DisplayName("current events: the event has the status, the shipment is still in it and it is before the limit")
    void findsTheCurrentEventBeforeTheLimit() {
        OrderShipment shipment = addShipment(ShipmentStatus.IN_TRANSIT, false);
        ShipmentTrackingEvent event = addEvent(shipment, ShipmentStatus.IN_TRANSIT, BEFORE_LIMIT);

        assertThat(currentIds()).containsExactly(event.getId());
    }

    @Test
    @DisplayName("current events: an event at or after the limit is left out")
    void leavesOutEventsAtOrAfterTheLimit() {
        OrderShipment recent = addShipment(ShipmentStatus.IN_TRANSIT, false);
        addEvent(recent, ShipmentStatus.IN_TRANSIT, AFTER_LIMIT);
        OrderShipment exact = addShipment(ShipmentStatus.IN_TRANSIT, false);
        addEvent(exact, ShipmentStatus.IN_TRANSIT, LIMIT);

        assertThat(currentIds()).isEmpty();
    }

    @Test
    @DisplayName("current events: an old event of a shipment that already moved on is left out")
    void leavesOutEventsOfShipmentsThatMovedOn() {
        OrderShipment shipment = addShipment(ShipmentStatus.OUT_FOR_DELIVERY, false);
        addEvent(shipment, ShipmentStatus.IN_TRANSIT, BEFORE_LIMIT);

        assertThat(currentIds()).isEmpty();
    }

    @Test
    @DisplayName("current events: an event with another status is left out")
    void leavesOutEventsWithAnotherStatus() {
        OrderShipment shipment = addShipment(ShipmentStatus.IN_TRANSIT, false);
        addEvent(shipment, ShipmentStatus.PRE_TRANSIT, BEFORE_LIMIT);

        assertThat(currentIds()).isEmpty();
    }

    @Test
    @DisplayName("current events: shipments of manually managed orders are left out")
    void leavesOutManuallyManagedOrders() {
        OrderShipment shipment = addShipment(ShipmentStatus.IN_TRANSIT, true);
        addEvent(shipment, ShipmentStatus.IN_TRANSIT, BEFORE_LIMIT);

        assertThat(currentIds()).isEmpty();
    }
}
