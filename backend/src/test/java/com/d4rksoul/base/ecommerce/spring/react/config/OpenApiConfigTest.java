package com.d4rksoul.base.ecommerce.spring.react.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springdoc.core.customizers.OpenApiCustomizer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class OpenApiConfigTest {

    private static final String AUDIT_LOG_RESPONSE = "AdminAuditLogResponse";

    private final OpenApiCustomizer customizer = new OpenApiConfig().requiredPropertiesCustomizer();

    private static Schema<?> schemaWith(String... properties) {
        ObjectSchema schema = new ObjectSchema();

        for (String property : properties) {
            schema.addProperty(property, new StringSchema());
        }

        return schema;
    }

    private static OpenAPI openApiWith(String name, Schema<?> schema) {
        return new OpenAPI().components(new Components().addSchemas(name, schema));
    }

    private static Schema<?> schemaOf(OpenAPI openApi, String name) {
        return openApi.getComponents().getSchemas().get(name);
    }

    @Test
    @DisplayName("requiredPropertiesCustomizer: marks every component of a response record as required except the nullable ones")
    void marksTheNonNullableComponentsAsRequired() {
        OpenAPI openApi = openApiWith(
            AUDIT_LOG_RESPONSE,
            schemaWith(
                "id",
                "actorEmail",
                "action",
                "entityType",
                "entityId",
                "entityLabel",
                "details",
                "createdAt"
            )
        );

        customizer.customise(openApi);

        assertThat(schemaOf(openApi, AUDIT_LOG_RESPONSE).getRequired())
            .containsExactlyInAnyOrder(
                "id",
                "actorEmail",
                "action",
                "entityType",
                "entityId",
                "entityLabel",
                "createdAt"
            );
    }

    @Test
    @DisplayName("requiredPropertiesCustomizer: only marks the properties that exist in the schema")
    void onlyMarksThePropertiesThatExistInTheSchema() {
        OpenAPI openApi = openApiWith(AUDIT_LOG_RESPONSE, schemaWith("id", "details"));

        customizer.customise(openApi);

        assertThat(schemaOf(openApi, AUDIT_LOG_RESPONSE).getRequired()).containsExactly("id");
    }

    @Test
    @DisplayName("requiredPropertiesCustomizer: a generic record matches the schema whose name starts with it")
    void matchesTheSchemasOfAGenericRecord() {
        String schemaName = "PageResponseAdminAuditLogResponse";

        OpenAPI openApi = openApiWith(
            schemaName,
            schemaWith(
                "content",
                "page",
                "size",
                "totalElements",
                "totalPages",
                "first",
                "last"
            )
        );

        customizer.customise(openApi);

        assertThat(schemaOf(openApi, schemaName).getRequired())
            .containsExactlyInAnyOrder(
                "content", "page", "size", "totalElements", "totalPages", "first", "last"
            );
    }

    @Test
    @DisplayName("requiredPropertiesCustomizer: a schema that is not a response record is left alone")
    void leavesOtherSchemasAlone() {
        String schemaName = "AdminAuditLogSearchRequest";

        OpenAPI openApi = openApiWith(schemaName, schemaWith("q", "page", "size"));

        customizer.customise(openApi);

        assertThat(schemaOf(openApi, schemaName).getRequired()).isNull();
    }

    @Test
    @DisplayName("requiredPropertiesCustomizer: a schema without properties is left alone")
    void leavesASchemaWithoutPropertiesAlone() {
        OpenAPI openApi = openApiWith(AUDIT_LOG_RESPONSE, new ObjectSchema());

        customizer.customise(openApi);

        assertThat(schemaOf(openApi, AUDIT_LOG_RESPONSE).getRequired()).isNull();
    }

    @Test
    @DisplayName("requiredPropertiesCustomizer: a specification without components does not fail")
    void doesNotFailWithoutComponents() {
        assertThatCode(() -> customizer.customise(new OpenAPI()))
            .doesNotThrowAnyException();
    }
}
