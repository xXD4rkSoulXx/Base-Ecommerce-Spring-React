# Diagramas de Sequência

Este documento mostra **como as peças do VELO_CITI colaboram, passo a passo e pela ordem em que acontecem**, nos fluxos que mais importam. As fontes são os serviços (`service/`, `service/admin/`) e os clientes das integrações (`integration/`).

## O que mostra e porquê

Um diagrama de sequência responde a: **quem chama quem, em que ordem, e o que acontece quando algo corre mal?** Os [diagramas de classes](class-diagram.md) mostram a estrutura; estes mostram o comportamento, que nas entidades não existe porque a lógica está nos serviços.

Fluxos incluídos:

| # | Fluxo | Casos de uso |
|---|---|---|
| 1 | Início de sessão e renovação do token | UC02 |
| 2 | Finalizar compra: taxas de envio e criação da sessão de pagamento | UC10 |
| 3 | Webhook da Stripe: confirmação do pagamento | UC10 |
| 4 | Cancelar uma encomenda paga | UC12 |
| 5 | Tratamento da encomenda: etiquetas e envios | UC23 |
| 6 | Devolução: do pedido ao reembolso | UC13, UC24 |

Nos diagramas, **API** é o backend Spring Boot (controlador e serviços) e **BD** é o PostgreSQL. O proxy da Vercel não aparece, para os desenhos ficarem simples: está descrito na [arquitetura](architecture.md).

## 1. Início de sessão e renovação do token

O token de acesso dura 15 minutos e vai no cabeçalho `Authorization`. O token de renovação dura 30 dias e vai num cookie `HttpOnly`. Cada renovação **troca** o token de renovação por um novo.

```mermaid
sequenceDiagram
    autonumber
    actor U as Cliente
    participant FE as Frontend
    participant API as API
    participant BD as BD

    U->>FE: Email e palavra-passe
    FE->>API: POST /api/auth/login
    API->>BD: Procura o utilizador pelo email
    API->>API: Compara a palavra-passe com o hash
    alt Credenciais inválidas
        API-->>FE: Erro: email ou palavra-passe inválidos
    else Credenciais válidas
        API->>BD: Guarda o hash do token de renovação
        API-->>FE: Token de acesso e cookie HttpOnly com o token de renovação
        FE->>API: POST /api/cart/merge e /api/wishlist/merge
        API-->>FE: Carrinho e lista de desejos fundidos
    end

    Note over FE,API: 15 minutos depois, o token de acesso expira

    FE->>API: POST /api/auth/refresh com o cookie e o cabeçalho X-Requested-With
    API->>BD: Procura o token pelo hash
    alt Token já revogado, usado duas vezes
        API->>BD: Apaga todas as sessões do utilizador
        API-->>FE: Erro: sessão revogada
    else Token válido
        API->>BD: Revoga o token antigo e cria um novo
        API-->>FE: Novo token de acesso e novo cookie
    end
```

Pontos a reter:

- **Quando o email não existe, o tempo de resposta é o mesmo.** O sistema compara na mesma a palavra-passe com um hash falso, para não revelar se um email está registado.
- **O token de renovação não é guardado em claro.** Na base de dados fica só o hash.
- **Um token reutilizado derruba todas as sessões.** Se alguém apresentar um token já usado, assume-se que foi roubado e apagam-se todas as sessões do utilizador.
- **O pedido de renovação exige `X-Requested-With`.** É a defesa contra CSRF do cookie. Ver [segurança](security.md).

## 2. Finalizar compra: taxas de envio e sessão de pagamento

Há duas chamadas: uma para mostrar as taxas de envio e outra para criar a encomenda e iniciar o pagamento.

