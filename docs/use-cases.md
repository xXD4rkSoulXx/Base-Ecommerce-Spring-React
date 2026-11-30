# Casos de Uso

Este documento descreve **quem usa o VELO_CITI e o que cada tipo de utilizador pode fazer**: os atores, os casos de uso e a matriz de cargos e permissões. As fontes são os controladores (`controller/`), as regras de segurança (`SecurityConfig`), o enum `UserRole` e o enum `Permission`.

## O que mostra e porquê

O diagrama de casos de uso responde a: **que funcionalidades o sistema oferece e a quem?** Mostra o sistema do ponto de vista de quem o usa, sem entrar em como está feito por dentro. Serve para ver de relance os acessos: o que um visitante pode fazer sem conta, o que só um cliente pode fazer e o que cada cargo da equipa pode fazer no painel.

Cada caso de uso tem um identificador (`UC01`, `UC02`...) que é usado nos [requisitos](requirements.md) e nas [user stories](user-stories.md) para se poder seguir um pedido desde a ideia até à funcionalidade.

## Atores

| Ator | Quem é | Como se identifica |
|---|---|---|
| **Visitante** | Qualquer pessoa na loja, sem sessão iniciada | Não se identifica |
| **Cliente** | Pessoa registada | Cargo `CUSTOMER`, sem permissões de administração |
| **Suporte** | Equipa de apoio ao cliente | Cargo `SUPPORT` |
| **Logística** | Equipa de armazém e envios | Cargo `FULFILLMENT` |
| **Merchandiser** | Equipa de catálogo e promoções | Cargo `MERCHANDISER` |
| **Gestor** | Responsável da loja | Cargo `MANAGER` |
| **Administrador** | Responsável máximo, também gere a equipa | Cargo `ADMIN` |
| **Stripe** | Serviço externo de pagamentos | Ator secundário |
| **Shippo** | Serviço externo de envios | Ator secundário |

O Cliente pode fazer tudo o que o Visitante faz. Os cargos da equipa também são utilizadores registados, mas o que podem fazer no painel depende das permissões do cargo, não de serem "mais" ou "menos" que o cliente.

## Casos de uso da loja

```mermaid
flowchart LR
    V([Visitante])
    C([Cliente])
    ST([Stripe])
    SH([Shippo])

    subgraph Loja["Loja (VELO_CITI)"]
        UC01(UC01 Registar conta)
        UC02(UC02 Iniciar sessão)
        UC06(UC06 Navegar e pesquisar produtos)
        UC07(UC07 Ver detalhe e reviews)
        UC08(UC08 Gerir carrinho)
        UC09(UC09 Gerir lista de desejos)

        UC03(UC03 Terminar sessão)
        UC04(UC04 Alterar palavra-passe)
        UC05(UC05 Ver e editar perfil)
        UC10(UC10 Finalizar compra)
        UC11(UC11 Consultar encomendas)
        UC12(UC12 Cancelar encomenda paga)
        UC13(UC13 Pedir devolução)
        UC14(UC14 Escrever review)
    end

    V --> UC01
    V --> UC02
    V --> UC06
    V --> UC07
    V --> UC08
    V --> UC09

    C -. também faz tudo o que o visitante faz .-> V
    C --> UC03
    C --> UC04
    C --> UC05
    C --> UC10
    C --> UC11
    C --> UC12
    C --> UC13
    C --> UC14

    UC10 --- ST
    UC10 --- SH
    UC12 --- ST
    UC13 --- ST
```

### Descrição

| ID | Caso de uso | Ator | Resumo |
|---|---|---|---|
| UC01 | Registar conta | Visitante | Cria uma conta com email, palavra-passe e nome. Cada email só pode ter uma conta |
| UC02 | Iniciar sessão | Visitante | Autentica-se e recebe um token de acesso (15 minutos) e um token de renovação (30 dias, em cookie). O carrinho e a lista de desejos guardados no browser são fundidos com os da conta |
| UC03 | Terminar sessão | Cliente | Termina a sessão neste dispositivo ou em todos |
| UC04 | Alterar palavra-passe | Cliente | Muda a palavra-passe da conta |
| UC05 | Ver e editar perfil | Cliente | Consulta e altera os seus dados |
| UC06 | Navegar e pesquisar produtos | Visitante | Lista de produtos, destaques, promoções, mais vendidos, melhor avaliados e pesquisa |
| UC07 | Ver detalhe e reviews | Visitante | Variantes, preço, stock, imagens, produtos relacionados e reviews de um produto |
| UC08 | Gerir carrinho | Visitante | Adiciona, altera a quantidade, remove e esvazia. Aplica ou remove um código de desconto |
| UC09 | Gerir lista de desejos | Visitante | Adiciona e remove produtos da lista de desejos |
| UC10 | Finalizar compra | Cliente | Escolhe a morada e a taxa de envio e paga na Stripe. Exige sessão iniciada. Ver detalhe abaixo |
| UC11 | Consultar encomendas | Cliente | Vê as suas encomendas, o estado e o rastreio dos envios |
| UC12 | Cancelar encomenda paga | Cliente | Cancela uma encomenda paga **antes de começar a ser preparada**. O stock volta e o valor é reembolsado |
| UC13 | Pedir devolução | Cliente | Pede a devolução de artigos de uma encomenda entregue, **até 14 dias depois da entrega** e indicando o motivo. Descarrega a guia de devolução em PDF |
| UC14 | Escrever review | Cliente | Avalia um produto **que comprou**. Uma review por cliente e produto |

