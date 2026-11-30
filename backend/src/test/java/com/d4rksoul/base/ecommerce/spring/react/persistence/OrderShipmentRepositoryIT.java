package com.d4rksoul.base.ecommerce.spring.react.persistence;

import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderShipment;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.enums.ShipmentStatus;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderShipmentRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static com.d4rksoul.base.ecommerce.spring.react.persistence.TestData.shipment;
import static org.assertj.core.api.Assertions.assertThat;

class OrderShipmentRepositoryIT extends AbstractIntegrationTest {

    @Autowired
    private OrderShipmentRepository orderShipmentRepository;

    private OrderShipment addShipment(ShipmentStatus status) {
        Order order = addOrder(addUser(), OrderStatus.PROCESSING);

        return persist(shipment(order, status));
    }

    private ShipmentStatus statusInDatabase(Long id) {
        flushAndClear();

        return orderShipmentRepository.findById(id).orElseThrow().getStatus();
    }

    @Test
    @DisplayName("update status: changes the status when the current one is the expected one")
    void updateStatusChangesTheStatus() {
        OrderShipment shipment = addShipment(ShipmentStatus.PRE_TRANSIT);

        int updated = orderShipmentRepository.updateStatus(
            shipment.getId(), ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        );

        assertThat(updated).isEqualTo(1);
        assertThat(statusInDatabase(shipment.getId())).isEqualTo(ShipmentStatus.IN_TRANSIT);
    }

    @Test
    @DisplayName("update status: does nothing when the current status is not the expected one")
    void updateStatusIgnoresAnotherCurrentStatus() {
        OrderShipment shipment = addShipment(ShipmentStatus.DELIVERED);

        int updated = orderShipmentRepository.updateStatus(
            shipment.getId(), ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        );

        assertThat(updated).isZero();
        assertThat(statusInDatabase(shipment.getId())).isEqualTo(ShipmentStatus.DELIVERED);
    }

    @Test
    @DisplayName("update status: changes only that shipment")
    void updateStatusChangesOnlyThatShipment() {
        OrderShipment shipment = addShipment(ShipmentStatus.PRE_TRANSIT);
        OrderShipment other = addShipment(ShipmentStatus.PRE_TRANSIT);

        orderShipmentRepository.updateStatus(
            shipment.getId(), ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        );

        assertThat(statusInDatabase(other.getId())).isEqualTo(ShipmentStatus.PRE_TRANSIT);
    }

    @Test
    @DisplayName("update status: an unknown shipment updates no row")
    void updateStatusOfAnUnknownShipment() {
        int updated = orderShipmentRepository.updateStatus(
            -1L, ShipmentStatus.PRE_TRANSIT, ShipmentStatus.IN_TRANSIT
        );

        assertThat(updated).isZero();
    }
}
