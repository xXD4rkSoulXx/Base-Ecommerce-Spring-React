package com.d4rksoul.base.ecommerce.spring.react.pdf;

import com.d4rksoul.base.ecommerce.spring.react.config.ShippingOriginProperties;
import com.d4rksoul.base.ecommerce.spring.react.entity.Order;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderReturn;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderReturnItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderShipment;
import com.d4rksoul.base.ecommerce.spring.react.entity.Product;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductColor;
import com.d4rksoul.base.ecommerce.spring.react.enums.ProductSize;
import com.d4rksoul.base.ecommerce.spring.react.enums.ReturnReason;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openpdf.text.pdf.PdfReader;
import org.openpdf.text.pdf.parser.PdfTextExtractor;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ShippingSlipPdfGeneratorTest {

    private final ShippingSlipPdfGenerator generator = new ShippingSlipPdfGenerator(
        new ShippingOriginProperties(
            "Velo Citi Store",
            "Rua da Loja 10",
            "Lisboa",
            "",
            "1000-001",
            "PT",
            "+351210000000"
        )
    );

    @Test
    @DisplayName("generateShippingSlip: creates a PDF with the order, the addresses, the carrier and the items")
    void generateShippingSlipWritesTheOrderData() throws IOException {
        byte[] pdf = generator.generateShippingSlip(order(), List.of());

        String text = text(pdf);

        assertThat(new String(pdf, 0, 4)).isEqualTo("%PDF");
        assertThat(text)
            .contains("SHIPPING SLIP")
            .contains("Order #7")
            .contains("2026-11-20 10:30 UTC")
            .contains("FROM")
            .contains("Velo Citi Store")
            .contains("SHIP TO")
            .contains("Ana Silva")
            .contains("4000-001 Porto")
            .contains("Carrier: UPS Standard")
            .contains("REF-1")
            .contains("Jacket")
            .contains("BLACK");
    }

    @Test
    @DisplayName("generateShippingSlip: totals the units and the weight of every item")
    void generateShippingSlipTotalsUnitsAndWeight() throws IOException {
        String text = text(generator.generateShippingSlip(order(), List.of()));

        assertThat(text).contains("Total: 3 units").contains("0.75 kg");
    }

    @Test
    @DisplayName("generateShippingSlip: lists the tracking numbers and skips the shipments without one")
    void generateShippingSlipListsTheTrackingNumbers() throws IOException {
        List<OrderShipment> shipments = List.of(
            OrderShipment.builder()
                .trackingNumber("TRACK1")
                .build(),

            OrderShipment.builder()
                .trackingNumber(null)
                .build(),

            OrderShipment.builder()
                .trackingNumber("TRACK2")
                .build()
        );

        String text = text(generator.generateShippingSlip(order(), shipments));

        assertThat(text).contains("Tracking: TRACK1, TRACK2").doesNotContain("null");
    }

    @Test
    @DisplayName("generateShippingSlip: without tracking numbers there is no tracking line")
    void generateShippingSlipWithoutTracking() throws IOException {
        String text = text(generator.generateShippingSlip(order(), List.of()));

        assertThat(text).doesNotContain("Tracking:");
    }

    @Test
    @DisplayName("generateShippingSlip: empty address lines are left out instead of printed as null")
    void generateShippingSlipOmitsEmptyAddressLines() throws IOException {
        String text = text(generator.generateShippingSlip(order(), List.of()));

        assertThat(text).doesNotContain("null");
    }

    @Test
    @DisplayName("generateReturnSlip: swaps the sender and the destination and counts only the returned units")
    void generateReturnSlipCountsOnlyTheReturnedUnits() throws IOException {
        Order order = order();

        OrderReturn orderReturn = OrderReturn.builder()
            .id(9L)
            .order(order)
            .reason(ReturnReason.DOES_NOT_FIT)
            .build();

        List<OrderReturnItem> returnItems = List.of(
            OrderReturnItem.builder()
                .orderItem(order.getOrderItems().getFirst())
                .quantity(1)
                .build()
        );

        String text = text(generator.generateReturnSlip(orderReturn, returnItems));

        assertThat(text)
            .contains("RETURN SLIP")
            .contains("Return #9")
            .contains("Order #7")
            .contains("Reason: DOES NOT FIT")
            .contains("RETURN TO")
            .contains("Velo Citi Store")
            .contains("Total: 1 units")
            .contains("0.25 kg");
    }

    private static Order order() {
        OrderItem first = item("REF-1", "Jacket", 2);
        OrderItem second = item("REF-2", "Cap", 1);

        return Order.builder()
            .id(7L)
            .paidAt(Instant.parse("2026-11-20T10:30:00Z"))
            .recipientName("Ana Silva")
            .addressLine1("Rua das Flores 1")
            .addressLine2(null)
            .city("Porto")
            .state("  ")
            .postalCode("4000-001")
            .country("PT")
            .phone("+351912345678")
            .shippingCarrier("UPS")
            .shippingService("Standard")
            .orderItems(List.of(first, second))
            .build();
    }

    private static OrderItem item(String ref, String name, int quantity) {
        Product product = Product.builder()
            .ref(ref)
            .build();

        return OrderItem.builder()
            .productSku(
                ProductSku.builder()
                    .product(product)
                    .build()
            )
            .productName(name)
            .size(ProductSize.M)
            .color(ProductColor.BLACK)
            .weightGrams(250)
            .quantity(quantity)
            .build();
    }

    private static String text(byte[] pdf) throws IOException {
        try (PdfReader reader = new PdfReader(pdf)) {
            return new PdfTextExtractor(reader).getTextFromPage(1);
        }
    }
}
