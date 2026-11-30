# VELO_CITI

[![Backend CI](https://github.com/xXD4rkSoulXx/Base-Ecommerce-Spring-React/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/xXD4rkSoulXx/Base-Ecommerce-Spring-React/actions/workflows/backend-ci.yml)
[![Frontend CI](https://github.com/xXD4rkSoulXx/Base-Ecommerce-Spring-React/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/xXD4rkSoulXx/Base-Ecommerce-Spring-React/actions/workflows/frontend-ci.yml)

Loja online de roupa urbana, completa e funcional: catálogo, carrinho, pagamento, envio, devoluções e um painel de administração com permissões por papel. É um projeto de portefólio, desenvolvido de ponta a ponta por uma só pessoa, com backend em Spring Boot e frontend em React.

**Demonstração: [velo-citi.vercel.app](https://velo-citi.vercel.app/)**

> **O primeiro carregamento pode demorar.** O backend corre num plano gratuito e adormece quando não é usado. Se a loja demorar a mostrar produtos, espera alguns segundos: o site mostra um aviso de arranque e depois funciona normalmente. Em casos raros o backend pode estar desligado; nesse caso, tenta mais tarde.

## Experimentar

**Comprar como cliente.** Cria uma conta, adiciona um artigo ao carrinho e avança para o pagamento. O pagamento é feito na página da Stripe, **em modo de teste: nenhum dinheiro é cobrado**. Usa um destes cartões, com qualquer data de validade futura, qualquer CVC de 3 dígitos e qualquer código postal:

| Cartão | Resultado |
|---|---|
| `4242 4242 4242 4242` | Pagamento aceite |
| `4000 0000 0000 0002` | Cartão recusado |
| `4000 0000 0000 9995` | Recusado por saldo insuficiente |
| `4000 0025 0000 3155` | Pede autenticação (3D Secure) |

**Ver o painel de administração.** Na página de login, escolhe **"Try the admin demo"**. Abre o painel com dados simulados, sem precisares de conta nem de backend, e podes explorar produtos, encomendas, devoluções, equipa e auditoria.

**Ver uma encomenda andar.** Depois de pagares, a simulação faz a encomenda avançar sozinha pelos estados (processamento, envio, entrega) e permite testar a devolução. Os avanços demoram alguns minutos e **só acontecem enquanto há visitas** à loja (as tarefas agendadas param quando não há tráfego, para poupar recursos do plano gratuito).

## O que tem

- **Loja:** catálogo com filtros e pesquisa, artigos com variantes de cor e tamanho, avaliações, favoritos e carrinho (que também funciona sem conta e se junta à conta no login).
- **Compra:** códigos promocionais, tarifas de envio reais, pagamento pela Stripe, cancelamento e devoluções.
- **Conta:** perfil, histórico de encomendas e acompanhamento do envio.
- **Administração:** painel, produtos, stock, encomendas, devoluções, avaliações, clientes, descontos, equipa e registo de auditoria, tudo protegido por permissões por papel.
- **Segurança:** sessões com rotação de tokens, cookies `HttpOnly`, proteção CSRF e verificação da assinatura do webhook de pagamentos.

## Tecnologias

| | |
|---|---|
| **Backend** | Java 25, Spring Boot 4.1, Spring Security (servidor de recursos JWT), Spring Data JPA, Flyway, Lombok |
| **Base de dados** | PostgreSQL (Neon) |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form |
| **Serviços externos** | Stripe (pagamentos), Shippo (envios), Cloudinary (imagens) |
| **Testes** | JUnit 5, Mockito, Testcontainers, Vitest, Testing Library, MSW |
| **Infraestrutura** | Vercel (frontend), Railway (backend), GitHub Actions (integração contínua) |

## Documentação

Todo o raciocínio do projeto está em [`docs/`](docs/):

| Documento | O que explica |
|---|---|
| [Visão](docs/vision.md) | O problema, o âmbito e o que fica de fora |
| [Requisitos](docs/requirements.md) | Requisitos funcionais e não funcionais |
| [Histórias de utilizador](docs/user-stories.md) | O que cada pessoa precisa de fazer |
| [Casos de uso](docs/use-cases.md) | Os fluxos, passo a passo |
| [Arquitetura](docs/architecture.md) | Como as peças se ligam e onde corre cada uma |
| [Decisões de arquitetura](docs/architecture-decisions.md) | O porquê das escolhas e as alternativas |
| [Modelo de dados](docs/data-model.md) | Tabelas e relações |
| [Diagrama de classes](docs/class-diagram.md) | Estrutura do código |
| [Diagramas de sequência](docs/sequence-diagrams.md) | Os fluxos principais ao longo do tempo |
| [Segurança](docs/security.md) | Ameaças, proteções e limitações |
| [Estratégia de testes](docs/testing-strategy.md) | O que se testa, como e porquê |
| [Protótipos](docs/prototypes.md) | O desenho inicial e o que mudou |

A especificação da API está em [`docs/openapi.json`](docs/openapi.json).

## Correr localmente

### Pré-requisitos

- **JDK 25** e **Node.js 22**
- Uma base de dados **PostgreSQL**
- Chaves de **teste** da [Stripe](https://dashboard.stripe.com/test/apikeys) e da [Shippo](https://apps.goshippo.com/settings/api)
- **Docker**, apenas para correr os testes de integração
- Opcional: a [Stripe CLI](https://docs.stripe.com/stripe-cli), para receber o webhook em local

### Backend

1. Cria o ficheiro `backend/.env` com os valores seguintes (substitui pelos teus):

   ```properties
   DB_URL=jdbc:postgresql://localhost:5432/velociti
   DB_USERNAME=postgres
   DB_PASSWORD=a-tua-palavra-passe

   FRONTEND_URL=http://localhost:5173
   BACKEND_URL=http://localhost:8080
   CORS_ALLOWED_ORIGINS=http://localhost:5173

   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   STRIPE_CURRENCY=usd

   SHIPPO_API_KEY=shippo_test_...
   SHIPPO_BASE_URL=https://api.goshippo.com
   ```

2. Arranca a aplicação:

   ```
   cd backend
   mvnw spring-boot:run
   ```

   Em macOS e Linux usa `./mvnw`. No PowerShell, `.\mvnw`.

A base de dados tem de existir (vazia): o esquema é criado pelas migrações Flyway no primeiro arranque. Em desenvolvimento, as chaves JWT são geradas automaticamente na pasta `backend/keys/` (que o Git ignora) e as imagens ficam guardadas em disco, por isso não precisas de Cloudinary. A API fica em `http://localhost:8080` e a documentação interativa em `http://localhost:8080/swagger-ui/index.html`.

**Webhook da Stripe em local.** Para a encomenda passar a "paga" depois do pagamento de teste, copia o segredo `whsec_...` que a CLI mostrar para o `STRIPE_WEBHOOK_SECRET`:

```
stripe listen --all-snapshot --forward-to localhost:8080/api/webhooks/stripe
```

**Simulação opcional.** Para ver as encomendas e as devoluções avançarem sozinhas, acrescenta `SIMULATION_ENABLED=true` ao `.env`.

### Frontend

```
cd frontend
npm ci
```

Cria o ficheiro `frontend/.env` com o endereço do backend e arranca:

```properties
VITE_API_URL=http://localhost:8080
```

```
npm run dev
```

A loja abre em `http://localhost:5173`.

### Tornar-te administrador

O registo cria sempre clientes. Para teres acesso ao painel, regista-te na loja e depois promove a tua conta diretamente na base de dados:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'o-teu-email@exemplo.com';
```

A partir daí, o administrador promove a restante equipa pelo próprio painel.

## Dados de demonstração

Uma loja vazia diz pouco, por isso o repositório inclui um programa que **enche o catálogo** com 100 produtos, cada um com variantes de cor e tamanho, stock e imagens de exemplo. As imagens são **geradas por código** (silhuetas de cada tipo de peça em várias cores), não são fotografias reais.

O programa fala com a API, por isso o backend tem de estar a correr e a conta de administrador de cima tem de existir. Na raiz do projeto:

```
set SEED_API_URL=http://localhost:8080
set SEED_ADMIN_EMAIL=o-teu-email@exemplo.com
set SEED_ADMIN_PASSWORD=a-tua-palavra-passe
node scripts/seed-catalog/seed.mjs
```

(No macOS e Linux, usa `export` em vez de `set`.)

| Opção | Efeito |
|---|---|
| `--dry-run` | Mostra o que faria, sem criar nada |
| `--preview` | Gera as imagens numa pasta `preview/`, para as veres |
| `--limit=10` | Cria só os primeiros 10 produtos |
| `--stock=25` | Define o stock inicial de cada variante (25 por omissão) |
| `--skip-images` | Cria os produtos sem imagens |

## Testes

```
cd backend
mvnw verify

cd frontend
npm run test:run
```

O backend precisa do Docker aberto, porque os testes de persistência correm contra um PostgreSQL verdadeiro. Há **2834 testes** (978 unitários e de controladores e 203 de integração no backend, 1653 no frontend), e a integração contínua corre-os em cada push. O critério é testar onde há lógica ou risco, não perseguir uma percentagem de cobertura. Os detalhes estão na [estratégia de testes](docs/testing-strategy.md).

## Limitações conhecidas

É um projeto de demonstração e assume isso:

- **Modo de teste.** A Stripe e a Shippo correm com chaves de teste: não há pagamentos nem etiquetas reais.
- **Planos gratuitos.** O backend e a base de dados adormecem quando não são usados, e as tarefas agendadas só trabalham quando há visitas.
- **Sem emails.** A loja não envia confirmações nem notificações, e não há recuperação de palavra-passe.
- **Sem limite de tentativas no login.** A lista completa de limitações de segurança está em [segurança](docs/security.md).
- **Uma moeda e um idioma.** A interface está em inglês.

## Licença

Free to read and learn from. Commercial use is not allowed (PolyForm Noncommercial 1.0.0). Ver [LICENSE.md](LICENSE.md).

## Autor

**Diogo Vieira**, desenvolvimento individual: [GitHub](https://github.com/xXD4rkSoulXx)
