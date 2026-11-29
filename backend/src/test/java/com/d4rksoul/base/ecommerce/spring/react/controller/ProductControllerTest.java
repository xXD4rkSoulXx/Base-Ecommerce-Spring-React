package com.d4rksoul.base.ecommerce.spring.react.controller;

import com.d4rksoul.base.ecommerce.spring.react.dto.request.ProductReviewsRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.ProductSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.ProductShopRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.ReviewRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.PageResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ProductDetailsResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ProductResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ReviewResponse;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductCategory;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReviewEligibility;
import com.d4rksoul.base.ecommerce.spring.react.exception.ProductAlreadyReviewedException;
import com.d4rksoul.base.ecommerce.spring.react.exception.ProductNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.exception.ProductNotPurchasedException;
import com.d4rksoul.base.ecommerce.spring.react.service.ProductService;
import com.d4rksoul.base.ecommerce.spring.react.service.ReviewService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ProductControllerTest extends ControllerSecurityTestBase {

    private static final String VALID_REVIEW = """
        {"rating":5,"title":" Great ","description":"Loved it"}
    """;

    @Autowired
    private ProductService productService;
    @Autowired
    private ReviewService reviewService;

    private static ProductResponse product(Long id, String name) {
        return ProductResponse.builder()
            .id(id)
            .name(name)
            .build();
    }

    private static <T> PageResponse<T> page(List<T> content) {
        return PageResponse.<T>builder()
            .content(content)
            .page(0)
            .size(12)
            .totalElements(content.size())
            .totalPages(1)
            .first(true)
            .last(true)
            .build();
    }

    @Test
    @DisplayName("getProducts: reads the category, the page, the size and the sort from the query string")
    void getProductsReadsTheFilter() throws Exception {
        given(productService.getProducts(new ProductShopRequest(
            ProductCategory.TOPS, 1, 5, "price_asc"
        ))).willReturn(page(List.of(product(1L, "Shell Jacket"))));

        mockMvc.perform(
            get("/api/products")
                .param("category", "TOPS")
                .param("page", "1")
                .param("size", "5")
                .param("sortBy", "price_asc")
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[0].name").value("Shell Jacket"))
        .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @DisplayName("getProducts: without parameters it asks for the first page of the most recent products")
    void getProductsUsesTheDefaults() throws Exception {
        given(productService.getProducts(new ProductShopRequest(
            null, null, null, null
        ))).willReturn(page(List.of()));

        mockMvc.perform(get("/api/products"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content").isEmpty());

        verify(productService).getProducts(new ProductShopRequest(
            null, 0, 12, "recent"
        ));
    }

    @Test
    @DisplayName("getProductDetails: returns the details of the product")
    void getProductDetailsReturnsDetails() throws Exception {
        given(productService.getProductDetails(7L))
            .willReturn(
                ProductDetailsResponse.builder()
                    .id(7L)
                    .name("Shell Jacket")
                    .build()
            );

        mockMvc.perform(get("/api/products/7"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(7))
            .andExpect(jsonPath("$.name").value("Shell Jacket"));
    }

    @Test
    @DisplayName("getProductDetails: an unknown product answers 404 with the error message")
    void getProductDetailsAnswers404() throws Exception {
        given(productService.getProductDetails(7L))
            .willThrow(new ProductNotFoundException("Product not found with id: 7"));

        mockMvc.perform(get("/api/products/7"))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.message").value("Product not found with id: 7"));
    }

    @Test
    @DisplayName("getProductDetails: an id that is not a number answers 400")
    void getProductDetailsRejectsNonNumericId() throws Exception {
        mockMvc.perform(get("/api/products/abc"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Invalid request parameter"));

        verifyNoInteractions(productService);
    }

    @Test
    @DisplayName("getRelatedProducts: returns the products related to the given product")
    void getRelatedProductsReturnsRelated() throws Exception {
        given(productService.getRelatedProducts(7L))
            .willReturn(List.of(product(2L, "Cargo Pants")));

        mockMvc.perform(get("/api/products/7/related"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(2));
    }

    @Test
    @DisplayName("getFeaturedProducts: returns the featured products")
    void getFeaturedProductsReturnsFeatured() throws Exception {
        given(productService.getFeaturedProducts()).willReturn(List.of(product(1L, "Featured")));

        mockMvc.perform(get("/api/products/featured"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Featured"));
    }

    @Test
    @DisplayName("getDealProducts: returns the discounted products")
    void getDealProductsReturnsDeals() throws Exception {
        given(productService.getDealProducts()).willReturn(List.of(product(1L, "Deal")));

        mockMvc.perform(get("/api/products/deals"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Deal"));
    }

    @Test
    @DisplayName("getBestSellers: returns the best selling products")
    void getBestSellersReturnsBestSellers() throws Exception {
        given(productService.getBestSellers()).willReturn(List.of(product(1L, "Best seller")));

        mockMvc.perform(get("/api/products/best-sellers"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Best seller"));
    }

    @Test
    @DisplayName("getTopRatedProducts: returns the best rated products")
    void getTopRatedProductsReturnsTopRated() throws Exception {
        given(productService.getTopRatedProducts()).willReturn(List.of(product(1L, "Top rated")));

        mockMvc.perform(get("/api/products/top-rated"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Top rated"));
    }

    @Test
    @DisplayName("search: reads the text, the page and the size from the query string")
    void searchReadsTheFilter() throws Exception {
        given(productService.search(new ProductSearchRequest("jacket", 2, 4)))
            .willReturn(page(List.of(product(1L, "Shell Jacket"))));

        mockMvc.perform(
            get("/api/products/search")
                .param("q", "jacket")
                .param("page", "2")
                .param("size", "4")
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[0].name").value("Shell Jacket"));
    }

    @Test
    @DisplayName("getReviewEligibility: tells a signed in customer if they can review the product")
    void getReviewEligibilityReturnsStatus() throws Exception {
        given(reviewService.getReviewEligibility(7L)).willReturn(ReviewEligibility.ELIGIBLE);

        mockMvc.perform(
            get("/api/products/7/review/eligibility")
                .header(HttpHeaders.AUTHORIZATION, bearer())
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("ELIGIBLE"));
    }

    @Test
    @DisplayName("getProductReviews: reads the page and the size and returns the reviews")
    void getProductReviewsReadsThePage() throws Exception {
        ReviewResponse review = ReviewResponse.builder()
            .id(3L)
            .title("Great")
            .rating(5)
            .build();

        given(reviewService.getProductReviews(7L, new ProductReviewsRequest(1, 2)))
            .willReturn(page(List.of(review)));

        mockMvc.perform(
            get("/api/products/7/reviews")
                .param("page", "1")
                .param("size", "2")
        )
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.content[0].title").value("Great"))
        .andExpect(jsonPath("$.content[0].rating").value(5));
    }

    @Test
    @DisplayName("createReview: a valid review answers 201 and the text is trimmed")
    void createReviewAnswers201() throws Exception {
        ReviewResponse created = ReviewResponse.builder()
            .id(3L)
            .title("Great")
            .rating(5)
            .build();

        given(reviewService.createReview(
            7L, new ReviewRequest(5, "Great", "Loved it")
        )).willReturn(created);

        mockMvc.perform(
            post("/api/products/7/review")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(VALID_REVIEW)
                .with(csrf())
        )
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.id").value(3));
    }

    @Test
    @DisplayName("createReview: a rating above 5 answers 400 and the review is not created")
    void createReviewRejectsRatingAboveFive() throws Exception {
        String body = """
            {"rating":6,"title":"Great","description":"Loved it"}
        """;

        mockMvc.perform(
            post("/api/products/7/review")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Rating cannot be higher than 5"));

        verifyNoInteractions(reviewService);
    }

    @Test
    @DisplayName("createReview: a title with only spaces answers 400")
    void createReviewRejectsBlankTitle() throws Exception {
        String body = """
            {"rating":5,"title":"   ","description":"Loved it"}
        """;

        mockMvc.perform(
            post("/api/products/7/review")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("Title is required"));

        verifyNoInteractions(reviewService);
    }

    @Test
    @DisplayName("createReview: a product the customer did not buy answers 403")
    void createReviewAnswers403WhenNotPurchased() throws Exception {
        given(reviewService.createReview(anyLong(), any(ReviewRequest.class)))
            .willThrow(new ProductNotPurchasedException("You can only review products you purchased"));

        mockMvc.perform(
            post("/api/products/7/review")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(VALID_REVIEW)
                .with(csrf())
        )
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.message")
            .value("You can only review products you purchased"));
    }

    @Test
    @DisplayName("createReview: a product that was already reviewed answers 409")
    void createReviewAnswers409WhenAlreadyReviewed() throws Exception {
        given(reviewService.createReview(anyLong(), any(ReviewRequest.class)))
            .willThrow(new ProductAlreadyReviewedException("You already reviewed this product"));

        mockMvc.perform(
            post("/api/products/7/review")
                .header(HttpHeaders.AUTHORIZATION, bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(VALID_REVIEW)
                .with(csrf())
        )
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.message").value("You already reviewed this product"));
    }
}
