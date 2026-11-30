package com.d4rksoul.base.ecommerce.spring.react.controller.admin;

import com.d4rksoul.base.ecommerce.spring.react.controller.ControllerSecurityTestBase;
import com.d4rksoul.base.ecommerce.spring.react.enums.Permission;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;

import java.util.stream.Stream;

import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminRequestValidationTest extends ControllerSecurityTestBase {

    private static final String DISCOUNT_CODES = "/api/admin/discount-codes";
    private static final String PRODUCTS = "/api/admin/products";
    private static final String SKUS = "/api/admin/products/1/skus";
    private static final String STOCK = "/api/admin/stock/1";
    private static final String CATEGORY = "\"category\":\"OUTERWEAR\"";
    private static final String SIZE = "\"size\":\"M\",";

    private static final String CODE_MESSAGE
        = "Code must have 3 to 20 characters: letters, numbers, - or _";
    private static final String DISCOUNT_MESSAGE = "Discount must be between 1 and 100";
    private static final String PRODUCT_DISCOUNT_MESSAGE = "Discount must be between 0 and 100";

    private static String product(String ref, String price, int discount, String category) {
        return ("{\"ref\":\"%s\",\"name\":\"Shell Jacket\",\"description\":\"Waterproof shell\","
            + "\"price\":%s,\"discountPercentage\":%d,%s}").formatted(ref, price, discount, category);
    }

    private static String createSku(String size, int weight, int length, int discount) {
        return ("{%s\"color\":\"BLACK\",\"weightGrams\":%d,\"lengthCm\":%d,\"widthCm\":10,"
            + "\"heightCm\":10,\"discountPercentage\":%d}").formatted(size, weight, length, discount);
    }

    private static String updateSku(int weight, int length) {
        return ("{\"weightGrams\":%d,\"lengthCm\":%d,\"widthCm\":10,\"heightCm\":10,"
            + "\"discountPercentage\":0}").formatted(weight, length);
    }

    static Stream<Arguments> invalidRequests() {
        return Stream.of(
            arguments(
                HttpMethod.POST, DISCOUNT_CODES, Permission.DISCOUNTS_WRITE,
                "{\"code\":\"ab\",\"discountPercentage\":10}", CODE_MESSAGE
            ),
            arguments(
                HttpMethod.POST, DISCOUNT_CODES, Permission.DISCOUNTS_WRITE,
                "{\"code\":\"SUMMER 20\",\"discountPercentage\":10}", CODE_MESSAGE
            ),
            arguments(
                HttpMethod.POST, DISCOUNT_CODES, Permission.DISCOUNTS_WRITE,
                "{\"discountPercentage\":10}", "Code is required"
            ),
            arguments(
                HttpMethod.POST, DISCOUNT_CODES, Permission.DISCOUNTS_WRITE,
                "{\"code\":\"SUMMER20\",\"discountPercentage\":0}", DISCOUNT_MESSAGE
            ),
            arguments(
                HttpMethod.POST, DISCOUNT_CODES, Permission.DISCOUNTS_WRITE,
                "{\"code\":\"SUMMER20\",\"discountPercentage\":101}", DISCOUNT_MESSAGE
            ),
            arguments(
                HttpMethod.PUT, DISCOUNT_CODES + "/1", Permission.DISCOUNTS_WRITE,
                "{\"discountPercentage\":0}", DISCOUNT_MESSAGE
            ),
            arguments(
                HttpMethod.PUT, DISCOUNT_CODES + "/1", Permission.DISCOUNTS_WRITE,
                "{}", "Discount is required"
            ),
            arguments(
                HttpMethod.POST, PRODUCTS, Permission.PRODUCTS_WRITE,
                product("jkt 01", "120.00", 0, CATEGORY),
                "Ref can only contain letters, numbers and dashes"
            ),
            arguments(
                HttpMethod.POST, PRODUCTS, Permission.PRODUCTS_WRITE,
                product("JKT-01", "0", 0, CATEGORY),
                "Price must be greater than zero"
            ),
            arguments(
                HttpMethod.POST, PRODUCTS, Permission.PRODUCTS_WRITE,
                product("JKT-01", "120.123", 0, CATEGORY),
                "Price can have at most 2 decimal places"
            ),
            arguments(
                HttpMethod.POST, PRODUCTS, Permission.PRODUCTS_WRITE,
                product("JKT-01", "120.00", 101, CATEGORY),
                PRODUCT_DISCOUNT_MESSAGE
            ),
            arguments(
                HttpMethod.POST, PRODUCTS, Permission.PRODUCTS_WRITE,
                product("JKT-01", "120.00", 0, "\"featuredSlot\":null"),
                "Category is required"
            ),
            arguments(
                HttpMethod.POST, SKUS, Permission.PRODUCTS_WRITE,
                createSku(SIZE, 0, 20, 0), "Weight must be at least 1 g"
            ),
            arguments(
                HttpMethod.POST, SKUS, Permission.PRODUCTS_WRITE,
                createSku(SIZE, 100001, 20, 0), "Weight must be at most 100000 g"
            ),
            arguments(
                HttpMethod.POST, SKUS, Permission.PRODUCTS_WRITE,
                createSku(SIZE, 500, 1001, 0), "Length must be at most 1000 cm"
            ),
            arguments(
                HttpMethod.POST, SKUS, Permission.PRODUCTS_WRITE,
                createSku(SIZE, 500, 20, 101), PRODUCT_DISCOUNT_MESSAGE
            ),
            arguments(
                HttpMethod.POST, SKUS, Permission.PRODUCTS_WRITE,
                createSku("", 500, 20, 0), "Size is required"
            ),
            arguments(
                HttpMethod.PUT, SKUS + "/2", Permission.PRODUCTS_WRITE,
                updateSku(0, 20), "Weight must be at least 1 g"
            ),
            arguments(
                HttpMethod.PUT, SKUS + "/2", Permission.PRODUCTS_WRITE,
                updateSku(500, 1001), "Length must be at most 1000 cm"
            ),
            arguments(
                HttpMethod.PUT, STOCK, Permission.STOCK_WRITE,
                "{\"stock\":-1}", "Stock cannot be negative"
            ),
            arguments(
                HttpMethod.PUT, STOCK, Permission.STOCK_WRITE,
                "{\"stock\":100001}", "Stock must be at most 100000"
            ),
            arguments(
                HttpMethod.POST, STOCK + "/adjustments", Permission.STOCK_WRITE,
                "{}", "Adjustment is required"
            ),
            arguments(
                HttpMethod.POST, STOCK + "/adjustments", Permission.STOCK_WRITE,
                "{\"delta\":100001}", "Adjustment must be at most 100000"
            ),
            arguments(
                HttpMethod.POST, "/api/admin/returns/1/reject", Permission.RETURNS_WRITE,
                "{\"reason\":\"   \"}", "Reason is required"
            ),
            arguments(
                HttpMethod.PUT, "/api/admin/team/role", Permission.TEAM_WRITE,
                "{\"email\":\"not-an-email\",\"role\":\"SUPPORT\"}", "Invalid email format"
            ),
            arguments(
                HttpMethod.PUT, "/api/admin/team/role", Permission.TEAM_WRITE,
                "{\"email\":\"ana@example.com\"}", "Role is required"
            )
        );
    }

    @ParameterizedTest(name = "{0} {1} -> 400 \"{4}\"")
    @MethodSource("invalidRequests")
    @DisplayName("admin requests: an invalid body answers 400 with the validation message")
    void invalidBodyAnswers400(
        HttpMethod method, String path, Permission permission, String body, String message
    ) throws Exception {
        mockMvc.perform(
            request(method, path)
                .header(HttpHeaders.AUTHORIZATION, bearer(permission.name()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf())
        )
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value(message));
    }
}