O carrinho e a lista de desejos funcionam sem conta (ficam no browser). A compra, as encomendas, as devoluções e as reviews exigem sessão iniciada.

### UC10: Finalizar compra

- **Ator principal:** Cliente. **Atores secundários:** Stripe, Shippo.
- **Pré-condição:** sessão iniciada e carrinho com pelo menos um artigo.
- **Fluxo principal:**
  1. O cliente indica a morada de entrega.
  2. O sistema pede taxas de envio à Shippo, com base no peso e nas dimensões das variantes, e mostra as opções.
  3. O cliente escolhe a taxa de envio.
  4. O sistema cria uma encomenda `PENDING` e **reserva o stock**.
  5. O sistema cria uma sessão de pagamento na Stripe e redireciona o cliente.
  6. O cliente paga na página da Stripe.
  7. A Stripe confirma por webhook e a encomenda passa a `PAID`.
- **Fluxos alternativos:**
  - O cliente já tinha uma encomenda `PENDING`: é cancelada e substituída pela nova.
  - O cliente não paga em 10 minutos: a sessão expira, a encomenda passa a `CANCELED` e o stock volta.
  - O pagamento falha: a encomenda passa a `FAILED` e o stock volta.
  - Não há stock suficiente para um artigo: o sistema recusa a encomenda e indica qual.
- **Pós-condição:** encomenda `PAID`, ou stock devolvido se não foi paga.

Passo a passo, com os serviços envolvidos, em [diagramas de sequência](sequence-diagrams.md).

### UC12 e UC13: cancelar e devolver

