package com.d4rksoul.base.ecommerce.spring.react.persistence;

import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.Wishlist;
import com.d4rksoul.base.ecommerce.spring.react.entity.WishlistItem;
import com.d4rksoul.base.ecommerce.spring.react.repository.WishlistItemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;

class WishlistItemRepositoryIT extends AbstractIntegrationTest {

    @Autowired
    private WishlistItemRepository wishlistItemRepository;

    private Wishlist wishlist;
    private Wishlist otherWishlist;
    private Product first;
    private Product second;

    @BeforeEach
    void setUp() {
        wishlist = persist(
            Wishlist.builder()
                .user(addUser())
                .build()
        );
        otherWishlist = persist(
            Wishlist.builder()
                .user(addUser())
                .build()
        );
        first = addProduct("A");
        second = addProduct("B");
    }

    private void addItem(Wishlist owner, Product product) {
        persist(
            WishlistItem.builder()
                .wishlist(owner)
                .product(product)
                .build()
        );
    }

    @Test
    @DisplayName("findProductIdsByWishlistId: only the products of that wishlist")
    void findsTheProductIdsOfTheWishlist() {
        addItem(wishlist, first);
        addItem(wishlist, second);
        addItem(otherWishlist, first);
        flushAndClear();

        assertThat(wishlistItemRepository.findProductIdsByWishlistId(wishlist.getId()))
            .containsExactlyInAnyOrder(first.getId(), second.getId());
    }

    @Test
    @DisplayName("deleteByWishlistId: removes every item of that wishlist and leaves the other wishlists alone")
    void deleteByWishlistIdOnlyEmptiesThatWishlist() {
        addItem(wishlist, first);
        addItem(wishlist, second);
        addItem(otherWishlist, first);
        flushAndClear();

        wishlistItemRepository.deleteByWishlistId(wishlist.getId());
        flushAndClear();

        assertThat(wishlistItemRepository.findByWishlistId(wishlist.getId())).isEmpty();
        assertThat(wishlistItemRepository.findByWishlistId(otherWishlist.getId())).hasSize(1);
    }

    @Test
    @DisplayName("deleteByWishlistIdAndProductId: removes only that product and not the same product in another wishlist")
    void deleteByWishlistIdAndProductIdOnlyRemovesThatItem() {
        addItem(wishlist, first);
        addItem(wishlist, second);
        addItem(otherWishlist, first);
        flushAndClear();

        wishlistItemRepository.deleteByWishlistIdAndProductId(wishlist.getId(), first.getId());
        flushAndClear();

        assertThat(wishlistItemRepository.existsByWishlistIdAndProductId(
            wishlist.getId(), first.getId()
        )).isFalse();
        assertThat(wishlistItemRepository.existsByWishlistIdAndProductId(
            wishlist.getId(), second.getId()
        )).isTrue();
        assertThat(wishlistItemRepository.existsByWishlistIdAndProductId(
            otherWishlist.getId(), first.getId()
        )).isTrue();
    }
}
