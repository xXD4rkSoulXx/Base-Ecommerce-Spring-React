package com.d4rksoul.base.ecommerce.spring.react.service.admin;

import com.d4rksoul.base.ecommerce.spring.react.dto.projection.CustomerOrderStatsProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminCustomerOrderSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminCustomerSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.OrderSummaryResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.PageResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminCustomerResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.enums.UserRole;
import com.d4rksoul.base.ecommerce.spring.react.exception.UserNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.mapper.OrderMapper;
import com.d4rksoul.base.ecommerce.spring.react.mapper.PageMapper;
import com.d4rksoul.base.ecommerce.spring.react.mapper.admin.AdminCustomerMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.OrderRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.UserRepository;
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

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminCustomerServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private AdminCustomerMapper adminCustomerMapper;
    @Mock
    private OrderMapper orderMapper;

    private AdminCustomerService service;

    @BeforeEach
    void setUp() {
        service = new AdminCustomerService(
            userRepository, orderRepository, adminCustomerMapper, orderMapper, new PageMapper()
        );
    }

    @Test
    @DisplayName("getCustomers: maps each customer with their order stats and copies the page metadata")
    void getCustomersMapsCustomersWithStats() {
        Pageable pageable = PageRequest.of(0, 10);
        User ana = user(1L, "Ana");
        User rui = user(2L, "Rui");
        CustomerOrderStatsProjection anaStats =
            new CustomerOrderStatsProjection(1L, 3L, Instant.parse("2026-11-01T10:00:00Z"));

        when(userRepository.findAll(ArgumentMatchers.<Specification<User>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(ana, rui), pageable, 12));
        when(orderRepository.findCustomerStatsByUserIds(List.of(1L, 2L), OrderStatus.VISIBLE_STATUSES))
            .thenReturn(List.of(anaStats));
        when(adminCustomerMapper.toDto(ana, anaStats)).thenReturn(response(1L));
        when(adminCustomerMapper.toDto(rui, null)).thenReturn(response(2L));

        PageResponse<AdminCustomerResponse> result =
            service.getCustomers(new AdminCustomerSearchRequest(" ana ", 0, 10));

        assertThat(result.content()).containsExactly(response(1L), response(2L));
        assertThat(result.totalElements()).isEqualTo(12);
        assertThat(result.totalPages()).isEqualTo(2);
    }

    @Test
    @DisplayName("getCustomers: with no customers it asks for the stats of an empty list and returns an empty page")
    void getCustomersWithoutCustomersReturnsEmptyPage() {
        Pageable pageable = PageRequest.of(0, 10);

        when(userRepository.findAll(ArgumentMatchers.<Specification<User>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(), pageable, 0));
        when(orderRepository.findCustomerStatsByUserIds(List.of(), OrderStatus.VISIBLE_STATUSES))
            .thenReturn(List.of());

        PageResponse<AdminCustomerResponse> result =
            service.getCustomers(new AdminCustomerSearchRequest(null, 0, 10));

        assertThat(result.content()).isEmpty();

        verifyNoInteractions(adminCustomerMapper);
    }

    @Test
    @DisplayName("getCustomer: returns the customer with their order stats")
    void getCustomerReturnsCustomerWithStats() {
        User ana = user(1L, "Ana");

        CustomerOrderStatsProjection stats =
            new CustomerOrderStatsProjection(1L, 3L, Instant.parse("2026-11-01T10:00:00Z"));

        when(userRepository.findByIdAndRole(1L, UserRole.CUSTOMER)).thenReturn(Optional.of(ana));
        when(orderRepository.findCustomerStatsByUserIds(List.of(1L), OrderStatus.VISIBLE_STATUSES))
            .thenReturn(List.of(stats));
        when(adminCustomerMapper.toDto(ana, stats)).thenReturn(response(1L));

        assertThat(service.getCustomer(1L)).isEqualTo(response(1L));
    }

    @Test
    @DisplayName("getCustomer: a customer without orders is mapped without stats")
    void getCustomerWithoutOrdersHasNoStats() {
        User ana = user(1L, "Ana");

        when(userRepository.findByIdAndRole(1L, UserRole.CUSTOMER)).thenReturn(Optional.of(ana));
        when(orderRepository.findCustomerStatsByUserIds(List.of(1L), OrderStatus.VISIBLE_STATUSES))
            .thenReturn(List.of());
        when(adminCustomerMapper.toDto(ana, null)).thenReturn(response(1L));

        assertThat(service.getCustomer(1L)).isEqualTo(response(1L));
    }

    @Test
    @DisplayName("getCustomer: an id that is not a customer is reported as not found")
    void getCustomerRejectsUnknownCustomer() {
        when(userRepository.findByIdAndRole(1L, UserRole.CUSTOMER)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getCustomer(1L))
            .isInstanceOf(UserNotFoundException.class)
            .hasMessage("Customer not found");

        verifyNoInteractions(orderRepository);
    }

    @Test
    @DisplayName("getCustomerOrders: returns the visible orders of the customer as a page of summaries")
    void getCustomerOrdersReturnsSummaries() {
        Pageable pageable = PageRequest.of(1, 5);

        Order order = Order.builder()
            .id(11L)
            .build();

        OrderSummaryResponse summary = OrderSummaryResponse.builder().build();

        when(userRepository.findByIdAndRole(1L, UserRole.CUSTOMER))
            .thenReturn(Optional.of(user(1L, "Ana")));
        when(orderRepository.findAll(ArgumentMatchers.<Specification<Order>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(order), pageable, 6));
        when(orderMapper.toSummaryDto(order)).thenReturn(summary);

        PageResponse<OrderSummaryResponse> result =
            service.getCustomerOrders(1L, new AdminCustomerOrderSearchRequest(1, 5));

        assertThat(result.content()).containsExactly(summary);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.totalElements()).isEqualTo(6);
    }

    @Test
    @DisplayName("getCustomerOrders: an id that is not a customer is reported as not found without reading orders")
    void getCustomerOrdersRejectsUnknownCustomer() {
        AdminCustomerOrderSearchRequest filter = new AdminCustomerOrderSearchRequest(0, 10);

        when(userRepository.findByIdAndRole(1L, UserRole.CUSTOMER)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getCustomerOrders(1L, filter))
            .isInstanceOf(UserNotFoundException.class)
            .hasMessage("Customer not found");

        verify(orderRepository, never())
            .findAll(ArgumentMatchers.<Specification<Order>>any(), any(Pageable.class));
    }

    private User user(Long id, String firstName) {
        return User.builder()
            .id(id)
            .firstName(firstName)
            .build();
    }

    private AdminCustomerResponse response(Long id) {
        return AdminCustomerResponse.builder()
            .id(id)
            .build();
    }
}
