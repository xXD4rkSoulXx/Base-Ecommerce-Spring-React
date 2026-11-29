package com.d4rksoul.base.ecommerce.spring.react.service;

import com.d4rksoul.base.ecommerce.spring.react.config.ShippingOriginProperties;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderShipment;
import com.d4rksoul.base.ecommerce.spring.react.entity.ShipmentTrackingEvent;
import com.d4rksoul.base.ecommerce.spring.react.enums.ShipmentStatus;
import com.d4rksoul.base.ecommerce.spring.react.mapper.ShipmentTrackingEventMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderShipmentRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.ShipmentTrackingEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShipmentTrackingEventServiceTest {

    private static final long SHIPMENT_ID = 9L;

    @Mock
    private OrderShipmentRepository orderShipmentRepository;
    @Mock
    private ShipmentTrackingEventRepository shipmentTrackingEventRepository;
    @Mock
    private ShipmentTrackingEventMapper shipmentTrackingEventMapper;

    private ShipmentTrackingEventService service;

    private final OrderShipment shipment = OrderShipment.builder()
        .id(SHIPMENT_ID)
        .order(Order.builder().city("Porto").build())
        .build();

    @BeforeEach
    void setUp() {
        ShippingOriginProperties origin = new ShippingOriginProperties(
            "Velo Citi",
            "Rua 1",
            "Lisbon",
            "LX",
            "1000-001",
            "PT",
            "+351912345678"
        );

        service = new ShipmentTrackingEventService(
            orderShipmentRepository,
            shipmentTrackingEventRepository,
            shipmentTrackingEventMapper,
            origin
        );
    }

    @Test
    @DisplayName("transition: a parcel picked up by the carrier is located at the shipping origin city")
    void transitionToInTransitUsesOriginCity() {
        ShipmentTrackingEvent event = ShipmentTrackingEvent.builder().build();

        when(orderShipmentRepository.updateStatus(
            SHIPMENT_ID, ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        )).thenReturn(1);
        when(orderShipmentRepository.getReferenceById(SHIPMENT_ID)).thenReturn(shipment);
        when(shipmentTrackingEventMapper.toEntity(
            eq(shipment),
            eq(ShipmentStatus.IN_TRANSIT),
            eq("Parcel picked up by the carrier"),
            eq("Lisbon"),
            any(Instant.class)
        )).thenReturn(event);

        boolean transitioned = service.transition(
            SHIPMENT_ID, ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        );

        assertThat(transitioned).isTrue();

        verify(shipmentTrackingEventRepository).save(event);
    }

    @ParameterizedTest
    @CsvSource({
        "OUT_FOR_DELIVERY, Out for delivery",
        "FAILURE, Delivery attempt failed",
        "DELIVERED, Delivered"
    })
    @DisplayName("transition: the other statuses are located at the destination city with their own description")
    void transitionUsesDestinationCity(ShipmentStatus to, String description) {
        ShipmentTrackingEvent event = ShipmentTrackingEvent.builder().build();

        when(orderShipmentRepository.updateStatus(SHIPMENT_ID, ShipmentStatus.IN_TRANSIT, to))
            .thenReturn(1);
        when(orderShipmentRepository.getReferenceById(SHIPMENT_ID)).thenReturn(shipment);
        when(shipmentTrackingEventMapper.toEntity(
            eq(shipment), eq(to), eq(description), eq("Porto"), any(Instant.class)
        )).thenReturn(event);

        boolean transitioned = service.transition(SHIPMENT_ID, ShipmentStatus.IN_TRANSIT, to);

        assertThat(transitioned).isTrue();

        verify(shipmentTrackingEventRepository).save(event);
    }

    @Test
    @DisplayName("transition: when the shipment was no longer in the expected status nothing is recorded")
    void transitionDoesNothingWhenNoRowWasUpdated() {
        when(orderShipmentRepository.updateStatus(
            SHIPMENT_ID, ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        )).thenReturn(0);

        boolean transitioned = service.transition(
            SHIPMENT_ID, ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        );

        assertThat(transitioned).isFalse();

        verify(orderShipmentRepository, never()).getReferenceById(any());
        verifyNoInteractions(shipmentTrackingEventRepository, shipmentTrackingEventMapper);
    }

    @Test
    @DisplayName("transition: a status without a tracking description is rejected before touching the shipment")
    void transitionRejectsStatusWithoutDescription() {
        assertThatThrownBy(() -> service.transition(
            SHIPMENT_ID, ShipmentStatus.IN_TRANSIT, ShipmentStatus.PRE_TRANSIT
        ))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessage("No tracking description for status PRE_TRANSIT");

        verifyNoInteractions(orderShipmentRepository, shipmentTrackingEventRepository);
    }
}
