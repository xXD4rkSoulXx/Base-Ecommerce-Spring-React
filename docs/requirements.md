# Requisitos

Este documento diz **o que o VELO_CITI tem de fazer** (requisitos funcionais) e **que qualidades tem de cumprir** (requisitos não funcionais). Cada requisito tem um identificador, para se poder seguir da necessidade à funcionalidade e ao código.

## O que mostra e porquê

- Os **requisitos funcionais** (`RF`) descrevem comportamentos: "o sistema permite...".
- Os **requisitos não funcionais** (`RNF`) descrevem qualidades: segurança, integridade, robustez, eficiência.
- Só se incluem requisitos que o sistema **cumpre de facto** e que se podem confirmar no código, nos testes ou na configuração. Não há metas sem prova, como "99,9 % de disponibilidade": num plano gratuito, o sistema pode estar desligado e este documento não promete o contrário.

## Rastreabilidade

Cada requisito aponta para os casos de uso (`UC`, em [casos de uso](use-cases.md)) e para as user stories (`US`, em [user stories](user-stories.md)) que o originam. Assim, uma pergunta como "porque é que existe isto?" tem resposta: a user story pede, o requisito formaliza, o caso de uso descreve quem o faz.

```mermaid
flowchart LR
    US[User story<br/>US] --> RF[Requisito<br/>RF e RNF]
    RF --> UC[Caso de uso<br/>UC]
    UC --> SEQ[Diagrama de sequência]
    RF --> CODE[Código e testes]
```

## Requisitos funcionais

### Conta e sessão

| ID | Requisito | Caso de uso | User story |
|---|---|---|---|
| RF01 | O sistema permite registar uma conta com email, palavra-passe, nome e apelido. O email é único e a palavra-passe tem de ter entre 8 e 72 caracteres, com maiúscula, minúscula e número. | UC01 | US01 |
| RF02 | O sistema autentica o utilizador com email e palavra-passe e devolve um token de acesso e um token de renovação. | UC02 | US02 |
| RF03 | O sistema renova a sessão sem pedir as credenciais outra vez, enquanto o token de renovação for válido. | UC02 | US02 |
| RF04 | O sistema termina a sessão neste dispositivo ou em todos os dispositivos. | UC03 | US03 |
| RF05 | O sistema permite alterar a palavra-passe. Exige a palavra-passe atual, exige que a nova seja diferente e termina todas as sessões. | UC04 | US04 |
| RF06 | O sistema permite consultar e editar os dados do perfil. | UC05 | US05 |

### Catálogo

| ID | Requisito | Caso de uso | User story |
|---|---|---|---|
| RF07 | O sistema lista os produtos ativos, com filtro por categoria, ordenação e paginação (no máximo 50 por página). | UC06 | US06 |
| RF08 | O sistema pesquisa produtos por texto. | UC06 | US07 |
| RF09 | O sistema mostra listas especiais: destaques, promoções, mais vendidos e melhor avaliados. | UC06 | US06 |
| RF10 | O sistema mostra o detalhe de um produto com as suas variantes (tamanho e cor), preço, desconto, stock, imagens e produtos relacionados. | UC07 | US08 |
| RF11 | O sistema mostra as reviews de um produto, paginadas. As reviews ocultas pela equipa não aparecem. | UC07 | US09 |

### Carrinho e lista de desejos

| ID | Requisito | Caso de uso | User story |
|---|---|---|---|
| RF12 | O sistema permite adicionar, alterar a quantidade, remover e esvaziar o carrinho. Cada artigo tem no máximo 10 unidades e o carrinho tem no máximo 20 linhas. | UC08 | US10 |
| RF13 | O sistema funde o carrinho e a lista de desejos de um visitante com os da conta quando este inicia sessão. | UC02, UC08 | US02, US10 |
| RF14 | O sistema permite aplicar e remover um código de desconto no carrinho. Cada cliente só pode usar cada código uma vez. | UC08 | US11 |
| RF15 | O sistema permite adicionar e remover produtos da lista de desejos. | UC09 | US12 |

### Compra

| ID | Requisito | Caso de uso | User story |
|---|---|---|---|
| RF16 | O sistema calcula as taxas de envio para a morada indicada, agrupando os artigos em caixas pelo peso e pelas dimensões e pedindo as taxas à Shippo. | UC10 | US13 |
| RF17 | O sistema cria a encomenda com uma cópia dos preços e dados dos artigos e reserva o stock, recusando a compra se algum artigo não tiver stock suficiente. | UC10 | US14 |
| RF18 | O sistema redireciona o cliente para a página de pagamento da Stripe. | UC10 | US14 |
| RF19 | O sistema confirma o pagamento através do webhook da Stripe, passa a encomenda a paga e limpa do carrinho os artigos comprados. | UC10 | US14 |
| RF20 | O sistema cancela as encomendas cujo pagamento não se concluiu: sessão expirada (10 minutos), nova compra a substituir a anterior ou pagamento falhado. Nestes casos devolve o stock. | UC10 | US14 |

