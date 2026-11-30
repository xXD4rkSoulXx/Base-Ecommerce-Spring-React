package com.d4rksoul.base.ecommerce.spring.react.enums;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.EnumSet;

import static org.assertj.core.api.Assertions.assertThat;

class UserRoleTest {

    @Test
    @DisplayName("CUSTOMER has no admin permission")
    void customerHasNoPermissions() {
        assertThat(UserRole.CUSTOMER.getPermissions()).isEmpty();
    }

    @Test
    @DisplayName("ADMIN has every permission")
    void adminHasEveryPermission() {
        assertThat(UserRole.ADMIN.getPermissions())
            .containsExactlyInAnyOrderElementsOf(EnumSet.allOf(Permission.class));
    }

    @Test
    @DisplayName("MANAGER has every permission except managing the team")
    void managerHasEverythingExceptTeamWrite() {
        assertThat(UserRole.MANAGER.getPermissions())
            .doesNotContain(Permission.TEAM_WRITE)
            .containsAll(EnumSet.complementOf(EnumSet.of(Permission.TEAM_WRITE)));
    }

    @Test
    @DisplayName("only ADMIN can manage the team")
    void onlyAdminCanWriteTheTeam() {
        for (UserRole role : UserRole.values()) {
            if (role == UserRole.ADMIN) {
                assertThat(role.getPermissions()).contains(Permission.TEAM_WRITE);
            } else {
                assertThat(role.getPermissions()).doesNotContain(Permission.TEAM_WRITE);
            }
        }
    }

    @Test
    @DisplayName("SUPPORT handles returns and reviews but cannot change orders, products or stock")
    void supportPermissions() {
        assertThat(UserRole.SUPPORT.getPermissions())
            .contains(Permission.RETURNS_WRITE, Permission.REVIEWS_WRITE)
            .doesNotContain(Permission.ORDERS_WRITE, Permission.PRODUCTS_WRITE, Permission.STOCK_WRITE);
    }

    @Test
    @DisplayName("FULFILLMENT handles orders and stock but cannot decide returns or change products")
    void fulfillmentPermissions() {
        assertThat(UserRole.FULFILLMENT.getPermissions())
            .contains(Permission.ORDERS_WRITE, Permission.STOCK_WRITE)
            .doesNotContain(Permission.RETURNS_WRITE, Permission.PRODUCTS_WRITE);
    }

    @Test
    @DisplayName("MERCHANDISER handles products and discounts but cannot touch orders or returns")
    void merchandiserPermissions() {
        assertThat(UserRole.MERCHANDISER.getPermissions())
            .contains(Permission.PRODUCTS_WRITE, Permission.DISCOUNTS_WRITE)
            .doesNotContain(Permission.ORDERS_READ, Permission.ORDERS_WRITE, Permission.RETURNS_WRITE);
    }

    @Test
    @DisplayName("a role that can write an area can also read it")
    void writeAlwaysComesWithRead() {
        for (UserRole role : UserRole.values()) {
            for (Permission permission : role.getPermissions()) {
                if (permission.name().endsWith("_WRITE")) {
                    Permission read = Permission.valueOf(
                        permission.name().replace("_WRITE", "_READ")
                    );

                    assertThat(role.getPermissions()).contains(read);
                }
            }
        }
    }

    @Test
    @DisplayName("the permissions of a role cannot be changed")
    void permissionsAreUnmodifiable() {
        assertThat(UserRole.ADMIN.getPermissions()).isUnmodifiable();
    }
}