```mermaid
sequenceDiagram
    autonumber
    actor U as Cliente
    participant FE as Frontend
    participant API as API
    participant BD as BD
    participant SH as Shippo
    participant ST as Stripe

    U->>FE: Indica a morada de entrega
    FE->>API: POST /api/checkout/shipping-rates
    API->>BD: Lê os artigos do carrinho
    API->>API: Agrupa os artigos em caixas (Small, Medium, Big)
    loop Cada tipo de caixa
        API->>SH: Pede taxas de envio
        SH-->>API: Taxas disponíveis
    end
    API-->>FE: Opções de envio com o preço total
    U->>FE: Escolhe uma taxa

    FE->>API: POST /api/checkout/session com a morada e a taxa
    API->>BD: Bloqueia o carrinho do utilizador
    alt Carrinho vazio ou produto indisponível
        API-->>FE: Erro e o checkout para
    end
    API->>SH: Volta a pedir as taxas e confirma que a escolhida ainda existe
    alt Taxa já não existe ou moeda diferente
        API-->>FE: Erro: opção de envio indisponível
    end
    API->>BD: Verifica o código de desconto, uma vez por cliente
    opt Existe uma encomenda PENDING anterior
        API->>ST: Expira a sessão anterior
        API->>BD: Cancela a encomenda anterior e devolve o stock
    end
    loop Cada artigo do carrinho
        API->>BD: Desce o stock se houver quantidade suficiente
    end
    alt Sem stock para um artigo
        API-->>FE: Erro: stock insuficiente
    end
    API->>BD: Cria a encomenda PENDING com a cópia dos preços e dados

    alt Cliente ainda sem conta na Stripe
        API->>ST: Cria o cliente
    else Cliente já existente
        API->>ST: Atualiza a morada de envio do cliente
    end
    API->>ST: Cria a sessão de Checkout
    ST-->>API: Identificador e endereço da sessão
    API->>BD: Guarda o identificador da sessão na encomenda
    API-->>FE: Endereço da sessão de pagamento
    FE->>ST: Redireciona o browser para a página de pagamento
    Note over U,ST: O cliente paga na Stripe. Os dados do cartão nunca passam pelo VELO_CITI

    opt Erro depois de criar a encomenda
        API->>BD: Cancela a encomenda e devolve o stock
    end
```

Pontos a reter:

- **A taxa de envio é revalidada no servidor.** O frontend envia só o identificador da taxa. O backend pede as taxas outra vez e confirma que essa taxa existe e que está na moeda da loja, por isso o cliente não consegue impor um preço de envio.
- **O stock é reservado logo no início.** Desce antes do pagamento, de forma atómica, e só se houver quantidade suficiente. Dois clientes a comprar o último artigo ao mesmo tempo não o conseguem comprar os dois.
- **O carrinho fica bloqueado** durante a criação da encomenda, para dois checkouts em simultâneo não duplicarem a reserva.
- **A encomenda guarda uma cópia dos dados** (preço, nome, tamanho, cor, imagem), por isso muda nada se o produto mudar depois.
- **O código de desconto só pode ser usado uma vez por cliente**, exceto se a encomenda onde foi usado ainda estiver pendente, tiver falhado, tiver sido cancelada ou tiver sido totalmente reembolsada.
- **Se algo falhar depois de a encomenda existir**, a encomenda é cancelada e o stock volta, para não ficar reservado sem pagamento.

## 3. Webhook da Stripe: confirmação do pagamento

O pagamento é confirmado pela Stripe, não pelo browser. É assim que a encomenda passa a `PAID` mesmo que o cliente feche a página antes de voltar à loja.