### Encomendas e devoluções do cliente

| ID | Requisito | Caso de uso | User story |
|---|---|---|---|
| RF21 | O sistema permite ao cliente consultar as suas encomendas, o seu estado e o rastreio dos envios. | UC11 | US15 |
| RF22 | O sistema permite ao cliente cancelar uma encomenda paga enquanto não começou a ser preparada. Devolve o stock e reembolsa o valor pago. | UC12 | US16 |
| RF23 | O sistema permite pedir a devolução de artigos de uma encomenda entregue, até 14 dias depois da entrega, indicando o motivo. Permite devoluções parciais e limita cada artigo ao que ainda não foi devolvido. | UC13 | US17 |
| RF24 | O sistema gera a guia de devolução em PDF. | UC13 | US17 |
| RF25 | O sistema permite avaliar um produto, de 1 a 5, apenas a quem o comprou e uma vez por produto. | UC14 | US18 |

### Administração

| ID | Requisito | Caso de uso | User story |
|---|---|---|---|
| RF26 | O sistema apresenta no painel as métricas do negócio: vendas, encomendas por estado, vendas por categoria, encomendas recentes, produtos mais vendidos, códigos de desconto mais usados, pendentes, stock baixo, clientes, reviews e atividade recente. | UC20 | US19 |
| RF27 | O sistema permite criar, editar, arquivar e restaurar produtos e variantes. | UC21 | US20 |
| RF28 | O sistema permite enviar imagens das variantes (JPEG, PNG ou WebP, até 5 MB), escolher a capa do produto e da variante e apagar imagens. As imagens são redimensionadas e otimizadas. | UC21 | US20 |
| RF29 | O sistema permite consultar o stock e defini-lo ou ajustá-lo por variante. | UC22 | US21 |
| RF30 | O sistema permite passar uma encomenda paga a em preparação, o que compra as etiquetas de envio, uma por caixa. | UC23 | US22 |
| RF31 | O sistema permite atualizar o estado de cada envio. A encomenda passa a enviada quando um envio entra em trânsito e a entregue quando todos foram entregues. | UC23 | US22 |
| RF32 | O sistema gera a guia de envio em PDF. | UC23 | US22 |
| RF33 | O sistema permite à equipa aprovar, rejeitar (com motivo), receber e reembolsar devoluções. Ao receber, devolve o stock. Ao reembolsar, calcula o valor e reembolsa na Stripe. | UC24 | US23 |
| RF34 | O sistema permite criar, editar, ativar e desativar códigos de desconto. | UC25 | US24 |
| RF35 | O sistema permite consultar a lista de clientes e o detalhe de cada um, com as suas encomendas. | UC26 | US25 |
| RF36 | O sistema permite ocultar e voltar a mostrar reviews. | UC27 | US26 |
| RF37 | O sistema permite ver a equipa e atribuir cargos. Não permite alterar o próprio cargo. | UC28 | US27 |
| RF38 | O sistema regista as ações da equipa (quem, o quê e quando) e permite consultá-las. | UC29 | US28 |
| RF39 | O sistema limita cada funcionalidade de administração às permissões do cargo do utilizador, e o frontend esconde o que o cargo não pode usar. | UC20 a UC29 | US29 |

### Demonstração

| ID | Requisito | Caso de uso | User story |
|---|---|---|---|
| RF40 | O sistema pode simular a logística e o tratamento das devoluções, fazendo avançar as encomendas e as devoluções sozinhas. Está desligado por omissão e liga-se por configuração. | UC23, UC24 | US30 |
| RF41 | O frontend tem um modo de demonstração do painel que funciona sem backend, com dados simulados. | UC20 a UC29 | US30 |

## Requisitos não funcionais

A coluna "Onde se vê" aponta para o código ou documento onde o requisito está cumprido.

### Segurança

| ID | Requisito | Onde se vê |
|---|---|---|
| RNF01 | As palavras-passe são guardadas com hash BCrypt. Os tokens de renovação são guardados só como hash. | `PasswordConfig`, `RefreshTokenService` |
| RNF02 | O token de acesso (JWT) dura 15 minutos. O token de renovação dura 30 dias, é trocado a cada utilização e a reutilização de um token já usado revoga todas as sessões do utilizador. | `Constants`, `RefreshTokenService.rotate` |
| RNF03 | O token de renovação vai num cookie `HttpOnly`, com `Secure` e `SameSite=None` em produção e restrito ao caminho `/api/auth`. O pedido de renovação exige o cabeçalho `X-Requested-With`, como defesa contra CSRF. | `AuthenticationController`, `RefreshRequestHeaderFilter` |
| RNF04 | A API não guarda sessão no servidor (`STATELESS`). Cada endpoint de administração verifica a permissão no servidor com `@PreAuthorize`. | `SecurityConfig`, controladores `admin/` |
| RNF05 | O webhook da Stripe só aceita pedidos com assinatura válida. | `StripeApiClient.parseCheckoutEvent` |
| RNF06 | O sistema nunca recebe nem guarda dados de cartão. O pagamento é feito na página da Stripe. | Arquitetura |
| RNF07 | O início de sessão não revela se um email está registado: compara a palavra-passe com um hash falso quando o email não existe. | `AuthenticationService.login` |
| RNF08 | Segredos e endereços são lidos de variáveis de ambiente, nunca do código. | `application.yml` |

