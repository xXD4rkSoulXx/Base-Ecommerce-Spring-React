# Segurança

Este documento descreve **como o VELO_CITI protege os utilizadores e os dados**: quem pode entrar, o que cada pessoa pode fazer, como se defende a sessão e onde ficam os limites. Tudo o que aqui está foi confirmado no código (`SecurityConfig`, `AuthenticationService`, `RefreshTokenService`, `StripeApiClient`, `application*.yml`) e está coberto por testes, indicados no fim.

Para o **porquê** das escolhas principais (tokens, permissões, proxy) ver [decisões de arquitetura](architecture-decisions.md). Para onde cada peça corre ver [arquitetura](architecture.md).

## Resumo: ameaças e proteções

| Ameaça | Proteção | Onde |
|---|---|---|
| Adivinhar palavras-passe | Palavra-passe forte e guardada com BCrypt | `StrongPassword`, `PasswordEncoder` |
| Descobrir que emails têm conta (no login) | Mesma resposta e mesmo tempo, exista ou não a conta | `AuthenticationService.login` |
| Roubar o token de sessão com um script na página (XSS) | O refresh token está num cookie `HttpOnly`; o access token só existe em memória e dura 15 minutos | Cookie do refresh, frontend |
| Usar um refresh token roubado | Rotação, hash na base de dados e, na reutilização, fim de todas as sessões | `RefreshTokenService` |
| Pedidos forjados a partir de outro site (CSRF) | Token CSRF e cabeçalho obrigatório no endpoint de refresh | `SecurityConfig`, `RefreshRequestHeaderFilter` |
| Um utilizador aceder ao que não é seu | Todas as consultas de dados do cliente filtram pelo utilizador autenticado | Serviços e repositórios |
| Um funcionário fazer o que não lhe compete | Permissões por rota, verificadas no servidor | `@PreAuthorize`, `UserRole` |
| Falsificar uma confirmação de pagamento | O webhook só é aceite com a assinatura da Stripe válida | `StripeApiClient` |
| Pagar um valor diferente do real | Os totais, o desconto e o envio são calculados no servidor | `OrderService` |
| Enviar ficheiros maliciosos como imagem | Tipo, tamanho e dimensões validados e imagem reencodificada | `ImageOptimizer` |
| Vender mais do que existe | Desconto de stock atómico na base de dados | `ProductSkuRepository` |

## Autenticação

**Registo e palavra-passe.** A palavra-passe tem entre 8 e 72 caracteres, com maiúscula, minúscula e número. O limite de 72 existe porque o BCrypt ignora o que passa desse tamanho. É guardada com **BCrypt**, nunca em claro. O email é guardado em minúsculas e sem espaços, para a mesma conta não existir duas vezes com maiúsculas diferentes.

**Login.** Ao falhar, a resposta é sempre a mesma ("Invalid email or password"), seja porque o email não existe, seja porque a palavra-passe está errada. Quando o email não existe, o servidor compara na mesma a palavra-passe com um hash falso, para que as duas situações demorem o mesmo tempo. Sem isto, medir o tempo de resposta permitia descobrir que emails têm conta.

**Alterar a palavra-passe.** Exige a atual, recusa uma igual à atual e **termina todas as sessões** do utilizador.

## Sessões

| | Access token | Refresh token |
|---|---|---|
| Formato | JWT assinado com RSA | Valor aleatório opaco |
| Duração | 15 minutos | 30 dias |
| Onde vive | Memória do frontend (não é guardado) | Cookie `HttpOnly` |
| Leva | Email, nome, papel e **permissões** | Nada: é só uma chave |

**O cookie do refresh token** é `HttpOnly` (os scripts da página não o leem), limitado ao caminho `/api/auth` (só é enviado a esse grupo de endpoints) e, em produção, `Secure` com `SameSite=None`. Fora de produção usa `SameSite=Lax`.

**O refresh token na base de dados** é guardado só como **hash SHA-256**. Cada vez que se usa, é **rodado**: o antigo é revogado e emite-se um novo. A revogação é uma atualização condicional, por isso dois pedidos em simultâneo com o mesmo token não passam os dois.

**Reutilização.** Se alguém apresentar um token já revogado, assume-se que foi roubado: **todas as sessões desse utilizador são apagadas** e o pedido é recusado. O apagar fica gravado mesmo havendo o erro (`noRollbackFor`). Um token expirado também é apagado ao ser apresentado.

**Terminar sessão.** Há dois endpoints: terminar a sessão atual (apaga o token do cookie) e terminar todas as sessões do utilizador. Ambos limpam o cookie.

