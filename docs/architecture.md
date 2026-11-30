# Arquitetura

Este documento descreve **onde o VELO_CITI corre** e **como as peças se ligam**: o frontend, o backend, a base de dados e os serviços externos. As fontes são `frontend/vercel.json`, `backend/Dockerfile`, `backend/src/main/resources/application*.yml` e o código das integrações.

Para a organização interna do backend (controller, service, repository...) ver as [camadas do código](class-diagram.md#camadas-do-código).

## O que mostra e porquê

O diagrama de arquitetura responde a: **que sistemas existem, quem fala com quem e através de que canal?** É a visão de implantação, que mostra o que o código sozinho não mostra: onde cada parte corre e que contas externas são necessárias.

## Visão geral

```mermaid
flowchart LR
    U([Browser do utilizador])

    subgraph Vercel
        FE[Frontend<br/>React + Vite + TypeScript<br/>ficheiros estáticos]
        PX{{Reescrita /api/*}}
    end

    subgraph Railway
        BE[Backend<br/>Spring Boot 4 · Java 25<br/>contentor Docker]
    end

    subgraph Neon
        DB[(PostgreSQL)]
    end

    subgraph Serviços externos
        ST[Stripe<br/>pagamentos e reembolsos]
        SH[Shippo<br/>taxas e etiquetas de envio]
        CL[Cloudinary<br/>imagens dos produtos]
    end

    U -->|HTTPS| FE
    U -->|HTTPS /api/...| PX
    PX -->|proxy| BE
    BE -->|JDBC| DB
    BE -->|API| ST
    BE -->|API| SH
    BE -->|API| CL
    ST -->|webhook POST /api/webhooks/stripe| BE
    U -.->|redirecionado para o pagamento| ST
```

Leitura do diagrama:

- O utilizador só fala com o domínio da Vercel. Os ficheiros estáticos vêm da Vercel e os pedidos a `/api/*` são **reencaminhados** (proxy) para o backend no Railway.
- O backend é a única peça que fala com a base de dados e com os serviços externos. O frontend nunca vê as chaves da Stripe, da Shippo nem da Cloudinary.
- A linha a tracejado é o pagamento: o backend cria uma sessão de Checkout na Stripe e o browser é redirecionado para a página de pagamento da Stripe. Os dados do cartão nunca passam pelo VELO_CITI.
- A Stripe confirma o resultado ao backend por **webhook**. É um pedido iniciado pela Stripe, por isso o endpoint é público (`POST /api/webhooks/stripe`) e protegido pela verificação da assinatura (`webhook-secret`).

## Componentes

| Componente | Tecnologia | Onde corre | Função |
|---|---|---|---|
| Frontend | React, Vite, TypeScript | Vercel | Loja e painel de administração (`/admin`) |
| Backend | Spring Boot 4.1, Java 25 | Railway (Docker) | API REST, regras de negócio, integrações |
| Base de dados | PostgreSQL | Neon | Dados da loja. O esquema é criado pelo Flyway (`V1__init_schema.sql`) |
| Pagamentos | Stripe | Stripe | Sessões de Checkout, webhook, reembolsos, expirar sessões |
| Envios | Shippo | Shippo | Taxas de envio no checkout e compra de etiquetas |
| Imagens | Cloudinary | Cloudinary | Armazenamento das imagens dos produtos (em desenvolvimento guarda-se em disco local) |
| Integração contínua | GitHub Actions | GitHub | Corre o build e os testes do backend e do frontend em cada push e pull request |

## Porque é que existe o proxy da Vercel

A Vercel reescreve `/api/:path*` para o backend (`vercel.json`) e devolve `index.html` para qualquer outro caminho, para o React Router tratar a navegação.

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://velo-citi-api.up.railway.app/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Daqui vêm duas vantagens:

- **Uma só origem.** Para o browser, o frontend e a API estão no mesmo domínio. O cookie do refresh token é do mesmo site e não são precisas regras de CORS no uso normal.
- **Um só endereço público.** O endereço do Railway fica escondido atrás do domínio da Vercel.

A decisão está também explicada em [decisões de arquitetura](architecture-decisions.md).

## Configuração por variáveis de ambiente

Nada de segredos ou URLs está no código. O backend lê tudo de variáveis de ambiente (`application.yml`):

| Grupo | Variáveis | Para quê |
|---|---|---|
| Base de dados | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Ligação ao Neon |
| JWT | `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY` | Assinar e validar os tokens |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY` | Pagamentos e verificação do webhook |
| Shippo | `SHIPPO_API_KEY`, `SHIPPO_BASE_URL` | Taxas e etiquetas |
| Cloudinary | `CLOUDINARY_API_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Imagens |
| URLs | `FRONTEND_URL`, `BACKEND_URL`, `CORS_ALLOWED_ORIGINS` | Redirecionamentos e CORS |
| Simulação | `SIMULATION_ENABLED` | Liga os agendadores da demonstração (desligado por omissão) |

Em produção a API de documentação (Swagger) está desligada (`springdoc.api-docs.enabled: false`). A especificação está no repositório em `docs/openapi.json`.

## Tarefas agendadas

O backend tem três tarefas agendadas (`@Scheduled`):

| Tarefa | Frequência | O que faz |
|---|---|---|
| `OrderExpirationScheduler` | 60 s | Expira na Stripe as sessões de encomendas `PENDING` com mais de 10 minutos |
| `OrderFulfillmentScheduler` | 30 s | Simula a logística: faz avançar encomendas e envios |
| `ReturnApprovalScheduler` | 30 s | Simula o tratamento das devoluções |

As duas últimas só existem se `SIMULATION_ENABLED=true`: servem a demonstração, para o avaliador ver uma encomenda andar pelos estados sem ninguém a tratar dela.

**As três só trabalham quando há tráfego.** Cada uma começa por perguntar ao `RequestActivityFilter` se houve algum pedido HTTP nos últimos 5 minutos e, se não houve, não faz nada. O motivo é o plano gratuito: sem esta regra, as tarefas manteriam o backend e a base de dados acordados sem ninguém a usar a loja, e gastariam recursos desnecessariamente. A consequência é que, se ninguém visitar a loja, as sessões de pagamento não expiram e as encomendas simuladas não avançam até alguém voltar. Quando alguém volta, as tarefas retomam o que ficou por fazer.

## Notas sobre o plano gratuito

O projeto corre em planos gratuitos, e isso tem consequências que se devem conhecer:

- **O backend pode estar desligado ou a arrancar.** O primeiro pedido depois de um período sem uso pode demorar a responder. O frontend mostra um aviso de arranque lento.
- **O backend está afinado para pouca memória.** O contentor corre com `-Xmx300m`, `-XX:+UseSerialGC` e `-XX:TieredStopAtLevel=1`, e a ligação à base de dados usa no máximo 5 conexões (`maximum-pool-size: 5`, `minimum-idle: 0`).
- **A base de dados no Neon também adormece** quando não é usada, o que se soma ao arranque lento.
- **As imagens são geradas por código.** Os produtos de demonstração usam imagens-exemplo, não fotografia real.
- **Os serviços externos estão em modo de teste.** A Stripe corre com chaves de teste, por isso não há dinheiro real. Os cartões de teste estão no [README](../README.md).

## Tempos limite nas integrações

As chamadas externas têm tempos limite definidos em `Constants`, para um serviço lento não deixar o backend preso:

| Serviço | Ligação | Leitura |
|---|---|---|
| Shippo | 5 s | 15 s |
| Cloudinary | 5 s | 30 s |

## Relação com os outros documentos

- Os fluxos que atravessam estas peças (checkout, webhook, devolução) estão em [diagramas de sequência](sequence-diagrams.md).
- O que fica guardado na base de dados está em [modelo de dados](data-model.md).
- As regras de acesso estão em [casos de uso](use-cases.md) e em [segurança](security.md).
