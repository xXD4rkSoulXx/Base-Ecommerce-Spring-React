package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.response.OrderShipmentResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderShipment;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderShipmentItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.ShipmentTrackingEvent;
import com.d4rksoul.base.ecommerce.spring.react.enums.ShipmentStatus;
import com.d4rksoul.base.ecommerce.spring.react.integration.shippo.dto.ShippoTransactionResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

class OrderShipmentMapperTest {

    private final OrderShipmentMapper mapper = new OrderShipmentMapper(
        new OrderShipmentItemMapper(), new ShipmentTrackingEventMapper()
    );

    @Test
    @DisplayName("toEntity: a new shipment starts in pre-transit with the Shippo id and tracking number")
    void toEntityStartsInPreTransit() {
        Order order = new Order();
        ShippoTransactionResponse transaction = new ShippoTransactionResponse(
            "txn-1", "SUCCESS", "TRACK123"
        );

        OrderShipment shipment = mapper.toEntity(order, transaction);

        assertThat(shipment)
            .hasFieldOrPropertyWithValue("order", order)
            .hasFieldOrPropertyWithValue("shippoTransactionId", "txn-1")
            .hasFieldOrPropertyWithValue("trackingNumber", "TRACK123")
            .hasFieldOrPropertyWithValue("status", ShipmentStatus.PRE_TRANSIT);
    }

    @Test
    @DisplayName("toDto: copies the shipment data and maps its items and tracking events")
    void toDtoMapsTheItemsAndTheEvents() {
        OrderShipment shipment = OrderShipment.builder()
            .id(4L)
            .trackingNumber("TRACK123")
            .status(ShipmentStatus.IN_TRANSIT)
            .build();

        List<OrderShipmentItem> items = List.of(
            OrderShipmentItem.builder()
                .orderItem(
                    OrderItem.builder()
                        .id(1L)
                        .build()
                )
                .quantity(2)
                .build()
        );

        Instant occurredAt = Instant.parse("2026-11-02T09:00:00Z");

        List<ShipmentTrackingEvent> events = List.of(
            ShipmentTrackingEvent.builder()
                .status(ShipmentStatus.IN_TRANSIT)
                .description("Departed facility")
                .location("Lisbon")
                .occurredAt(occurredAt)
                .build()
        );

        OrderShipmentResponse response = mapper.toDto(shipment, items, events);

        assertThat(response.id()).isEqualTo(4L);
        assertThat(response.trackingNumber()).isEqualTo("TRACK123");
        assertThat(response.status()).isEqualTo(ShipmentStatus.IN_TRANSIT);
        assertThat(response.items())
            .extracting("orderItemId", "quantity")
            .containsExactly(tuple(1L, 2));
        assertThat(response.events())
            .extracting("status", "description", "location", "occurredAt")
            .containsExactly(tuple(
                ShipmentStatus.IN_TRANSIT, "Departed facility", "Lisbon", occurredAt
            ));
    }
}
