# Modelo de Dados (Diagrama Entidade-Relacionamento)

Este documento descreve a **base de dados** do VELO_CITI: as tabelas, as chaves e as relações entre elas. A fonte é a migração Flyway [`V1__init_schema.sql`](../backend/src/main/resources/db/migration/V1__init_schema.sql), por isso o que está aqui é o que existe em PostgreSQL (Neon).

## O que mostra e porquê

O diagrama ER responde a uma pergunta: **como ficam guardados os dados?** Mostra tabelas, colunas, chaves primárias (PK), chaves estrangeiras (FK), restrições de unicidade (UK) e cardinalidades.

Não é o mesmo que o [diagrama de classes](class-diagram.md). O de classes mostra o código Java (objetos, enums, associações). O ER mostra o que a base de dados garante, mesmo que o código falhe: unicidade, chaves estrangeiras e valores permitidos. Quando se quer saber "o que impede dois carrinhos para o mesmo utilizador?", a resposta está aqui (`carts.user_id` é único), e não nas classes.

Para manter o diagrama legível:

- Todas as tabelas têm também `created_at` e `updated_at` (`timestamptz`, obrigatórios). Não aparecem no desenho.
- Mostram-se as colunas de chave e as de negócio mais importantes, não todas. A lista completa está na migração.
- Os tipos são os do PostgreSQL, simplificados (`decimal` é `numeric(12,2)`; `text` e `string` são `varchar`/`text`).

## Diagramas

A base de dados tem 20 tabelas. Num só desenho ficavam amontoadas, por isso o ER está dividido em seis partes: uma visão geral, só com as tabelas e as relações, e cinco diagramas por área, com as colunas. Nos diagramas por área, as tabelas de outras áreas aparecem só com o nome, para dar contexto.

### Visão geral

```mermaid
erDiagram
    USERS ||--o| CARTS : "tem"
    USERS ||--o| WISHLISTS : "tem"
    USERS ||--o{ ORDERS : "faz"
    USERS ||--o{ REVIEWS : "escreve"
    USERS ||--o{ REFRESH_TOKENS : "sessões"
    DISCOUNT_CODES |o--o{ CARTS : "aplicado em"
    DISCOUNT_CODES |o--o{ ORDERS : "usado em"
    CARTS ||--o{ CART_ITEMS : "contém"
    PRODUCT_SKUS ||--o{ CART_ITEMS : "referenciado em"
    WISHLISTS ||--o{ WISHLIST_ITEMS : "contém"
    PRODUCTS ||--o{ WISHLIST_ITEMS : "referenciado em"
    PRODUCTS ||--o{ PRODUCT_SKUS : "variantes"
    PRODUCTS ||--o{ REVIEWS : "recebe"
    PRODUCT_SKUS ||--o{ PRODUCT_SKU_IMAGE : "imagens"
    ORDERS ||--o{ ORDER_ITEMS : "linhas"
    PRODUCT_SKUS ||--o{ ORDER_ITEMS : "origem"
    ORDERS ||--o{ ORDER_STATUS_EVENTS : "histórico"
    ORDERS ||--o{ ORDER_SHIPMENTS : "envios"
    ORDER_SHIPMENTS ||--o{ ORDER_SHIPMENT_ITEMS : "inclui"
    ORDER_ITEMS ||--o{ ORDER_SHIPMENT_ITEMS : "enviado em"
    ORDER_SHIPMENTS ||--o{ SHIPMENT_TRACKING_EVENTS : "rastreio"
    ORDERS ||--o{ ORDER_RETURNS : "devoluções"
    ORDER_RETURNS ||--o{ ORDER_RETURN_ITEMS : "inclui"
    ORDER_ITEMS ||--o{ ORDER_RETURN_ITEMS : "devolvido em"

    AUDIT_LOGS {
        bigint id PK
    }
```

A notação é a do Mermaid: `||` é "exatamente um", `o|` é "zero ou um", `o{` é "zero ou muitos".

### Utilizadores, carrinho e lista de desejos

```mermaid
erDiagram
    USERS ||--o| CARTS : "tem"
    USERS ||--o| WISHLISTS : "tem"
    USERS ||--o{ REFRESH_TOKENS : "sessões"
    DISCOUNT_CODES |o--o{ CARTS : "aplicado em"
    CARTS ||--o{ CART_ITEMS : "contém"
    PRODUCT_SKUS ||--o{ CART_ITEMS : "referenciado em"
    WISHLISTS ||--o{ WISHLIST_ITEMS : "contém"
    PRODUCTS ||--o{ WISHLIST_ITEMS : "referenciado em"

    USERS {
        bigint id PK
        string email UK
        string password "hash"
        string first_name
        string last_name
        string role "CUSTOMER, SUPPORT, FULFILLMENT, MERCHANDISER, MANAGER, ADMIN"
        string stripe_customer_id UK
    }

    REFRESH_TOKENS {
        bigint id PK
        bigint user_id FK
        string token UK
        timestamptz expires_at
        boolean revoked
    }

    CARTS {
        bigint id PK
        bigint user_id FK "UK"
        bigint discount_code_id FK "nulo"
    }

    CART_ITEMS {
        bigint id PK
        bigint cart_id FK "UK com product_sku_id"
        bigint product_sku_id FK "UK com cart_id"
        int quantity
    }

    WISHLISTS {
        bigint id PK
        bigint user_id FK "UK"
    }

    WISHLIST_ITEMS {
        bigint id PK
        bigint wishlist_id FK "UK com product_id"
        bigint product_id FK "UK com wishlist_id"
    }
```

