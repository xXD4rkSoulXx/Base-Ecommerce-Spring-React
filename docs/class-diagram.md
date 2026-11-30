# Diagrama de Classes (modelo de domínio)

Este documento descreve as **classes do domínio** do VELO_CITI: as entidades Java, as relações entre elas, os enums e os ciclos de vida das encomendas e das devoluções. A fonte é o código em `backend/src/main/java/com/d4rksoul/base/ecommerce/spring/react/entity/` e `enums/`.

> **Nota:** **As classes deste diagrama não têm métodos, de propósito.** As entidades são anémicas: só guardam dados. O comportamento está na camada de serviço (`service/`), e é aí que se testa. Ver [porque é que as classes não têm métodos](#porque-é-que-as-classes-não-têm-métodos).

## O que mostra e porquê

O diagrama de classes responde a: **que objetos existem no sistema e como se relacionam?** É a visão do código, ao contrário do [modelo de dados](data-model.md), que é a visão da base de dados.

Duas diferenças que ajudam a ler os dois diagramas:

| | Diagrama de classes | Diagrama ER |
|---|---|---|
| Mostra | Objetos Java, enums, associações | Tabelas, colunas, chaves |
| Relação muitos-para-muitos | Associação direta entre duas classes | Tabela de junção |
| Chaves estrangeiras | Não aparecem, aparece o objeto referenciado | Aparecem como colunas |
| Garantias | Regras do código | Restrições da base de dados |

Convenções deste diagrama:

- Os diagramas por área repetem, só com o nome, as classes de outras áreas para dar contexto.
- Todas as entidades têm também `createdAt` e `updatedAt` (`Instant`). Não aparecem, para o desenho ser legível.
- Só se mostram os atributos de negócio mais importantes.
- Uma seta cheia com losango (composição) significa que o objeto filho não existe sem o pai: apagar o pai apaga os filhos (`cascade = ALL`, `orphanRemoval = true`).

## Porque é que as classes não têm métodos

As entidades JPA deste projeto só têm atributos (mais os getters e setters gerados pelo Lombok). Não têm métodos de negócio. É um padrão conhecido como modelo de domínio anémico, e foi uma escolha consciente:

- **Entidades simples.** Representam linhas da base de dados e nada mais, o que as torna fáceis de ler e de mapear para DTOs.
- **Lógica num único sítio.** As regras (transições de estado, reserva de stock, reembolsos) ficam nos serviços, onde têm as transações e acesso aos repositórios.
- **Fácil de testar.** Os serviços testam-se com mocks dos repositórios, sem arrancar a base de dados.

A contrapartida é que o diagrama de classes não mostra comportamento. O comportamento vê-se nos [diagramas de sequência](sequence-diagrams.md) e nos ciclos de vida mais abaixo. Esta tabela diz onde está a lógica de cada grupo de entidades:

| Entidades | Serviços com a lógica |
|---|---|
| `User`, `RefreshToken` | `AuthenticationService`, `UserService`, `RefreshTokenService`, `AdminTeamService` |
| `Product`, `ProductSku`, `ProductSkuImage` | `ProductService`, `ProductSkuImageService`, `AdminProductService`, `AdminProductSkuService`, `AdminProductSkuImageService`, `AdminStockService` |
| `Review` | `ReviewService`, `AdminReviewService` |
| `DiscountCode` | `AdminDiscountCodeService` |
| `Cart`, `CartItem` | `CartService` |
| `Wishlist`, `WishlistItem` | `WishlistService` |
| `Order`, `OrderItem` | `OrderService`, `PaymentService`, `StripeWebhookService`, `ShippingRateService`, `ParcelPackingService`, `AdminOrderService` |
| `OrderStatusEvent` | `OrderStatusEventService` |
| `OrderShipment`, `OrderShipmentItem`, `ShipmentTrackingEvent` | `OrderShipmentService`, `ShipmentTrackingEventService` |
| `OrderReturn`, `OrderReturnItem` | `OrderReturnService`, `AdminReturnService` |
| `AuditLog` | `AdminAuditLogService` |

Os agendadores do pacote `simulation/` (`OrderFulfillmentScheduler` e `ReturnApprovalScheduler`) também mudam estados, e fazem-no através do `OrderStatusEventService`.

## Diagramas do domínio

O modelo tem 20 classes. Num só desenho ficavam pequenas e amontoadas, por isso o domínio está dividido em cinco diagramas: uma visão geral, só com nomes e relações, e quatro diagramas por área, com os atributos. Nos diagramas por área, as classes que pertencem a outra área aparecem só com o nome, para dar contexto.

### Visão geral

```mermaid
classDiagram
    direction TB

    User "1" *-- "0..*" RefreshToken
    User "1" *-- "0..1" Cart
    User "1" *-- "0..1" Wishlist
    User "1" <-- "0..*" Order
    User "1" <-- "0..*" Review

    Product "1" *-- "0..*" ProductSku
    Product "1" *-- "0..*" Review
    ProductSku "1" *-- "0..*" ProductSkuImage

    Cart "1" *-- "0..*" CartItem
    CartItem "0..*" --> "1" ProductSku
    Cart "0..*" --> "0..1" DiscountCode
    Wishlist "1" *-- "0..*" WishlistItem
    WishlistItem "0..*" --> "1" Product

    Order "1" *-- "1..*" OrderItem
    OrderItem "0..*" --> "1" ProductSku
    Order "0..*" --> "0..1" DiscountCode
    OrderStatusEvent "0..*" --> "1" Order

    OrderShipment "0..*" --> "1" Order
    OrderShipmentItem "0..*" --> "1" OrderShipment
    OrderShipmentItem "0..*" --> "1" OrderItem
    ShipmentTrackingEvent "0..*" --> "1" OrderShipment

    OrderReturn "0..*" --> "1" Order
    OrderReturnItem "0..*" --> "1" OrderReturn
    OrderReturnItem "0..*" --> "1" OrderItem

    class AuditLog
```

O `AuditLog` aparece isolado porque não tem associações: guarda o identificador e uma etiqueta da entidade a que se refere, para continuar legível se ela desaparecer.

### Utilizadores, carrinho e lista de desejos

```mermaid
classDiagram
    direction LR

    class User {
        Long id
        String email
        String password
        String firstName
        String lastName
        UserRole role
        String stripeCustomerId
    }

    class RefreshToken {
        Long id
        String token
        Instant expiresAt
        boolean revoked
    }

    class Cart {
        Long id
    }

    class CartItem {
        Long id
        int quantity
    }

    class Wishlist {
        Long id
    }

    class WishlistItem {
        Long id
    }

    User "1" *-- "0..*" RefreshToken : sessões
    User "1" *-- "0..1" Cart : carrinho
    User "1" *-- "0..1" Wishlist : lista de desejos
    Cart "1" *-- "0..*" CartItem : itens
    CartItem "0..*" --> "1" ProductSku : variante
    Cart "0..*" --> "0..1" DiscountCode : código aplicado
    Wishlist "1" *-- "0..*" WishlistItem : itens
    WishlistItem "0..*" --> "1" Product : produto
```

### Catálogo

```mermaid
classDiagram
    direction LR

    class Product {
        Long id
        String ref
        String name
        String description
        BigDecimal price
        int discountPercentage
        ProductCategory category
        FeaturedSlot featuredSlot
        boolean active
    }

    class ProductSku {
        Long id
        ProductSize size
        ProductColor color
        int stock
        int discountPercentage
        int weightGrams
        int lengthCm
        int widthCm
        int heightCm
        boolean active
    }

    class ProductSkuImage {
        Long id
        String path
        boolean productCover
        boolean skuCover
    }

    class Review {
        Long id
        int rating
        String title
        String description
        boolean hidden
    }

    class DiscountCode {
        Long id
        String code
        int discountPercentage
        boolean active
    }

    Product "1" *-- "0..*" ProductSku : variantes
    Product "1" *-- "0..*" Review : reviews
    ProductSku "1" *-- "0..*" ProductSkuImage : imagens
    User "1" <-- "0..*" Review : autor
```

O `DiscountCode` não tem associação direta com o catálogo: é aplicado ao carrinho e fica registado na encomenda.

### Encomendas

```mermaid
classDiagram
    direction LR

    class Order {
        Long id
        OrderStatus status
        String currency
        int discountPercentage
        BigDecimal shippingCost
        BigDecimal taxAmount
        BigDecimal totalAmount
        String recipientName
        String addressLine1
        String addressLine2
        String city
        String state
        String postalCode
        String country
        String phone
        String shippingCarrier
        String shippingService
        String stripeCheckoutSessionId
        String stripePaymentIntentId
        boolean manuallyManaged
        Instant paidAt
    }

    class OrderItem {
        Long id
        int quantity
        BigDecimal price
        int discountPercentage
        String productName
        ProductSize size
        ProductColor color
        String imagePath
    }

    class OrderStatusEvent {
        Long id
        OrderStatus status
        Instant occurredAt
    }

    User "1" <-- "0..*" Order : cliente
    Order "1" *-- "1..*" OrderItem : linhas
    OrderItem "0..*" --> "1" ProductSku : origem
    Order "0..*" --> "0..1" DiscountCode : código usado
    OrderStatusEvent "0..*" --> "1" Order : histórico
```

A `OrderItem` guarda uma cópia do preço, do nome, do tamanho, da cor e da imagem no momento da compra. Se o produto mudar depois, a encomenda continua a mostrar o que o cliente comprou.

### Envios e devoluções

```mermaid
classDiagram
    direction LR

    class OrderShipment {
        Long id
        String shippoTransactionId
        String trackingNumber
        ShipmentStatus status
    }

    class OrderShipmentItem {
        Long id
        int quantity
    }

    class ShipmentTrackingEvent {
        Long id
        ShipmentStatus status
        String description
        String location
        Instant occurredAt
    }

    class OrderReturn {
        Long id
        ReturnStatus status
        ReturnReason reason
        String comment
        String rejectionReason
        BigDecimal refundAmount
        String stripeRefundId
        boolean manuallyManaged
    }

    class OrderReturnItem {
        Long id
        int quantity
    }

    OrderShipment "0..*" --> "1" Order : envios
    OrderShipmentItem "0..*" --> "1" OrderShipment : envio
    OrderShipmentItem "0..*" --> "1" OrderItem : linha enviada
    ShipmentTrackingEvent "0..*" --> "1" OrderShipment : rastreio
    OrderReturn "0..*" --> "1" Order : devoluções
    OrderReturnItem "0..*" --> "1" OrderReturn : devolução
    OrderReturnItem "0..*" --> "1" OrderItem : linha devolvida
```

Uma encomenda pode ter vários envios, e cada envio leva só algumas das linhas (`OrderShipmentItem`). A devolução funciona da mesma forma, por linha e quantidade.

### Auditoria

```mermaid
classDiagram
    class AuditLog {
        Long id
        String actorEmail
        AuditAction action
        AuditEntityType entityType
        Long entityId
        String entityLabel
        String details
    }
```

## Enums

```mermaid
classDiagram
    class UserRole {
        <<enumeration>>
        CUSTOMER
        SUPPORT
        FULFILLMENT
        MERCHANDISER
        MANAGER
        ADMIN
    }

    class Permission {
        <<enumeration>>
        DASHBOARD_READ
        PRODUCTS_READ
        PRODUCTS_WRITE
        STOCK_READ
        STOCK_WRITE
        ORDERS_READ
        ORDERS_WRITE
        RETURNS_READ
        RETURNS_WRITE
        DISCOUNTS_READ
        DISCOUNTS_WRITE
        CUSTOMERS_READ
        REVIEWS_READ
        REVIEWS_WRITE
        TEAM_READ
        TEAM_WRITE
        AUDIT_READ
    }

    class OrderStatus {
        <<enumeration>>
        PENDING
        PAID
        PROCESSING
        SHIPPED
        DELIVERED
        RETURN_REQUESTED
        REFUNDED
        CANCELED
        FAILED
        CANCELED_REFUNDED
    }

    class ReturnStatus {
        <<enumeration>>
        REQUESTED
        APPROVED
        RECEIVED
        REFUNDED
        REJECTED
    }

    class ShipmentStatus {
        <<enumeration>>
        PRE_TRANSIT
        IN_TRANSIT
        OUT_FOR_DELIVERY
        FAILURE
        DELIVERED
    }

    UserRole --> "0..*" Permission : tem
```

Outros enums: `ProductCategory` (`OUTERWEAR`, `TOPS`, `BOTTOMS`, `FOOTWEAR`, `UNDERWEAR`, `ACCESSORIES`), `ProductSize` (`ONE_SIZE`, `XS` a `XXL` e tamanhos numéricos de 15 a 46), `ProductColor`, `FeaturedSlot` (`LEFT`, `RIGHT`), `ReturnReason`, `ReviewEligibility`, `AuditAction` e `AuditEntityType`.

Uma regra de domínio ligada a estes enums: a categoria `ACCESSORIES` só admite o tamanho `ONE_SIZE`.

Cada cargo (`UserRole`) tem um conjunto fixo de permissões. A matriz completa está no documento de [casos de uso](use-cases.md).

## Ciclo de vida da encomenda

```mermaid
stateDiagram-v2
    [*] --> PENDING : checkout iniciado, stock reservado

    PENDING --> PAID : Stripe confirma o pagamento
    PENDING --> CANCELED : sessão expirou, novo checkout ou erro ao criar a sessão
    PENDING --> FAILED : pagamento assíncrono falhou

    PAID --> PROCESSING : equipa de logística (ou simulação)
    PAID --> CANCELED_REFUNDED : cliente cancela antes da preparação e é reembolsado

    PROCESSING --> SHIPPED : um envio entra em trânsito
    SHIPPED --> DELIVERED : todos os envios entregues

    DELIVERED --> RETURN_REQUESTED : cliente pede devolução
    RETURN_REQUESTED --> DELIVERED : devolução rejeitada ou reembolso parcial
    RETURN_REQUESTED --> REFUNDED : reembolso total

    CANCELED --> [*]
    FAILED --> [*]
    CANCELED_REFUNDED --> [*]
    REFUNDED --> [*]
```

Pontos a reter:

- **As transições são atómicas.** Cada mudança de estado é feita por um `UPDATE ... WHERE status = <estado esperado>`. Se dois pedidos tentarem a mesma transição ao mesmo tempo, só um altera uma linha; o outro vê "0 linhas" e não faz nada. É assim que o webhook do Stripe pode ser reenviado sem criar pagamentos nem eventos duplicados.
- **Stock reservado cedo.** O stock desce no início do checkout e volta quando a encomenda passa a `CANCELED`, `FAILED` ou `CANCELED_REFUNDED`.
- **Cancelamento só antes da preparação.** O cliente só pode cancelar uma encomenda `PAID`. Depois de passar a `PROCESSING` já não é possível.
- **Estados "de história".** `PAID`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `RETURN_REQUESTED` e `REFUNDED` contam como vendas nas métricas do painel.

## Ciclo de vida da devolução

```mermaid
stateDiagram-v2
    [*] --> REQUESTED : cliente pede a devolução

    REQUESTED --> APPROVED : equipa aprova
    REQUESTED --> REJECTED : equipa rejeita (com motivo)

    APPROVED --> RECEIVED : equipa recebe os artigos
    RECEIVED --> REFUNDED : reembolso feito no Stripe

    REJECTED --> [*]
    REFUNDED --> [*]
```

Quando a devolução é reembolsada, a encomenda passa a `REFUNDED` se todos os artigos foram devolvidos, ou volta a `DELIVERED` se a devolução foi parcial. Se a devolução é rejeitada, a encomenda também volta a `DELIVERED`.

## Camadas do código

As entidades fazem parte de uma arquitetura em camadas simples:

```mermaid
flowchart LR
    C[controller<br/>HTTP e validação] --> S[service<br/>regras de negócio]
    S --> R[repository<br/>Spring Data JPA]
    S --> M[mapper<br/>entidade ↔ DTO]
    R --> E[entity<br/>modelo de domínio]
    S --> I[integration e storage<br/>Stripe, Shippo, Cloudinary]
```

- `controller` recebe o pedido HTTP, valida o corpo e chama um serviço.
- `service` tem a lógica de negócio e as transações.
- `repository` acede à base de dados.
- `mapper` converte entre entidades e DTOs (`dto/request`, `dto/response`), para a API nunca expor as entidades diretamente.
- `integration` (Stripe e Shippo) e `storage` (Cloudinary) isolam os clientes das APIs externas.