**Quando as sessões terminam à força:** ao alterar a palavra-passe, ao mudar o papel de um membro da equipa, e ao detetar reutilização de um token.

## Autorização

### Rotas públicas

Só estas não exigem autenticação:

- Registo, login, refresh e logout (`/api/auth/*`).
- Consulta do catálogo: listas, detalhe, relacionados, avaliações, destaques, ofertas, mais vendidos, mais bem avaliados e pesquisa (todos `GET`).
- O webhook da Stripe (`POST /api/webhooks/stripe`), protegido pela assinatura.
- As imagens (`/uploads/**`) e a verificação de saúde (`/actuator/health`).
- A documentação da API, só fora de produção.

**Tudo o resto exige um token válido.** A regra final é `anyRequest().authenticated()`: uma rota nova nasce protegida e só fica pública se for listada de propósito.

### Dados do próprio cliente

As consultas de encomendas, devoluções, carrinho, lista de desejos e perfil usam sempre o utilizador do token (nunca um id vindo no pedido). Por exemplo, uma encomenda procura-se por `id` **e** `utilizador`; se for de outra pessoa, devolve "não encontrada" e não "proibido", para não confirmar que existe.

### Painel de administração: permissões por rota

Cada rota admin exige uma permissão (`@PreAuthorize("hasAuthority('...')")`). O servidor lê-as da claim `permissions` do token. Cada papel tem um conjunto fixo:

| Permissão | Apoio | Armazém | Catálogo | Gestão | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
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

O papel `CUSTOMER` (os clientes da loja) não tem nenhuma permissão de administração. A regra "quem escreve numa área também a lê" é verificada por um teste.

### Gestão da equipa

Só o administrador altera papéis, e com salvaguardas: **ninguém altera o seu próprio papel** e não se atribui o papel que a pessoa já tem. Mudar o papel de alguém apaga as sessões dessa pessoa, para as novas permissões se aplicarem no login seguinte, e fica registado na auditoria.

### O frontend não é uma barreira

O frontend esconde os menus e protege as rotas (`ProtectedRoute`), mas isso é só conforto de utilização. **A verificação que conta é a do servidor**: um pedido direto à API sem a permissão certa é recusado, seja qual for o que o frontend mostra.

## CSRF e CORS

**CSRF.** Os pedidos que alteram dados e que dependem de cookies exigem um **token CSRF** (cookie legível pelo frontend e devolvido num cabeçalho). Estão isentos:

- Os pedidos com `Authorization: Bearer` (não dependem de cookies, por isso não são forjáveis desta forma).
- `register`, `login`, `refresh` e o webhook da Stripe, que não têm sessão de cookie anterior ou usam outra proteção.

**O endpoint de refresh** é isento de CSRF mas usa o cookie, por isso tem uma defesa própria: o `RefreshRequestHeaderFilter` recusa qualquer `POST` a `/api/auth/refresh` sem o cabeçalho `X-Requested-With: XMLHttpRequest`. Um formulário de outro site não consegue enviar esse cabeçalho, e um pedido de outro site que o tente enviar obriga a um pedido de verificação prévio (*preflight*) que o CORS recusa.

**CORS.** Só se aceitam as origens listadas em `CORS_ALLOWED_ORIGINS`, com um conjunto fixo de métodos e de cabeçalhos, e com credenciais. Um pedido de outra origem, ou com um cabeçalho não permitido, é recusado. Em uso normal quase não é preciso, porque o proxy da Vercel faz com que frontend e API pareçam o mesmo site.

## Pagamentos

- **Os dados do cartão nunca passam pelo VELO_CITI.** O pagamento é feito na página de Checkout da Stripe.
- **O webhook só é aceite com a assinatura válida.** A assinatura é verificada com o segredo do webhook; sem ela, ou com ela inválida, o pedido é recusado. Um pedido sem o cabeçalho `Stripe-Signature` também é recusado.
- **O valor é calculado no servidor.** Preços, desconto e envio vêm da base de dados e da cotação da Shippo, nunca do pedido do cliente. A tarifa de envio escolhida é revalidada e tem de estar na moeda da loja.
- **Um código de desconto só se usa uma vez por cliente.** Uma encomenda pendente, falhada, cancelada ou reembolsada não conta como uso.
- **Os reembolsos** são feitos pelo servidor, e uma encomenda só pode ser cancelada ou devolvida uma vez (transições atómicas na base de dados).

## Dados e entradas