- O **cancelamento** só é possível enquanto a encomenda está `PAID`. Quando a logística a passa a `PROCESSING`, já não se cancela.
- A **devolução** só é possível depois de entregue (`DELIVERED`) e dentro de 14 dias a contar da entrega. Cada artigo só pode aparecer uma vez no pedido. A encomenda fica `RETURN_REQUESTED` até a equipa decidir (UC24).
- Os estados estão no [diagrama de classes](class-diagram.md#ciclo-de-vida-da-encomenda).

## Casos de uso do painel de administração

O painel (`/admin`) é usado pela equipa. O que cada pessoa vê e pode fazer depende do seu cargo.

| ID | Caso de uso | Permissões necessárias |
|---|---|---|
| UC20 | Ver o painel (métricas) | `DASHBOARD_READ`, mais a permissão de cada bloco |
| UC21 | Gerir produtos, variantes e imagens | `PRODUCTS_READ` para ver, `PRODUCTS_WRITE` para criar, editar, arquivar, restaurar e gerir imagens |
| UC22 | Gerir stock | `STOCK_READ` para ver, `STOCK_WRITE` para definir ou ajustar |
| UC23 | Gerir encomendas | `ORDERS_READ` para ver (e imprimir a guia de envio), `ORDERS_WRITE` para alterar o estado da encomenda e dos envios |
| UC24 | Tratar devoluções | `RETURNS_READ` para ver, `RETURNS_WRITE` para aprovar, rejeitar, receber e reembolsar |
| UC25 | Gerir códigos de desconto | `DISCOUNTS_READ` para ver, `DISCOUNTS_WRITE` para criar, editar, ativar e desativar |
| UC26 | Consultar clientes | `CUSTOMERS_READ` (e `ORDERS_READ` para ver as encomendas de um cliente) |
| UC27 | Moderar reviews | `REVIEWS_READ` para ver, `REVIEWS_WRITE` para ocultar e mostrar |
| UC28 | Gerir a equipa | `TEAM_READ` para ver, `TEAM_WRITE` para atribuir um cargo |
| UC29 | Consultar o registo de auditoria | `AUDIT_READ` |

```mermaid
flowchart LR
    SUP([Suporte])
    LOG([Logística])
    MER([Merchandiser])
    GES([Gestor])
    ADM([Administrador])

    subgraph Painel["Painel de administração"]
        UC20(UC20 Painel)
        UC21(UC21 Produtos)
        UC22(UC22 Stock)
        UC23(UC23 Encomendas)
        UC24(UC24 Devoluções)
        UC25(UC25 Descontos)
        UC26(UC26 Clientes)
        UC27(UC27 Reviews)
        UC28(UC28 Equipa)
        UC29(UC29 Auditoria)
    end

    SUP --> UC20
    SUP -->|ver| UC21
    SUP -->|ver| UC23
    SUP --> UC24
    SUP -->|ver| UC25
    SUP --> UC26
    SUP --> UC27

    LOG --> UC20
    LOG -->|ver| UC21
    LOG --> UC22
    LOG --> UC23
    LOG -->|ver| UC24

    MER --> UC20
    MER --> UC21
    MER -->|ver| UC22
    MER --> UC25
    MER --> UC27

    GES -->|tudo, exceto atribuir cargos| Painel
    ADM -->|tudo| Painel
```

Nas setas, "ver" quer dizer só leitura. As outras dão leitura e escrita. O **Gestor** tem todas as permissões menos `TEAM_WRITE` (vê a equipa, mas não muda cargos). O **Administrador** tem todas.

## Matriz de cargos e permissões

Cada cargo (`UserRole`) tem um conjunto fixo de permissões (`Permission`). O `CUSTOMER` não tem nenhuma.

| Permissão | `SUPPORT` | `FULFILLMENT` | `MERCHANDISER` | `MANAGER` | `ADMIN` |
|---|---|---|---|---|---|
| `DASHBOARD_READ` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `PRODUCTS_READ` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `PRODUCTS_WRITE` |  |  | ✓ | ✓ | ✓ |
| `STOCK_READ` |  | ✓ | ✓ | ✓ | ✓ |
| `STOCK_WRITE` |  | ✓ |  | ✓ | ✓ |
| `ORDERS_READ` | ✓ | ✓ |  | ✓ | ✓ |
| `ORDERS_WRITE` |  | ✓ |  | ✓ | ✓ |
| `RETURNS_READ` | ✓ | ✓ |  | ✓ | ✓ |
| `RETURNS_WRITE` | ✓ |  |  | ✓ | ✓ |
| `DISCOUNTS_READ` | ✓ |  | ✓ | ✓ | ✓ |
| `DISCOUNTS_WRITE` |  |  | ✓ | ✓ | ✓ |
| `CUSTOMERS_READ` | ✓ |  |  | ✓ | ✓ |
| `REVIEWS_READ` | ✓ |  | ✓ | ✓ | ✓ |
| `REVIEWS_WRITE` | ✓ |  | ✓ | ✓ | ✓ |
| `TEAM_READ` |  |  |  | ✓ | ✓ |
| `TEAM_WRITE` |  |  |  |  | ✓ |
| `AUDIT_READ` |  |  |  | ✓ | ✓ |
| **Total** | **9** | **7** | **8** | **16** | **17** |

Notas sobre a matriz:

- **As permissões são verificadas no servidor.** Cada endpoint de administração está protegido com `@PreAuthorize("hasAuthority('...')")`. O frontend também esconde o que não se pode usar e bloqueia as rotas, mas isso é só conveniência: a segurança está no backend. Ver [segurança](security.md).
- **`DASHBOARD_READ` abre o painel.** É a permissão que o frontend pede para entrar em `/admin` e mostrar a navegação. Os dados de cada bloco do painel são protegidos no backend pela permissão do próprio tema: as vendas pedem `ORDERS_READ`, o stock baixo pede `STOCK_READ`, as devoluções pedem `RETURNS_READ`, e assim por diante. Por isso, um cargo vê só os blocos a que tem direito.
- **Atribuir cargos tem regras.** Só quem tem `TEAM_WRITE` o pode fazer, não se pode alterar o próprio cargo, e a mudança fica no registo de auditoria (`ROLE_CHANGED`).
- **Há registo de auditoria.** As alterações feitas no painel ficam em `audit_logs`, com quem as fez, a ação e a entidade. Só quem tem `AUDIT_READ` o vê.

## Relação com os outros documentos

- Os cargos e permissões existem no código como enums, ver [diagrama de classes](class-diagram.md#enums).
- O que cada caso de uso tem de cumprir está em [requisitos](requirements.md), e o pedido de quem o quer está em [user stories](user-stories.md).
- Os fluxos mais complexos (UC10, UC12, UC13, UC24) estão passo a passo em [diagramas de sequência](sequence-diagrams.md).
