package com.d4rksoul.base.ecommerce.spring.react.service;

import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderStatusEvent;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.mapper.OrderStatusEventMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderStatusEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderStatusEventServiceTest {

    private static final long ORDER_ID = 4L;

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderStatusEventRepository orderStatusEventRepository;
    @Mock
    private OrderStatusEventMapper orderStatusEventMapper;

    private OrderStatusEventService service;

    @BeforeEach
    void setUp() {
        service = new OrderStatusEventService(
            orderRepository, orderStatusEventRepository, orderStatusEventMapper
        );
    }

    @Test
    @DisplayName("transition: when the order is in the expected status it changes and records the event")
    void transitionRecordsTheStatusEvent() {
        Order order = Order.builder()
            .id(ORDER_ID)
            .build();

        OrderStatusEvent event = OrderStatusEvent.builder().build();

        when(orderRepository.updateStatus(ORDER_ID, OrderStatus.PAID, OrderStatus.PROCESSING))
            .thenReturn(1);
        when(orderRepository.getReferenceById(ORDER_ID)).thenReturn(order);
        when(orderStatusEventMapper.toEntity(eq(order), eq(OrderStatus.PROCESSING), any(Instant.class)))
            .thenReturn(event);

        boolean transitioned = service.transition(ORDER_ID, OrderStatus.PAID, OrderStatus.PROCESSING);

        assertThat(transitioned).isTrue();

        verify(orderStatusEventRepository).save(event);
    }

    @Test
    @DisplayName("transition: when the order already left the expected status nothing is recorded")
    void transitionDoesNothingWhenNoRowWasUpdated() {
        when(orderRepository.updateStatus(ORDER_ID, OrderStatus.PAID, OrderStatus.PROCESSING))
            .thenReturn(0);

        boolean transitioned = service.transition(ORDER_ID, OrderStatus.PAID, OrderStatus.PROCESSING);

        assertThat(transitioned).isFalse();

        verify(orderRepository, never()).getReferenceById(any());
        verifyNoInteractions(orderStatusEventMapper, orderStatusEventRepository);
    }
}