### Integridade dos dados

| ID | Requisito | Onde se vê |
|---|---|---|
| RNF09 | As mudanças de estado das encomendas são atómicas (`UPDATE ... WHERE status = <esperado>`), por isso pedidos repetidos ou em simultâneo, como um webhook reenviado, não duplicam efeitos. | `OrderStatusEventService` |
| RNF10 | O stock desce com uma atualização condicional (`stock >= quantidade`), por isso dois clientes não conseguem comprar a mesma unidade. O carrinho fica bloqueado durante a criação da encomenda. | `ProductSkuRepository.decrementStock`, `OrderService` |
| RNF11 | A base de dados garante unicidade, chaves estrangeiras e valores permitidos nos enumerados (restrições `CHECK`), mesmo que o código falhe. | `V1__init_schema.sql` |
| RNF12 | Os valores monetários usam `numeric(12,2)`, nunca vírgula flutuante. | `V1__init_schema.sql` |
| RNF13 | O esquema da base de dados é versionado pelo Flyway e o Hibernate só o valida (`ddl-auto: validate`). | `application.yml` |
| RNF14 | A encomenda guarda uma cópia do preço, nome, tamanho, cor, imagem e dimensões dos artigos, para não mudar se o produto mudar. | `OrderItem` |

### Validação e robustez

| ID | Requisito | Onde se vê |
|---|---|---|
| RNF15 | Os pedidos são validados à entrada (Bean Validation): formato do email, tamanhos máximos, intervalos (classificações de 1 a 5, descontos de 1 a 100) e palavra-passe forte. | `dto/request` |
| RNF16 | As imagens enviadas são limitadas a 5 MB e 40 milhões de píxeis, aceitam só JPEG, PNG e WebP, e são redimensionadas para 1200 px de largura. | `ImageOptimizer`, `Constants` |
| RNF17 | As chamadas às integrações têm tempo limite (Shippo 5 s de ligação e 15 s de leitura, Cloudinary 5 s e 30 s). Se um reembolso falhar, a transação é revertida e o utilizador pode tentar outra vez. | `Constants`, `OrderService`, `AdminReturnService` |
| RNF18 | A API devolve erros num formato consistente, com o código HTTP adequado, tratados num único sítio. | `GlobalExceptionHandler` |

### Eficiência

| ID | Requisito | Onde se vê |
|---|---|---|
| RNF19 | O backend corre com pouca memória: 300 MB de heap, coletor `SerialGC` e no máximo 5 ligações à base de dados. | `Dockerfile`, `application-prod.yml` |
| RNF20 | As tarefas agendadas só trabalham quando houve pedidos nos últimos 5 minutos, para não manterem a infraestrutura acordada sem uso. | `RequestActivityFilter` |
| RNF21 | O frontend divide o código por rota (carregamento sob procura), para a loja carregar só o que usa. | `routes/index.tsx` |

### Qualidade e operação

| ID | Requisito | Onde se vê |
|---|---|---|
| RNF22 | O backend e o frontend têm testes automáticos, e a integração contínua corre o build e os testes em cada push e pull request. | `.github/workflows`, [estratégia de testes](testing-strategy.md) |
| RNF23 | Os tipos TypeScript do frontend são gerados a partir da especificação OpenAPI do backend, para os dois lados não divergirem. | `docs/openapi.json`, `npm run api:types` |
| RNF24 | A aplicação é implantada na nuvem: frontend na Vercel, backend em Docker no Railway e base de dados no Neon. | [Arquitetura](architecture.md) |

### Notas

- **O stock negativo é impedido pelo código, não pela base de dados.** A atualização condicional (RNF10) garante que o stock não desce abaixo de zero, mas a tabela `product_skus` não tem uma restrição `CHECK (stock >= 0)`. É uma salvaguarda que o código cumpre e que se pode reforçar na base de dados.
- **Sobre desempenho e disponibilidade:** não há requisitos com números (tempos de resposta, utilizadores em simultâneo, disponibilidade), porque não foram medidos. O sistema corre em planos gratuitos, que podem adormecer e arrancar devagar. Ver [arquitetura](architecture.md).

## Fora do âmbito

O que **não** está nos requisitos (recuperação de palavra-passe, emails, várias moedas, pagamentos reais) está listado em [visão](vision.md#42-fora-do-âmbito).

## Resumo

| | Quantidade |
|---|---|
| Requisitos funcionais | 41 |
| Requisitos não funcionais | 24 |
