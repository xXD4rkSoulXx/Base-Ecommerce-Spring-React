# Protótipos

Antes de escrever código, o VELO_CITI foi desenhado como **protótipo visual** na ferramenta Lovable. O protótipo serviu para decidir a identidade visual, o fluxo de compra e o que o painel de administração devia mostrar. Não tinha backend: os dados eram fixos e os botões só mudavam o ecrã.

Este documento mostra as imagens desse protótipo e explica **o que mudou** quando o desenho passou a produto real. A visão e o âmbito do produto final estão na [visão](vision.md); os requisitos, em [requisitos](requirements.md).

## Para que serviu

- Fixar a **identidade visual** (ver a secção seguinte) antes de a implementar.
- Definir o **fluxo de compra** e as áreas do painel, com telas completas para discutir.
- Descobrir **o que faltava**: um protótipo mostra o caminho feliz e esconde o resto (pagamentos recusados, stock que acaba, devoluções, permissões). Boa parte dos requisitos do produto final nasceu das perguntas que o protótipo deixava sem resposta.

As imagens de produto do protótipo foram geradas por inteligência artificial. No produto final são imagens de exemplo geradas por código (ver o [README](../README.md)).

## A identidade que se manteve

Do protótipo ao produto ficaram os mesmos elementos: fundo escuro, ciano e magenta como cores de destaque, títulos grandes em itálico, etiquetas em letra monoespaçada, códigos `REF` nos artigos e a faixa de avisos no topo, com o relógio UTC na barra de navegação.

![Cabeçalho do protótipo: navegação, relógio UTC, pesquisa, favoritos, conta, carrinho e faixa de avisos](prototypes/header-ticker.png)

## A loja

### Página inicial e catálogo

| | |
|---|---|
| ![Página inicial](prototypes/home-hero.png) | ![Listagem de artigos com filtros por categoria](prototypes/shop-listing.png) |
| Página inicial, com dois artigos em destaque | Catálogo com categorias, ordenação e etiquetas de desconto |

### Artigo, avaliações e pesquisa

| | |
|---|---|
| ![Detalhe do artigo com cor, tamanho e botões de compra](prototypes/product-details.png) | ![Ficha técnica do artigo](prototypes/product-specs.png) |
| Detalhe do artigo: cor, tamanho e botões | Galeria e ficha técnica (origem, material, peso) |
| ![Secção de avaliações](prototypes/reviews.png) | ![Pesquisa por nome, referência ou categoria](prototypes/search.png) |
| Avaliações | Pesquisa, com sugestões de termos |

### Favoritos e carrinho

| | |
|---|---|
| ![Lista de favoritos](prototypes/wishlist.png) | ![Carrinho com resumo e código promocional](prototypes/cart.png) |
| Favoritos | Carrinho, com código promocional |

### Compra em três passos

| | |
|---|---|
| ![Passo 1: identidade](prototypes/checkout-identity.png) | ![Passo 2: envio](prototypes/checkout-shipping.png) |
| Passo 1: identidade | Passo 2: morada e envio |
| ![Passo 3: pagamento com cartão](prototypes/checkout-payment.png) | ![Confirmação da encomenda](prototypes/checkout-success.png) |
| Passo 3: pagamento | Confirmação |

### Conta do cliente

| | |
|---|---|
| ![Conta com perfil e encomendas recentes](prototypes/account.png) | ![Detalhe de uma encomenda](prototypes/order-detail.png) |
| Perfil e histórico de encomendas | Detalhe da encomenda e registo de envio |

## O painel de administração

O protótipo tinha seis áreas: painel, produtos, descontos, encomendas, clientes e definições.

| | |
|---|---|
| ![Painel com indicadores](prototypes/admin-dashboard.png) | ![Lista de produtos](prototypes/admin-products.png) |
| Painel: receita, encomendas, categorias | Produtos: referência, stock, estado, destaque |
| ![Formulário de novo produto](prototypes/admin-new-product.png) | ![Matriz de variantes por cor e tamanho](prototypes/admin-variants.png) |
| Novo produto | Variantes: stock por cor e tamanho |
| ![Descontos por código e por produto](prototypes/admin-discounts.png) | ![Lista de encomendas com filtro de estado](prototypes/admin-orders.png) |
| Descontos | Encomendas, com estado editável |
| ![Clientes e equipa na mesma página](prototypes/admin-customers.png) | ![Mudança de papel de um utilizador](prototypes/admin-change-role.png) |
| Clientes e equipa juntos | Mudança de papel |
| ![Definições: identidade da loja](prototypes/admin-settings.png) | ![Definições: envio e notificações](prototypes/admin-settings-shipping.png) |
| Definições: identidade da loja | Definições: envio e notificações |

## O que mudou

| Área | Protótipo | Produto final | Porquê |
|---|---|---|---|
| **Pagamento** | Campos do cartão dentro da página | Redirecionamento para a **Stripe Checkout** | Os dados do cartão nunca passam pela aplicação; é mais seguro e mais simples de manter |
| **Envio** | Uma opção fixa ("Express 48h, grátis") | Tarifas calculadas pela **Shippo**, com embalagem das encomendas | O custo real depende do peso, do tamanho e do destino |
| **Passos da compra** | Identidade, envio, pagamento | Morada, envio e revisão, seguidos do pagamento na Stripe | A identidade já vem da conta autenticada |
| **Dados do painel** | Números fixos | Agregações calculadas sobre os dados reais | Um painel só vale se disser a verdade |
| **Clientes e equipa** | Uma página, com níveis "Architect / Operator / Recruit" | Páginas separadas, com **papéis e permissões** (apoio, expedição, merchandising, gestor, administrador) | Cada função só deve ver e fazer o que lhe compete (ver [segurança](security.md)) |
| **Estados da encomenda** | Processamento, enviada, entregue, cancelada | Ciclo completo: pagamento pendente com expiração, cancelamento, envio com rastreio, devolução | O protótipo só mostrava o caminho feliz |
| **Áreas novas do painel** | Não existiam | Stock, devoluções, avaliações, equipa e registo de auditoria | Resultaram das perguntas que o protótipo deixava abertas |
| **Navegação** | Nomes temáticos (Archive, New Pulse, Labs, Console) | Nomes simples (Home, Shop, About) | Clareza para quem usa a loja pela primeira vez |
| **Ficha técnica do artigo** | Origem, material, peso, cuidados, edição | Não existe; o artigo guarda só o peso, usado para calcular o envio | Os restantes campos eram texto de apresentação, sem função no sistema |
| **Botão "Buy now"** | Existia | Não existe | A compra passa sempre pelo carrinho, num único caminho |
| **Newsletter, lookbook e termos em destaque na pesquisa** | Existiam | Não existem | Exigiam envio de emails e conteúdo que está fora do âmbito |
| **Definições da loja** (identidade, taxas de envio, notificações) | Existiam | **Não implementado** | Fora do âmbito: o envio vem da Shippo e a loja não envia emails (ver [visão](vision.md)) |

## O que o protótipo ensinou

Desenhar primeiro poupou tempo na parte visual, mas o valor maior foi outro: **um ecrã bonito não é um sistema**. Cada botão do protótipo escondia uma pergunta (e se o stock acabar? e se o pagamento falhar? quem pode ver isto?), e responder-lhes deu forma ao modelo de dados, às regras de negócio e à segurança do produto final. É por isso que os documentos seguintes existem: [requisitos](requirements.md), [casos de uso](use-cases.md) e [decisões de arquitetura](architecture-decisions.md).