### Catálogo

```mermaid
erDiagram
    PRODUCTS ||--o{ PRODUCT_SKUS : "variantes"
    PRODUCTS ||--o{ REVIEWS : "recebe"
    PRODUCT_SKUS ||--o{ PRODUCT_SKU_IMAGE : "imagens"
    USERS ||--o{ REVIEWS : "escreve"

    PRODUCTS {
        bigint id PK
        string ref UK
        string name
        text description
        decimal price
        int discount_percentage
        string category "OUTERWEAR, TOPS, BOTTOMS, FOOTWEAR, UNDERWEAR, ACCESSORIES"
        string featured_slot UK "LEFT, RIGHT ou nulo"
        boolean active
    }

    PRODUCT_SKUS {
        bigint id PK
        bigint product_id FK
        string size "UK com product_id e color"
        string color "UK com product_id e size"
        int stock
        int discount_percentage
        int weight_grams
        int length_cm
        int width_cm
        int height_cm
        boolean active
    }

    PRODUCT_SKU_IMAGE {
        bigint id PK
        bigint product_sku_id FK
        string path
        boolean product_cover
        boolean sku_cover
    }

    REVIEWS {
        bigint id PK
        bigint user_id FK "UK com product_id"
        bigint product_id FK "UK com user_id"
        int rating
        string title
        text description
        boolean hidden
    }

    DISCOUNT_CODES {
        bigint id PK
        string code UK
        int discount_percentage
        boolean active
    }
```

Os códigos de desconto não se ligam ao catálogo: são aplicados ao carrinho e registados na encomenda.

