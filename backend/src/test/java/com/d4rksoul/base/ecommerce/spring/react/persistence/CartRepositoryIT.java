package com.d4rksoul.base.ecommerce.spring.react.persistence;

import com.d4rksoul.base.ecommerce.spring.react.entity.Cart;
import com.d4rksoul.base.ecommerce.spring.react.entity.User;
import com.d4rksoul.base.ecommerce.spring.react.repository.CartRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;

class CartRepositoryIT extends AbstractIntegrationTest {

    @Autowired
    private CartRepository cartRepository;

    @Test
    @DisplayName("findByUserId: returns the cart of that user")
    void findByUserIdReturnsTheCartOfTheUser() {
        Cart cart = persist(
            Cart.builder()
                .user(addUser())
                .build()
        );
        persist(
            Cart.builder()
                .user(addUser())
                .build()
        );
        flushAndClear();

        assertThat(cartRepository.findByUserId(cart.getUser().getId()))
            .get()
            .extracting(Cart::getId)
            .isEqualTo(cart.getId());
    }

    @Test
    @DisplayName("findByUserId: a user without a cart has none")
    void findByUserIdWithoutACart() {
        User user = addUser();
        flushAndClear();

        assertThat(cartRepository.findByUserId(user.getId())).isEmpty();
    }

    @Test
    @DisplayName("findByUserIdForUpdate: returns the cart of that user locked for update")
    void findByUserIdForUpdateReturnsTheCartOfTheUser() {
        Cart cart = persist(
            Cart.builder()
                .user(addUser())
                .build()
        );
        persist(
            Cart.builder()
                .user(addUser())
                .build()
        );
        flushAndClear();

        assertThat(cartRepository.findByUserIdForUpdate(cart.getUser().getId()))
            .get()
            .extracting(Cart::getId)
            .isEqualTo(cart.getId());
    }

    @Test
    @DisplayName("findByUserIdForUpdate: a user without a cart has none")
    void findByUserIdForUpdateWithoutACart() {
        User user = addUser();
        flushAndClear();

        assertThat(cartRepository.findByUserIdForUpdate(user.getId())).isEmpty();
    }
}
