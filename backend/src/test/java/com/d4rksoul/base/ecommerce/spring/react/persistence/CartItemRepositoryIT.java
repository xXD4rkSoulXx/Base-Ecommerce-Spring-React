package com.d4rksoul.base.ecommerce.spring.react.persistence;

import com.d4rksoul.base.ecommerce.spring.react.entity.Cart;
import com.d4rksoul.base.ecommerce.spring.react.entity.CartItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductSize;
import com.d4rksoul.base.ecommerce.spring.react.repository.CartItemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;

class CartItemRepositoryIT extends AbstractIntegrationTest {

    @Autowired
    private CartItemRepository cartItemRepository;

    private Cart cart;
    private Cart otherCart;
    private ProductSku small;
    private ProductSku medium;

    @BeforeEach
    void setUp() {
        cart = persist(
            Cart.builder()
                .user(addUser())
                .build()
        );

        otherCart = persist(
            Cart.builder()
                .user(addUser())
                .build()
        );

        Product product = addProduct("A");
        small = addSku(product, ProductSize.S, true, 10);
        medium = addSku(product, ProductSize.M, true, 10);
    }

    private CartItem addItem(Cart owner, ProductSku sku, int quantity) {
        return persist(
            CartItem.builder()
                .cart(owner)
                .productSku(sku)
                .quantity(quantity)
                .build()
        );
    }

    @Test
    @DisplayName("findByCartIdOrderByIdAsc: only the items of that cart, in the order they were added")
    void findsTheItemsOfTheCartInOrder() {
        CartItem first = addItem(cart, medium, 1);
        CartItem second = addItem(cart, small, 2);
        addItem(otherCart, small, 3);
        flushAndClear();

        assertThat(cartItemRepository.findByCartIdOrderByIdAsc(cart.getId()))
            .extracting(CartItem::getId)
            .containsExactly(first.getId(), second.getId());
    }

    @Test
    @DisplayName("deleteByCartId: removes every item of that cart and leaves the other carts alone")
    void deleteByCartIdOnlyEmptiesThatCart() {
        addItem(cart, small, 1);
        addItem(cart, medium, 1);
        addItem(otherCart, small, 1);
        flushAndClear();

        cartItemRepository.deleteByCartId(cart.getId());
        flushAndClear();

        assertThat(cartItemRepository.countByCartId(cart.getId())).isZero();
        assertThat(cartItemRepository.countByCartId(otherCart.getId())).isEqualTo(1);
    }

    @Test
    @DisplayName("deleteByCartIdAndProductSkuId: removes only that line and not the same SKU in another cart")
    void deleteByCartIdAndProductSkuIdOnlyRemovesThatLine() {
        addItem(cart, small, 1);
        addItem(cart, medium, 1);
        addItem(otherCart, small, 1);
        flushAndClear();

        cartItemRepository.deleteByCartIdAndProductSkuId(cart.getId(), small.getId());
        flushAndClear();

        assertThat(cartItemRepository.findByCartIdAndProductSkuId(
            cart.getId(), small.getId()
        )).isEmpty();
        assertThat(cartItemRepository.findByCartIdAndProductSkuId(
            cart.getId(), medium.getId()
        )).isPresent();
        assertThat(cartItemRepository.findByCartIdAndProductSkuId(
            otherCart.getId(), small.getId()
        )).isPresent();
    }
}
