package com.d4rksoul.base.ecommerce.spring.react.service;

import com.d4rksoul.base.ecommerce.spring.react.constant.Constants;
import com.d4rksoul.base.ecommerce.spring.react.dto.projection.RatingStatsProjection;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.ProductSearchRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.request.ProductShopRequest;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.PageResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ProductDetailsResponse;
import com.d4rksoul.base.ecommerce.spring.react.dto.response.ProductResponse;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.enums.OrderStatus;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductCategory;
import com.d4rksoul.base.ecommerce.spring.react.exception.ProductNotFoundException;
import com.d4rksoul.base.ecommerce.spring.react.mapper.PageMapper;
import com.d4rksoul.base.ecommerce.spring.react.mapper.ProductMapper;
import com.d4rksoul.base.ecommerce.spring.react.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;
import java.util.Map;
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
class ProductServiceTest {

    private static final Pageable HOME_PAGE = PageRequest.of(
        0, Constants.HOME_PRODUCTS_LIMIT
    );

    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductSkuImageService productSkuImageService;
    @Mock
    private ProductMapper productMapper;

    private ProductService service;

    @BeforeEach
    void setUp() {
        service = new ProductService(
            productRepository, productSkuImageService, productMapper, new PageMapper()
        );
    }

    @Test
    @DisplayName("getProducts: best_sellers sorts by sales history and filters by category")
    void getProductsBestSellers() {
        Pageable pageable = PageRequest.of(1, 5);
        Product product = product(1L);

        when(productRepository.findBestSellersPage(
            OrderStatus.HISTORY_STATUSES, ProductCategory.TOPS, pageable
        )).thenReturn(new PageImpl<>(List.of(product), pageable, 6));
        when(productSkuImageService.findCoversByProductId(List.of(1L)))
            .thenReturn(Map.of(1L, "cover-1"));
        when(productMapper.toDto(product, "cover-1")).thenReturn(response(1L));

        PageResponse<ProductResponse> result = service.getProducts(
            new ProductShopRequest(ProductCategory.TOPS, 1, 5, "best_sellers")
        );

        assertThat(result.content()).containsExactly(response(1L));

        verify(productRepository, never()).findAll(
            ArgumentMatchers.<Specification<Product>>any(), any(Pageable.class)
        );
    }