- **Validação.** Todos os pedidos são validados (obrigatórios, tamanhos, formatos como o telefone internacional e o país de duas letras). Um valor inválido devolve um erro `400` com a primeira mensagem de validação.
- **Injeção de SQL.** Todas as consultas usam o JPA com parâmetros, nunca texto concatenado.
- **Limites do carrinho.** No máximo 10 unidades por artigo e 20 linhas por carrinho.
- **Imagens enviadas por administradores:** só JPEG, PNG e WebP, até 5 MB. O tipo é detetado pelo **conteúdo** do ficheiro (os primeiros bytes), não pelo nome nem pelo tipo que o browser declara. Num JPEG ou PNG recusa-se a imagem com dimensões enormes (mais de 40 milhões de píxeis) antes de a descodificar, e a imagem é reencodificada e reduzida a 1200 px de largura, o que descarta os metadados e qualquer conteúdo escondido no ficheiro original. Os WebP passam sem alteração.
- **Caminhos.** O armazenamento local recusa apagar qualquer ficheiro fora da pasta de imagens.

## Erros e informação exposta

- **Erros uniformes.** Todos os erros têm o mesmo formato (estado, mensagem, data). Um erro inesperado devolve só "An unexpected error occurred on the server.", sem detalhes internos.
- **Falhas de serviços externos** (Stripe, Shippo) devolvem `502` com uma mensagem genérica, sem expor a resposta do fornecedor.
- **Em produção** a documentação da API (Swagger) está desligada e só a verificação de saúde está exposta no `actuator`.

## Segredos e configuração

- Nenhum segredo está no código. As chaves da Stripe, da Shippo e da Cloudinary, a base de dados e as chaves do JWT vêm de variáveis de ambiente.
- **Em produção as chaves do JWT são obrigatórias**: sem elas a aplicação não arranca. Em desenvolvimento, se faltarem, geram-se e gravam-se na pasta `keys/`, que está no `.gitignore`.
- A Stripe e a Shippo estão em **modo de teste**: não há dinheiro real nem moradas reais.

## Limitações conhecidas

Escolhas conscientes para este âmbito, ou riscos que não se fecharam:

- **Sem limite de tentativas.** Não há *rate limiting* no login nem noutros endpoints. Um atacante podia tentar muitas palavras-passe; a palavra-passe forte e o BCrypt só tornam cada tentativa mais cara.
- **O registo revela se um email já existe.** Ao registar, devolve-se "Email address is already registered". É uma troca consciente por uma melhor experiência de utilização (o login não revela).
- **Os tokens de acesso não se revogam.** Depois de terminar a sessão, alterar a palavra-passe ou mudar um papel, um access token já emitido continua válido até expirar (no máximo 15 minutos). O que se corta de imediato é a renovação.
- **Permissões no token.** Como as permissões viajam no token, uma alteração só chega ao utilizador no login seguinte (as sessões antigas são terminadas ao mudar o papel).
- **Sem cabeçalhos de segurança próprios.** Aplicam-se os cabeçalhos que o Spring Security envia por omissão; não há, por exemplo, uma política de conteúdo (CSP) configurada.
- **As imagens são públicas.** Quem tiver o endereço de uma imagem de produto consegue vê-la, sem autenticação.
- **Os WebP não são reencodificados.** Só um administrador com permissão para gerir produtos os envia, e o tipo é verificado pelos primeiros bytes, mas o conteúdo do ficheiro fica como foi enviado.
- **O filtro do refresh depende do `servletPath`** (ver [decisões de arquitetura](architecture-decisions.md#limitações-assumidas)).

## Como está testado

| O que se garante | Onde |
|---|---|
| Todas as rotas admin exigem a permissão certa (59 rotas) | `AdminPermissionsSecurityTest` |
| As rotas públicas são públicas e as restantes exigem autenticação | `PublicEndpointsSecurityTest` |
| A matriz de permissões de cada papel | `UserRoleTest` |
| CSRF, o cabeçalho do refresh e o CORS | `SecurityConfigTest`, `RefreshRequestHeaderFilterTest` |
| A palavra-passe, o login sem revelar emails, a alteração de palavra-passe | `AuthenticationServiceTest`, `AuthenticationControllerTest` |
| Rotação do refresh token, reutilização e a revogação | `RefreshTokenServiceTest`, `RefreshTokenServiceIT`, `RefreshTokenRepositoryIT` |
| Geração e validação do JWT e das chaves | `TokenServiceTest`, `JwtConfigTest`, `JwtKeyProviderTest` |
| A assinatura do webhook | `StripeApiClientTest`, `StripeWebhookControllerTest` |
| A validação das imagens e dos pedidos | `ImageOptimizerTest`, `LocalImageStorageTest`, `AdminRequestValidationTest` |
| Alterar papéis na equipa | `AdminTeamServiceTest` |
