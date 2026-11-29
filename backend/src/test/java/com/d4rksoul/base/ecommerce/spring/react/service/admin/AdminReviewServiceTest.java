package com.d4rksoul.base.ecommerce.spring.react.service.admin;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.admin.AdminReviewSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.PageResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.admin.AdminReviewResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Review;
import com.d4rksoul.base.ecommerce.spring.react.enums.AuditAction;
import com.d4rksoul.base.ecommerce.spring.react.enums.AuditEntityType;
import com.d4rksoul.base.ecommerce.spring.react.exception.ReviewNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.mapper.PageMapper;
import com.d4rksoul.base.ecommerce.spring.react.mapper.admin.AdminReviewMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.ReviewRepository;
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
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminReviewServiceTest {

    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private AdminAuditLogService adminAuditLogService;
    @Mock
    private AdminReviewMapper adminReviewMapper;

    private AdminReviewService service;

    @BeforeEach
    void setUp() {
        service = new AdminReviewService(
            reviewRepository, adminAuditLogService, adminReviewMapper, new PageMapper()
        );
    }

    @Test
    @DisplayName("hideReview: hides the review and registers it in the audit log")
    void hideReviewHidesAndAudits() {
        Review review = Review.builder()
            .id(5L)
            .hidden(false)
            .build();

        when(reviewRepository.findById(5L)).thenReturn(Optional.of(review));

        service.hideReview(5L);

        assertThat(review.isHidden()).isTrue();

        verify(adminAuditLogService).register(
            AuditAction.HIDDEN,
            AuditEntityType.REVIEW,
            5L,
            "#5"
        );
    }

    @Test
    @DisplayName("showReview: shows the review again and registers it in the audit log")
    void showReviewShowsAndAudits() {
        Review review = Review.builder()
            .id(5L)
            .hidden(true)
            .build();

        when(reviewRepository.findById(5L)).thenReturn(Optional.of(review));

        service.showReview(5L);

        assertThat(review.isHidden()).isFalse();

        verify(adminAuditLogService).register(
            AuditAction.SHOWN,
            AuditEntityType.REVIEW,
            5L,
            "#5"
        );
    }

    @Test
    @DisplayName("hideReview: an unknown review is reported as not found and nothing is audited")
    void hideReviewRejectsUnknownReview() {
        when(reviewRepository.findById(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.hideReview(5L))
            .isInstanceOf(ReviewNotFoundException.class)
            .hasMessage("Review not found with id: 5");

        verifyNoInteractions(adminAuditLogService);
    }

    @Test
    @DisplayName("getReviews: maps the requested page of reviews")
    void getReviewsMapsPage() {
        Pageable pageable = PageRequest.of(1, 10);

        Review review = Review.builder()
            .id(5L)
            .build();

        AdminReviewResponse response = AdminReviewResponse.builder()
            .id(5L)
            .build();

        when(reviewRepository.findAll(ArgumentMatchers.<Specification<Review>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(review), pageable, 11));
        when(adminReviewMapper.toDto(review)).thenReturn(response);

        PageResponse<AdminReviewResponse> result =
            service.getReviews(new AdminReviewSearchRequest("great", true, 1, 10));

        assertThat(result.content()).containsExactly(response);
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.totalElements()).isEqualTo(11);
    }
}
