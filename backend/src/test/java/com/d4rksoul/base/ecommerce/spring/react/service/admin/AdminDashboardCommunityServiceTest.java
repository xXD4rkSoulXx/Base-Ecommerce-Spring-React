package com.d4rksoul.base.ecommerce.spring.react.service.admin;

import com.d4rksoul.base.ecommerce.spring.react.constant.Constants;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminDashboardPeriodRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminAuditLogResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardCustomersResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminDashboardReviewsResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.AuditLog;
import com.d4rksoul.base.ecommerce.spring.react.enums.UserRole;
import com.d4rksoul.base.ecommerce.spring.react.mapper.admin.AdminAuditLogMapper;
import com.d4rksoul.base.ecommerce.spring.react.mapper.admin.AdminDashboardMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.AuditLogRepository;
import com.d4rksoul.base.ecommerce.spring.react.repository.ReviewRepository;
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

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminDashboardCommunityServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private AuditLogRepository auditLogRepository;
    @Mock
    private AdminAuditLogMapper adminAuditLogMapper;

    private AdminDashboardCommunityService service;

    @BeforeEach
    void setUp() {
        service = new AdminDashboardCommunityService(
            userRepository,
            reviewRepository,
            auditLogRepository,
            new AdminDashboardMapper(),
            adminAuditLogMapper
        );
    }

    @Test
    @DisplayName("getCustomers: counts the new customers of the period, the previous period and the total")
    void getCustomersComparesWithPreviousPeriod() {
        AdminDashboardSupport.Period range = AdminDashboardSupport.periodOf(
            new AdminDashboardPeriodRequest(30)
        );

        when(userRepository.countByRoleInPeriod(UserRole.CUSTOMER, range.from(), range.to()))
            .thenReturn(8L);
        when(userRepository.countByRoleInPeriod(UserRole.CUSTOMER, range.previousFrom(), range.from()))
            .thenReturn(5L);
        when(userRepository.countByRole(UserRole.CUSTOMER)).thenReturn(120L);

        AdminDashboardCustomersResponse result = service.getCustomers(
            new AdminDashboardPeriodRequest(30)
        );

        assertThat(result).isEqualTo(
            AdminDashboardCustomersResponse.builder()
                .newCustomers(8L)
                .previousNewCustomers(5L)
                .totalCustomers(120L)
                .build()
        );
    }

    @Test
    @DisplayName("getReviews: returns the review counts and average ratings of both periods")
    void getReviewsComparesWithPreviousPeriod() {
        AdminDashboardSupport.Period range = AdminDashboardSupport.periodOf(
            new AdminDashboardPeriodRequest(7)
        );

        when(reviewRepository.countInPeriod(range.from(), range.to())).thenReturn(6L);
        when(reviewRepository.countInPeriod(range.previousFrom(), range.from())).thenReturn(4L);
        when(reviewRepository.averageRatingInPeriod(range.from(), range.to())).thenReturn(4.5);
        when(reviewRepository.averageRatingInPeriod(range.previousFrom(), range.from()))
            .thenReturn(4.0);

        AdminDashboardReviewsResponse result = service.getReviews(new AdminDashboardPeriodRequest(7));

        assertThat(result).isEqualTo(
            AdminDashboardReviewsResponse.builder()
                .newReviews(6L)
                .previousNewReviews(4L)
                .averageRating(4.5)
                .previousAverageRating(4.0)
                .build()
        );
    }

    @Test
    @DisplayName("getReviews: a period without reviews keeps the average rating empty")
    void getReviewsWithoutReviewsKeepsAverageEmpty() {
        AdminDashboardSupport.Period range = AdminDashboardSupport.periodOf(
            new AdminDashboardPeriodRequest(7)
        );

        when(reviewRepository.countInPeriod(range.from(), range.to())).thenReturn(0L);
        when(reviewRepository.countInPeriod(range.previousFrom(), range.from())).thenReturn(0L);
        when(reviewRepository.averageRatingInPeriod(range.from(), range.to())).thenReturn(null);
        when(reviewRepository.averageRatingInPeriod(range.previousFrom(), range.from()))
            .thenReturn(null);

        AdminDashboardReviewsResponse result = service.getReviews(new AdminDashboardPeriodRequest(7));

        assertThat(result.averageRating()).isNull();
        assertThat(result.previousAverageRating()).isNull();
    }

    @Test
    @DisplayName("getRecentActivity: maps the latest audit log entries limited to the dashboard list size")
    void getRecentActivityMapsLatestEntries() {
        Pageable limit = PageRequest.of(0, Constants.DASHBOARD_LIST_LIMIT);

        AuditLog entry = AuditLog.builder()
            .id(1L)
            .build();

        AdminAuditLogResponse response = AdminAuditLogResponse.builder()
            .id(1L)
            .build();

        when(auditLogRepository.findAll(ArgumentMatchers.<Specification<AuditLog>>any(), eq(limit)))
            .thenReturn(new PageImpl<>(List.of(entry), limit, 1));
        when(adminAuditLogMapper.toDto(entry)).thenReturn(response);

        assertThat(service.getRecentActivity()).containsExactly(response);
    }
}