```mermaid
sequenceDiagram
    autonumber
    participant ST as Stripe
    participant API as API
    participant BD as BD

    ST->>API: POST /api/webhooks/stripe com o evento e o cabeçalho Stripe-Signature
    API->>API: Verifica a assinatura com o segredo do webhook
    alt Assinatura inválida
        API-->>ST: Rejeitado
    else Evento que não é de checkout
        API-->>ST: 200 Ignorado
    else Evento de checkout
        API->>BD: Procura a encomenda pela sessão
        alt Encomenda não existe ou já não está PENDING
            API-->>ST: 200 Nada a fazer
        else Encomenda PENDING
            alt checkout.session.completed ou async_payment_succeeded
                opt Pagamento liquidado
                    API->>BD: UPDATE estado PENDING para PAID, só se ainda estiver PENDING
                    API->>BD: Guarda imposto, total e data de pagamento
                    API->>BD: Remove do carrinho os artigos comprados e limpa o código de desconto
                end
            else checkout.session.expired
                API->>BD: PENDING para CANCELED e devolve o stock
            else checkout.session.async_payment_failed
                API->>BD: PENDING para FAILED e devolve o stock
            end
            API-->>ST: 200 OK
        end
    end
```

Pontos a reter:

- **A assinatura é sempre verificada.** O endpoint é público porque quem o chama é a Stripe, mas sem uma assinatura válida o pedido é rejeitado.
- **O webhook é seguro de repetir.** A Stripe pode enviar o mesmo evento mais do que uma vez. A mudança de estado é um `UPDATE ... WHERE status = 'PENDING'`: só a primeira execução altera uma linha, por isso não há pagamentos nem eventos duplicados.
- **O imposto e o total vêm da Stripe.** O backend guarda o valor que a Stripe cobrou de facto.
- **O carrinho só é limpo depois de pago.** Quem abandona o pagamento não perde o carrinho.

## 4. Cancelar uma encomenda paga

```mermaid
sequenceDiagram
    autonumber
    actor U as Cliente
    participant API as API
    participant BD as BD
    participant ST as Stripe

    U->>API: POST /api/orders/{id}/cancel
    API->>BD: Procura a encomenda do cliente
    API->>BD: UPDATE estado PAID para CANCELED_REFUNDED, só se ainda estiver PAID
    alt Já não está PAID, por exemplo já em preparação
        API-->>U: Erro: já não pode ser cancelada
    else Cancelada
        API->>BD: Devolve o stock de cada artigo
        opt Total diferente de zero
            API->>ST: Cria o reembolso
            alt Reembolso falhou
                API-->>U: 502 Não foi possível reembolsar, tente de novo
                Note over API,BD: A transação é revertida
            else Reembolso aceite
                API-->>U: Encomenda cancelada
            end
        end
    end
```

Se o reembolso falhar, a transação é revertida: a encomenda volta a `PAID` e o stock não muda. O cliente pode tentar outra vez.

## 5. Tratamento da encomenda: etiquetas e envios

No painel, a logística só pode passar uma encomenda de `PAID` a `PROCESSING`. Os estados seguintes vêm das atualizações dos envios. Na demonstração, o agendador faz tudo isto sozinho (um minuto depois do pagamento) nas encomendas que ninguém tratou à mão.

```mermaid
sequenceDiagram
    autonumber
    actor L as Logística
    participant API as API
    participant BD as BD
    participant SH as Shippo

    L->>API: PUT /api/admin/orders/{id}/status para PROCESSING
    API->>BD: UPDATE estado PAID para PROCESSING, só se ainda estiver PAID
    API->>API: Agrupa os artigos em caixas
    loop Cada caixa
        API->>SH: Pede taxas de envio
        SH-->>API: Taxas
        API->>API: Escolhe a taxa que o cliente pagou, mesma transportadora e serviço
        API->>SH: Compra a etiqueta
        SH-->>API: Número de rastreio
        API->>BD: Guarda o envio e o evento de rastreio PRE_TRANSIT
    end
    API->>BD: Regista a ação no registo de auditoria

    L->>API: PUT /api/admin/orders/{id}/shipments/{id}/status para IN_TRANSIT
    API->>BD: Guarda o evento de rastreio
    API->>BD: Encomenda PROCESSING para SHIPPED
    L->>API: Mesma chamada com o estado DELIVERED
    API->>BD: Quando todos os envios estão entregues, encomenda SHIPPED para DELIVERED
```

Pontos a reter:

- **Uma encomenda pode ter vários envios**, um por caixa. A encomenda só passa a `DELIVERED` quando todos os envios foram entregues.
- **A etiqueta usa a mesma taxa que o cliente escolheu** no checkout (transportadora e serviço). Se essa taxa já não existir, não se compra etiqueta.
- **A encomenda passa a `SHIPPED`** quando um dos envios entra em trânsito.

## 6. Devolução: do pedido ao reembolso

```mermaid
sequenceDiagram
    autonumber
    actor U as Cliente
    actor S as Suporte
    participant API as API
    participant BD as BD
    participant ST as Stripe

    U->>API: POST /api/orders/{id}/returns com artigos, quantidades e motivo
    API->>BD: Procura a encomenda DELIVERED do cliente
    API->>BD: Lê a data de entrega
    alt Passaram mais de 14 dias, artigo repetido ou quantidade acima do disponível
        API-->>U: Erro: pedido recusado, com o motivo
    else Pedido válido
        API->>BD: UPDATE estado DELIVERED para RETURN_REQUESTED
        API->>BD: Cria a devolução REQUESTED e as suas linhas
        API-->>U: Devolução criada
        U->>API: GET /api/orders/{id}/returns/{id}/slip
        API-->>U: Guia de devolução em PDF
    end

    S->>API: POST /api/admin/returns/{id}/approve ou reject
    alt Rejeitar, com motivo
        API->>BD: Devolução REJECTED
        API->>BD: Encomenda RETURN_REQUESTED para DELIVERED
    else Aprovar
        API->>BD: Devolução APPROVED
    end

    Note over U,S: O cliente envia os artigos e a loja recebe-os

    S->>API: POST /api/admin/returns/{id}/receive
    API->>BD: Devolução RECEIVED
    API->>BD: Devolve ao stock os artigos recebidos

    S->>API: POST /api/admin/returns/{id}/refund
    API->>BD: Calcula o valor a reembolsar
    API->>ST: Cria o reembolso
    alt Reembolso falhou
        API-->>S: 502 Não foi possível reembolsar, tente de novo
        Note over API,BD: A transação é revertida
    else Reembolso aceite
        API->>BD: Devolução REFUNDED com o valor e o id do reembolso
        alt Todos os artigos devolvidos
            API->>BD: Encomenda RETURN_REQUESTED para REFUNDED
        else Devolução parcial
            API->>BD: Encomenda RETURN_REQUESTED para DELIVERED
        end
        API->>BD: Regista a ação no registo de auditoria
    end
```

Pontos a reter:

- **A devolução tem prazo de 14 dias** a contar da data em que a encomenda ficou `DELIVERED`. Se o motivo for `OTHER`, o cliente tem de escrever um comentário.
- **Pode devolver-se só parte da encomenda.** Cada artigo tem um limite: o que foi comprado menos o que já foi devolvido noutras devoluções.
- **O stock volta quando a loja recebe os artigos**, não quando o reembolso é feito.
- **O valor do reembolso é calculado pelo sistema.** Se foram devolvidos todos os artigos, reembolsa-se o que falta reembolsar da encomenda. Se foi parcial, é o valor líquido dos artigos devolvidos (com os descontos aplicados) mais a parte do envio proporcional ao peso devolvido, ajustado ao total que a Stripe cobrou (que inclui o imposto), e nunca acima do que resta por reembolsar.
- **Cada decisão da equipa fica no registo de auditoria** e marca a devolução como tratada à mão, para o agendador de simulação deixar de mexer nela.

## Relação com os outros documentos

- Os estados que aparecem nestes fluxos estão em [ciclo de vida da encomenda](class-diagram.md#ciclo-de-vida-da-encomenda) e [da devolução](class-diagram.md#ciclo-de-vida-da-devolução).
- O que cada fluxo exige está em [casos de uso](use-cases.md) e em [requisitos](requirements.md).
- As peças externas (Stripe, Shippo) estão na [arquitetura](architecture.md).