    @Test
    @DisplayName("getProducts: top_rated uses the minimum review count from the constants")
    void getProductsTopRated() {
        Pageable pageable = PageRequest.of(0, 12);

        when(productRepository.findTopRatedPage(Constants.TOP_RATED_MIN_RATING, null, pageable))
            .thenReturn(new PageImpl<>(List.of(), pageable, 0));
        when(productSkuImageService.findCoversByProductId(List.of())).thenReturn(Map.of());

        PageResponse<ProductResponse> result = service.getProducts(
            new ProductShopRequest(null, null, null, "top_rated")
        );

        assertThat(result.content()).isEmpty();

        verify(productRepository, never()).findBestSellersPage(any(), any(), any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"discount", "price_asc", "price_desc", "recent", "unknown"})
    @DisplayName("getProducts: any other sort is resolved by a specification query with the requested page")
    void getProductsBySpecification(String sortBy) {
        Pageable pageable = PageRequest.of(2, 8);

        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(), pageable, 0));
        when(productSkuImageService.findCoversByProductId(List.of())).thenReturn(Map.of());

        service.getProducts(new ProductShopRequest(null, 2, 8, sortBy));

        verify(productRepository).findAll(ArgumentMatchers.<Specification<Product>>any(), eq(pageable));
        verify(productRepository, never()).findBestSellersPage(any(), any(), any());
        verify(productRepository, never()).findTopRatedPage(ArgumentMatchers.anyLong(), any(), any());
    }

    @Test
    @DisplayName("getProducts: maps each product with its cover and copies the page metadata")
    void getProductsMapsContentAndPageMetadata() {
        Pageable pageable = PageRequest.of(1, 5);
        Product withCover = product(1L);
        Product withoutCover = product(2L);

        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(withCover, withoutCover), pageable, 12));
        when(productSkuImageService.findCoversByProductId(List.of(1L, 2L)))
            .thenReturn(Map.of(1L, "cover-1"));
        when(productMapper.toDto(withCover, "cover-1")).thenReturn(response(1L));
        when(productMapper.toDto(withoutCover, null)).thenReturn(response(2L));

        PageResponse<ProductResponse> result = service.getProducts(
            new ProductShopRequest(null, 1, 5, "recent")
        );

        assertThat(result.content()).containsExactly(response(1L), response(2L));
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.size()).isEqualTo(5);
        assertThat(result.totalElements()).isEqualTo(12);
        assertThat(result.totalPages()).isEqualTo(3);
        assertThat(result.first()).isFalse();
        assertThat(result.last()).isFalse();
    }

    @Test
    @DisplayName("getProductDetails: returns the details with the rating stats of the product")
    void getProductDetailsReturnsDetails() {
        Product product = product(7L);
        ProductDetailsResponse details = ProductDetailsResponse.builder().id(7L).build();

        when(productRepository.findVisibleDetailsById(7L)).thenReturn(Optional.of(product));
        when(productRepository.findRatingStatsByProductId(7L))
            .thenReturn(new RatingStatsProjection(4.5, 12L));
        when(productMapper.toDetailsDto(product, 4.5, 12L))
            .thenReturn(details);

        assertThat(service.getProductDetails(7L)).isSameAs(details);
    }

    @Test
    @DisplayName("getProductDetails: a product that is not visible is treated as not found")
    void getProductDetailsRejectsInvisibleProduct() {
        when(productRepository.findVisibleDetailsById(7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getProductDetails(7L))
            .isInstanceOf(ProductNotFoundException.class)
            .hasMessage("Product not found with id: 7");

        verify(productRepository, never()).findRatingStatsByProductId(any());
        verifyNoInteractions(productMapper);
    }

    @Test
    @DisplayName("getRelatedProducts: returns at most the related limit of products from the same shop")
    void getRelatedProductsReturnsRelated() {
        Product current = product(1L);
        Product related = product(2L);

        Pageable pageable = PageRequest.of(0, Constants.RELATED_PRODUCTS_LIMIT);

        when(productRepository.findById(1L)).thenReturn(Optional.of(current));
        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(related), pageable, 1));
        when(productSkuImageService.findCoversByProductId(List.of(2L)))
            .thenReturn(Map.of(2L, "cover-2"));
        when(productMapper.toDto(related, "cover-2")).thenReturn(response(2L));

        assertThat(service.getRelatedProducts(1L)).containsExactly(response(2L));
    }

    @Test
    @DisplayName("getRelatedProducts: an unknown product is reported as not found")
    void getRelatedProductsRejectsUnknownProduct() {
        when(productRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getRelatedProducts(1L))
            .isInstanceOf(ProductNotFoundException.class)
            .hasMessage("Product not found with id: 1");

        verify(productRepository, never()).findAll(
            ArgumentMatchers.<Specification<Product>>any(), any(Pageable.class)
        );
    }

    @Test
    @DisplayName("getFeaturedProducts: returns every visible product that has a featured slot")
    void getFeaturedProductsReturnsFeatured() {
        Product product = product(3L);

        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any()))
            .thenReturn(List.of(product));
        when(productSkuImageService.findCoversByProductId(List.of(3L)))
            .thenReturn(Map.of(3L, "cover-3"));
        when(productMapper.toDto(product, "cover-3")).thenReturn(response(3L));

        assertThat(service.getFeaturedProducts()).containsExactly(response(3L));
    }

    @Test
    @DisplayName("getFeaturedProducts: with no featured products it returns an empty list")
    void getFeaturedProductsReturnsEmptyList() {
        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any()))
            .thenReturn(List.of());
        when(productSkuImageService.findCoversByProductId(List.of())).thenReturn(Map.of());

        assertThat(service.getFeaturedProducts()).isEmpty();

        verifyNoInteractions(productMapper);
    }

    @Test
    @DisplayName("getDealProducts: returns the discounted products limited to the home page size")
    void getDealProductsReturnsDeals() {
        Product product = product(4L);

        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any(), eq(HOME_PAGE)))
            .thenReturn(new PageImpl<>(List.of(product), HOME_PAGE, 1));
        when(productSkuImageService.findCoversByProductId(List.of(4L))).thenReturn(Map.of());
        when(productMapper.toDto(product, null)).thenReturn(response(4L));

        assertThat(service.getDealProducts()).containsExactly(response(4L));
    }

    @Test
    @DisplayName("getBestSellers: asks for the best sellers of every category in the home page size")
    void getBestSellersReturnsBestSellers() {
        Product product = product(5L);

        when(productRepository.findBestSellersPage(
            OrderStatus.HISTORY_STATUSES, null, HOME_PAGE
        )).thenReturn(new PageImpl<>(List.of(product), HOME_PAGE, 1));
        when(productSkuImageService.findCoversByProductId(List.of(5L)))
            .thenReturn(Map.of(5L, "cover-5"));
        when(productMapper.toDto(product, "cover-5")).thenReturn(response(5L));

        assertThat(service.getBestSellers()).containsExactly(response(5L));
    }

    @Test
    @DisplayName("getTopRatedProducts: asks for the top rated products of every category in the home page size")
    void getTopRatedProductsReturnsTopRated() {
        Product product = product(6L);

        when(productRepository.findTopRatedPage(
            Constants.TOP_RATED_MIN_RATING, null, HOME_PAGE
        )).thenReturn(new PageImpl<>(List.of(product), HOME_PAGE, 1));
        when(productSkuImageService.findCoversByProductId(List.of(6L)))
            .thenReturn(Map.of(6L, "cover-6"));
        when(productMapper.toDto(product, "cover-6")).thenReturn(response(6L));

        assertThat(service.getTopRatedProducts()).containsExactly(response(6L));
    }

    @Test
    @DisplayName("search: returns the requested page of matching products")
    void searchReturnsMatchingPage() {
        Pageable pageable = PageRequest.of(0, 12);
        Product product = product(8L);
        Page<Product> page = new PageImpl<>(List.of(product), pageable, 1);

        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any(), eq(pageable)))
            .thenReturn(page);
        when(productSkuImageService.findCoversByProductId(List.of(8L)))
            .thenReturn(Map.of(8L, "cover-8"));
        when(productMapper.toDto(product, "cover-8")).thenReturn(response(8L));

        PageResponse<ProductResponse> result = service.search(
            new ProductSearchRequest("  jacket ", null, null)
        );

        assertThat(result.content()).containsExactly(response(8L));
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.first()).isTrue();
        assertThat(result.last()).isTrue();
    }

    @Test
    @DisplayName("search: a search without results returns an empty page")
    void searchReturnsEmptyPage() {
        Pageable pageable = PageRequest.of(3, 10);

        when(productRepository.findAll(ArgumentMatchers.<Specification<Product>>any(), eq(pageable)))
            .thenReturn(new PageImpl<>(List.of(), pageable, 0));
        when(productSkuImageService.findCoversByProductId(List.of())).thenReturn(Map.of());

        PageResponse<ProductResponse> result = service.search(
            new ProductSearchRequest("nothing", 3, 10)
        );

        assertThat(result.content()).isEmpty();
        assertThat(result.totalElements()).isZero();

        verifyNoInteractions(productMapper);
    }

    private Product product(Long id) {
        return Product.builder()
            .id(id)
            .build();
    }

    private ProductResponse response(Long id) {
        return ProductResponse.builder()
            .id(id)
            .build();
    }
}