### Encomendas

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "faz"
    DISCOUNT_CODES |o--o{ ORDERS : "usado em"
    ORDERS ||--o{ ORDER_ITEMS : "linhas"
    PRODUCT_SKUS ||--o{ ORDER_ITEMS : "origem"
    ORDERS ||--o{ ORDER_STATUS_EVENTS : "histórico de estado"

    ORDERS {
        bigint id PK
        bigint user_id FK
        bigint discount_code_id FK "nulo"
        string status "PENDING, PAID, PROCESSING, SHIPPED, DELIVERED, ..."
        string currency
        int discount_percentage
        decimal shipping_cost
        decimal tax_amount
        decimal total_amount
        string stripe_checkout_session_id UK
        string stripe_payment_intent_id UK
        string shipping_carrier
        string shipping_service
        boolean manually_managed
        timestamptz paid_at
    }

    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK "UK com product_sku_id"
        bigint product_sku_id FK "UK com order_id"
        int quantity
        decimal price "cópia do preço no momento da compra"
        string product_name "cópia"
        string size "cópia"
        string color "cópia"
        string image_path "cópia"
    }

    ORDER_STATUS_EVENTS {
        bigint id PK
        bigint order_id FK
        string status
        timestamptz occurred_at
    }
```

Em `ORDER_ITEMS` as colunas marcadas como "cópia" guardam o valor no momento da compra, para a encomenda não mudar se o produto mudar depois.

### Envios e devoluções

```mermaid
erDiagram
    ORDERS ||--o{ ORDER_SHIPMENTS : "envios"
    ORDER_SHIPMENTS ||--o{ ORDER_SHIPMENT_ITEMS : "inclui"
    ORDER_ITEMS ||--o{ ORDER_SHIPMENT_ITEMS : "enviado em"
    ORDER_SHIPMENTS ||--o{ SHIPMENT_TRACKING_EVENTS : "rastreio"
    ORDERS ||--o{ ORDER_RETURNS : "devoluções"
    ORDER_RETURNS ||--o{ ORDER_RETURN_ITEMS : "inclui"
    ORDER_ITEMS ||--o{ ORDER_RETURN_ITEMS : "devolvido em"

    ORDER_SHIPMENTS {
        bigint id PK
        bigint order_id FK
        string shippo_transaction_id UK
        string tracking_number
        string status "PRE_TRANSIT, IN_TRANSIT, OUT_FOR_DELIVERY, FAILURE, DELIVERED"
    }

    ORDER_SHIPMENT_ITEMS {
        bigint id PK
        bigint shipment_id FK "UK com order_item_id"
        bigint order_item_id FK "UK com shipment_id"
        int quantity
    }

    SHIPMENT_TRACKING_EVENTS {
        bigint id PK
        bigint shipment_id FK
        string status
        string description
        string location
        timestamptz occurred_at
    }

    ORDER_RETURNS {
        bigint id PK
        bigint order_id FK
        string status "REQUESTED, APPROVED, REJECTED, RECEIVED, REFUNDED"
        string reason "DOES_NOT_FIT, DEFECTIVE, NOT_AS_DESCRIBED, CHANGED_MIND, OTHER"
        string comment
        string rejection_reason
        decimal refund_amount
        string stripe_refund_id UK
        boolean manually_managed
    }

    ORDER_RETURN_ITEMS {
        bigint id PK
        bigint order_return_id FK "UK com order_item_id"
        bigint order_item_id FK "UK com order_return_id"
        int quantity
    }
```

### Auditoria

```mermaid
erDiagram
    AUDIT_LOGS {
        bigint id PK
        string actor_email
        string action "CREATED, UPDATED, HIDDEN, STOCK_SET, ..."
        string entity_type "PRODUCT, VARIANT, ORDER, RETURN, DISCOUNT_CODE, REVIEW, TEAM_MEMBER"
        bigint entity_id
        string entity_label
        string details
    }
```

`AUDIT_LOGS` não tem chaves estrangeiras de propósito: guarda `entity_id` e `entity_label` para o registo continuar legível mesmo que a entidade seja apagada.

## Decisões de modelação que vale a pena conhecer

**1. Um produto, várias variantes (SKU).** O que se compra não é um produto, é uma variante: um `product_sku` é a combinação de produto, tamanho e cor, e tem o seu próprio stock, dimensões e desconto. A restrição `uk_product_size_color` impede duas variantes iguais do mesmo produto. O stock está na variante porque é aí que se vende e se reserva.

**2. A encomenda guarda uma cópia dos dados do produto.** Em `order_items`, o preço, o nome, o tamanho, a cor, a imagem e as dimensões são copiados no momento da compra. Se o produto mudar de preço ou for arquivado, o histórico de encomendas continua certo. O preço pago nunca depende do preço atual do catálogo.

**3. Reservas de stock e estados da encomenda.** O stock desce quando o checkout é iniciado (encomenda `PENDING`) e volta se a sessão expirar, falhar ou for cancelada. O percurso completo das encomendas e devoluções está no [diagrama de classes](class-diagram.md#ciclo-de-vida-da-encomenda). `order_status_events` guarda cada mudança, para haver histórico.

**4. Envios parciais e devoluções parciais.** Uma encomenda pode ter vários envios (`order_shipments`) e várias devoluções (`order_returns`). As tabelas `order_shipment_items` e `order_return_items` dizem que linhas e que quantidades entram em cada uma. É uma relação muitos-para-muitos com atributo (a quantidade), por isso precisa de tabela própria.

**5. Unicidade garantida pela base de dados.** As restrições `UNIQUE` não dependem do código:

| Restrição | O que garante |
|---|---|
| `users.email` | Um email, uma conta |
| `carts.user_id`, `wishlists.user_id` | Um carrinho e uma lista de desejos por utilizador |
| `reviews (user_id, product_id)` | Uma review por utilizador e produto |
| `cart_items (cart_id, product_sku_id)` | A mesma variante não aparece duas vezes no carrinho |
| `products.featured_slot` | No máximo dois produtos em destaque (`LEFT` e `RIGHT`); vários nulos são permitidos |
| `orders.stripe_checkout_session_id`, `stripe_payment_intent_id` | Uma sessão ou pagamento do Stripe liga-se a uma só encomenda |
| `order_returns.stripe_refund_id` | Um reembolso do Stripe corresponde a uma só devolução |
| `order_shipments.shippo_transaction_id` | Uma etiqueta do Shippo corresponde a um só envio |

**6. O registo de auditoria não tem chaves estrangeiras, de propósito.** `audit_logs` guarda o email de quem agiu, o tipo e o identificador da entidade e uma etiqueta legível (`entity_label`). Se a entidade desaparecer, a auditoria continua a ser legível, porque não depende de uma linha que já não existe.

**7. Valores permitidos na base de dados.** Os campos que são enums no Java (estado, cargo, categoria, tamanho, cor...) têm um `CHECK` com a lista de valores, para um valor inválido não entrar nem por SQL direto.

**8. Dinheiro.** Todos os valores monetários são `numeric(12,2)`, nunca `float`, para não haver erros de arredondamento.

## Relação com o código

Cada tabela corresponde a uma entidade JPA em `backend/src/main/java/com/d4rksoul/base/ecommerce/spring/react/entity/`. O esquema é criado e versionado pelo Flyway. O Hibernate apenas valida que as entidades batem com as tabelas, não altera a base de dados.
