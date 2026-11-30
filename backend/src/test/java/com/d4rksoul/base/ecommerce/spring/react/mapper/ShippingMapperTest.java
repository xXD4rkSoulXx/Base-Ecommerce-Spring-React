package com.d4rksoul.base.ecommerce.spring.react.mapper;

import com.d4rksoul.base.ecommerce.spring.react.dto.result.PackedParcelResult;
import com.d4rksoul.base.ecommerce.spring.react.dto.result.PackingItemResult;
import com.d4rksoul.base.ecommerce.spring.react.entity.OrderItem;
import com.d4rksoul.base.ecommerce.spring.react.entity.ProductSku;
import com.d4rksoul.base.ecommerce.spring.react.integration.shippo.dto.ShippoAddress;
import com.d4rksoul.base.ecommerce.spring.react.integration.shippo.dto.ShippoShipmentRequest;
import com.d4rksoul.base.ecommerce.spring.react.integration.shippo.dto.ShippoTransactionRequest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ShippingMapperTest {

    private final ShippingMapper mapper = new ShippingMapper();

    @Test
    @DisplayName("toPackingItem: converts the weight of a SKU from grams to kilograms")
    void toPackingItemFromASkuConvertsGramsToKilograms() {
        ProductSku sku = ProductSku.builder()
            .id(3L)
            .weightGrams(2500)
            .lengthCm(30)
            .widthCm(20)
            .heightCm(10)
            .build();

        PackingItemResult item = mapper.toPackingItem(sku);

        assertThat(item.productSkuId()).isEqualTo(3L);
        assertThat(item.weightKg()).isEqualTo(2.5);
        assertThat(item.lengthCm()).isEqualTo(30);
        assertThat(item.widthCm()).isEqualTo(20);
        assertThat(item.heightCm()).isEqualTo(10);
    }

    @Test
    @DisplayName("toPackingItem: an order item uses the weight and size saved with the order")
    void toPackingItemFromAnOrderItemUsesTheSnapshot() {
        OrderItem orderItem = OrderItem.builder()
            .productSku(ProductSku.builder().id(3L).weightGrams(9999).build())
            .weightGrams(750)
            .lengthCm(15)
            .widthCm(12)
            .heightCm(4)
            .build();

        PackingItemResult item = mapper.toPackingItem(orderItem);

        assertThat(item.productSkuId()).isEqualTo(3L);
        assertThat(item.weightKg()).isEqualTo(0.75);
        assertThat(item.lengthCm()).isEqualTo(15);
        assertThat(item.widthCm()).isEqualTo(12);
        assertThat(item.heightCm()).isEqualTo(4);
    }

    @Test
    @DisplayName("toShipmentRequest: builds a synchronous request with one parcel in centimetres and kilograms")
    void toShipmentRequestUsesMetricUnits() {
        ShippoAddress from = ShippoAddress.builder()
            .name("Store")
            .build();

        ShippoAddress to = ShippoAddress.builder()
            .name("Ana")
            .build();

        PackedParcelResult parcel = new PackedParcelResult(
            "Box M", 1.8, 40, 30, 20
        );

        ShippoShipmentRequest request = mapper.toShipmentRequest(from, to, parcel);

        assertThat(request.addressFrom()).isSameAs(from);
        assertThat(request.addressTo()).isSameAs(to);
        assertThat(request.async()).isFalse();
        assertThat(request.parcels())
            .singleElement()
            .satisfies(shippoParcel -> {
                assertThat(shippoParcel.length()).isEqualTo(40);
                assertThat(shippoParcel.width()).isEqualTo(30);
                assertThat(shippoParcel.height()).isEqualTo(20);
                assertThat(shippoParcel.distanceUnit()).isEqualTo("cm");
                assertThat(shippoParcel.weight()).isEqualTo(1.8);
                assertThat(shippoParcel.massUnit()).isEqualTo("kg");
            });
    }

    @Test
    @DisplayName("toTransactionRequest: buys the chosen rate synchronously")
    void toTransactionRequestIsSynchronous() {
        ShippoTransactionRequest request = mapper.toTransactionRequest("rate-123");

        assertThat(request.rate()).isEqualTo("rate-123");
        assertThat(request.async()).isFalse();
    }
}
