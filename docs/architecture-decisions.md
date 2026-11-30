# Decisões de arquitetura

Este documento regista **as escolhas que moldam o VELO_CITI e porque foram feitas**. Cada decisão diz o problema, o que se escolheu, que alternativas havia e o que isso custa. Serve para quem ler o código perceber que as escolhas não foram acidentais, e para quem quiser mudar uma delas saber o que se perde.

Para **como o sistema está montado** (componentes, implantação, variáveis de ambiente) ver [arquitetura](architecture.md). Para as regras de acesso e as proteções ver [segurança](security.md).

## Como ler

Cada decisão tem quatro partes:

- **Contexto:** o problema que havia.
- **Decisão:** o que se escolheu.
- **Alternativas:** o que se pôs de lado e porquê.
- **Consequências:** o que ganhámos e o que ficou mais difícil.

Todas as decisões abaixo estão em vigor. Os valores citados (tempos, limites) vêm de `Constants` e dos ficheiros de configuração.

## Índice

| # | Decisão | Área |
|---|---|---|
| 1 | Access token curto e refresh token em cookie | Sessão |
| 2 | Refresh token guardado só como hash, com rotação | Sessão |
| 3 | Permissões finas no token, não só o papel | Acesso |
| 4 | Proxy da Vercel para a API | Implantação |
| 5 | Stock por SKU (tamanho e cor) | Catálogo |
| 6 | Reserva de stock ao criar a encomenda | Encomendas |
| 7 | Transições de estado atómicas na base de dados | Encomendas |
| 8 | Stripe Checkout hospedado e webhook como fonte da verdade | Pagamentos |
| 9 | A encomenda guarda uma cópia dos dados | Encomendas |
| 10 | Empacotamento próprio e etiquetas por parcela | Envios |
| 11 | Entidades sem métodos, regras nos serviços | Código |
| 12 | Imagens atrás de uma interface, otimizadas no servidor | Imagens |
| 13 | Esquema com Flyway, validado pelo Hibernate | Dados |
| 14 | Carrinho de convidado no browser, fundido ao entrar | Carrinho |
| 15 | Tarefas agendadas só com tráfego | Operação |
| 16 | Auditoria na mesma transação da ação | Administração |
| 17 | Testes de dados com PostgreSQL real | Qualidade |

---

## 1. Access token curto e refresh token em cookie

**Contexto.** A API precisa de saber quem faz cada pedido sem guardar sessões no servidor, e o token não pode ficar acessível a scripts da página.

**Decisão.** Dois tokens com funções diferentes:

| | Access token | Refresh token |
|---|---|---|
| Formato | JWT assinado com um par de chaves RSA | Valor aleatório opaco |
| Duração | 15 minutos | 30 dias |
| Onde vive no browser | Só em memória (estado do frontend, não é guardado) | Cookie `HttpOnly` |
| Para que serve | Autenticar cada pedido à API | Obter um novo access token |

O cookie do refresh token é `HttpOnly`, restrito ao caminho `/api/auth`, e em produção é `Secure` com `SameSite=None`. Quando se recarrega a página, o frontend pede um novo access token ao endpoint de refresh.

**Alternativas.**

- *Sessão no servidor com cookie.* Mais simples, mas obriga a guardar estado no backend e a partilhá-lo se houver mais do que uma instância.
- *Um único JWT de longa duração no `localStorage`.* Qualquer script injetado na página (XSS) podia roubá-lo e usá-lo durante semanas.

**Consequências.**

- Se um script malicioso correr na página, não consegue ler o refresh token (o cookie é `HttpOnly`); o access token roubado só vale 15 minutos.
- O backend não guarda sessões de acesso, só os refresh tokens (decisão 2).
- Recarregar a página custa um pedido de refresh. O frontend trata disto de forma transparente.
- Como o cookie é enviado automaticamente pelo browser, o endpoint de refresh precisa de uma defesa própria contra CSRF (cabeçalho obrigatório). Está explicada em [segurança](security.md).

## 2. Refresh token guardado só como hash, com rotação

**Contexto.** O refresh token dura 30 dias. Se a base de dados fosse lida por um atacante, os tokens guardados não podiam servir para entrar.

**Decisão.**

- Na base de dados guarda-se apenas o **hash SHA-256** do token. O valor original só existe no cookie do utilizador.
- Cada vez que se usa, o token é **rodado**: o antigo é revogado e emite-se um novo.
- Se alguém apresentar um token **já revogado**, assume-se que foi roubado e **todas as sessões desse utilizador são apagadas**.
- A revogação é uma atualização condicional (`... WHERE revoked = false`), por isso dois pedidos simultâneos com o mesmo token não passam os dois: só um ganha, e o outro é tratado como reutilização.
- O apagar das sessões tem de ficar gravado mesmo quando se devolve o erro. Por isso o serviço usa `@Transactional(noRollbackFor = ...)`; sem isso, o *rollback* desfazia o apagar.

**Alternativas.**

- *Guardar o token em claro.* Mais simples, mas uma fuga da base de dados daria sessões válidas.
- *Sem rotação.* Um token roubado seria utilizável 30 dias sem ninguém reparar.

**Consequências.** O roubo de sessão fica detetável e é cortado. O preço é a complexidade da rotação e a regra da transação, que só um teste com transações reais protege (ver [estratégia de testes](testing-strategy.md)).

## 3. Permissões finas no token, não só o papel

**Contexto.** O painel de administração tem equipas com funções diferentes (apoio ao cliente, armazém, catálogo, gestão). Verificar apenas "é admin ou não" dava acesso a mais do que cada pessoa precisa.

**Decisão.**

- Cada papel (`UserRole`) tem um conjunto fixo de **permissões** (por exemplo `ORDERS_WRITE`, `STOCK_READ`, `TEAM_WRITE`).
- O access token leva as permissões numa claim `permissions`, e cada rota admin exige a que lhe corresponde (`@PreAuthorize("hasAuthority('...')")`).
- A matriz de papéis está no código, num só sítio. Quem escreve numa área também lê essa área.

**Alternativas.**

- *Verificar só o papel em cada rota.* Fica preso a papéis fixos; cada rota teria de listar todos os papéis permitidos.
- *Consultar as permissões na base de dados a cada pedido.* Mais flexível, mas um acesso extra a cada pedido, sem necessidade.

**Consequências.** As rotas ficam descritas pelo que fazem, não por quem as usa. Mudar o que um papel pode fazer é mudar um enum. O custo é que uma alteração de permissões só chega a um utilizador quando o seu access token for renovado (no máximo 15 minutos).

## 4. Proxy da Vercel para a API

**Contexto.** O frontend está na Vercel e o backend no Railway, em domínios diferentes. Chamar o backend diretamente obrigava a CORS e a um cookie de terceiros.

**Decisão.** O frontend chama `/api/*` no seu próprio domínio e a Vercel reencaminha esses pedidos para o Railway (`vercel.json`).

**Alternativas.**

- *Chamar o backend pelo domínio do Railway com CORS.* Funciona, mas o cookie do refresh token passa a ser de terceiros, e os browsers restringem-nos cada vez mais.

**Consequências.**

- Para o browser, tudo é do mesmo site, o que simplifica o cookie e esconde o endereço do backend.
- Os pedidos passam por um salto extra e dependem da Vercel estar disponível.
- A configuração de CORS (`CORS_ALLOWED_ORIGINS`) continua a existir, para o desenvolvimento local e como segunda barreira.

## 5. Stock por SKU (tamanho e cor)

**Contexto.** Uma peça de roupa existe em vários tamanhos e cores, e cada combinação tem o seu stock. Vender "um casaco" sem dizer qual não faz sentido.

**Decisão.** O stock, o peso e as dimensões vivem no **SKU** (a combinação produto + tamanho + cor), não no produto. O produto guarda o que é comum (nome, descrição, preço, categoria).

A categoria define que tamanhos são válidos: roupa de XS a XXL, calçado de 15 a 46, acessórios só "One size".

**Alternativas.**

- *Stock no produto.* Não distingue tamanhos.
- *Uma tabela de variações genérica (atributos livres).* Mais flexível, mas perde as validações por categoria.

**Consequências.** Todas as contas de stock, de envio e de carrinho são feitas por SKU. O preço fica no produto, mas o desconto pode ser do SKU (o desconto do SKU, se existir, tem prioridade sobre o do produto).

## 6. Reserva de stock ao criar a encomenda

**Contexto.** Entre o cliente começar o pagamento e a Stripe confirmar, a peça não pode ser vendida a outra pessoa.

**Decisão.** O stock é **descontado ao criar a encomenda** (estado `PENDING`), antes do pagamento. A atualização é atómica e feita pela própria base de dados:

```sql
UPDATE product_sku SET stock = stock - :quantity WHERE id = :id AND stock >= :quantity
```

Se a atualização não mudar nenhuma linha, não há stock suficiente e a encomenda falha. O stock volta quando a encomenda sai de `PENDING` sem ser paga (expirou ou foi cancelada), e também quando uma encomenda paga é cancelada ou uma devolução é recebida.

**Alternativas.**

- *Descontar só quando o pagamento é confirmado.* Dois clientes podiam pagar a última peça ao mesmo tempo e uma das encomendas ficava sem stock depois de paga.
- *Bloquear a linha do SKU com um *lock* pessimista.* Funciona, mas serializa os pedidos e é mais fácil de errar.

**Consequências.**

- Nunca se vende mais do que existe, sem *locks* e sem consultar antes o stock.
- Uma encomenda abandonada prende o stock até expirar (10 minutos). É por isso que existe a tarefa de expiração (decisão 15).
- Não há restrição `CHECK (stock >= 0)` na base de dados: quem garante que o stock nunca é negativo é a condição `stock >= :quantity` da atualização.

## 7. Transições de estado atómicas na base de dados

**Contexto.** Os pedidos repetem-se e chegam em simultâneo: a Stripe reenvia webhooks, o utilizador clica duas vezes, o agendador e o cliente cancelam ao mesmo tempo. Cada uma destas ações não pode acontecer duas vezes (devolver stock duas vezes, reembolsar duas vezes).

**Decisão.** Uma mudança de estado é uma atualização condicional:

```sql
UPDATE orders SET status = :to WHERE id = :id AND status = :from
```

O número de linhas alteradas diz se se ganhou: **1** é "mudei eu", **0** é "já não estava nesse estado". Só quem ganha faz o resto do trabalho (devolver stock, registar o evento, reembolsar). O mesmo padrão aplica-se às expedições e à revogação de tokens.

**Alternativas.**

- *Ler o estado, verificar e escrever.* Há uma janela entre a leitura e a escrita em que dois pedidos passam os dois.
- *Bloqueios na aplicação.* Não funcionam com mais do que uma instância.

**Consequências.** O webhook é idempotente sem tabela de eventos processados, e uma encomenda só se cancela uma vez. O custo é que cada transição tem de ser escrita assim, e não com um simples `setStatus`.

## 8. Stripe Checkout hospedado e webhook como fonte da verdade

**Contexto.** O VELO_CITI não deve tocar em dados de cartão.

**Decisão.**

- O pagamento acontece na **página de Checkout da Stripe**: o browser é redirecionado para lá e os dados do cartão nunca passam pelo VELO_CITI.
- Quem **confirma** que a encomenda foi paga é o **webhook** da Stripe, não o redirecionamento do browser (que o utilizador pode nunca fazer, ou fazer sem pagar). O webhook é público mas só é aceite com a assinatura da Stripe válida.
- O backend expira ele próprio as sessões que ficam por pagar (10 minutos). A Stripe exige uma duração mínima de 30 minutos, por isso as sessões são criadas com 31 e o backend fecha-as antes.
- Os reembolsos (cancelamento de uma encomenda paga e devoluções) são feitos pelo backend através da API.

**Alternativas.**

- *Formulário de cartão próprio (Stripe Elements).* Mais controlo visual, mas o formulário entra no âmbito da segurança do VELO_CITI.
- *Confiar no redirecionamento de volta como prova de pagamento.* Pode ser forjado ou nunca acontecer.

**Consequências.** O âmbito de segurança dos pagamentos fica fora do projeto. O estado real do pagamento só se sabe depois do webhook chegar; por isso a encomenda fica `PENDING` até lá. Em desenvolvimento é preciso encaminhar os webhooks para a máquina local.

## 9. A encomenda guarda uma cópia dos dados

**Contexto.** Uma encomenda é um registo histórico. Se o preço de um produto, o seu nome, o peso ou o desconto mudarem depois da compra, a encomenda antiga não pode mudar.

**Decisão.** Ao criar a encomenda, cada linha **copia** o preço, o nome, o tamanho, a cor, o caminho da imagem, o peso e as dimensões; o código de desconto guarda a **percentagem** aplicada, e a morada de entrega é copiada para a própria encomenda.

**Alternativas.**

- *Apontar sempre para o produto e o SKU atuais.* Uma alteração de preço reescreveria o histórico, e os reembolsos e as etiquetas ficariam com valores errados.

**Consequências.** O histórico, os reembolsos parciais e as etiquetas de devolução usam sempre os valores do momento da compra. O preço é redundante (existe no produto e na linha da encomenda), e essa duplicação é intencional.

## 10. Empacotamento próprio e etiquetas por parcela

**Contexto.** Para cotar o envio e comprar a etiqueta, a Shippo precisa de saber **que caixas** se enviam. Um carrinho com vários artigos pode não caber numa só.

**Decisão.** O backend tem um serviço de empacotamento (`ParcelPackingService`):

- Há um **catálogo de caixas** configurável, com volume e peso máximo.
- Os artigos são ordenados por volume, do maior para o menor, e colocados na primeira caixa aberta onde cabem (volume e peso); se não couberem em nenhuma, abre-se uma nova.
- No fim, cada parcela passa para a menor caixa do catálogo onde cabe.
- Se um artigo não couber em nenhuma caixa, o carrinho é rejeitado com um erro claro.
- Na preparação da encomenda (de paga para em preparação), compra-se **uma etiqueta por parcela**.

O critério é o volume e o peso, não a geometria em três dimensões.

**Alternativas.**

- *Uma caixa por artigo.* Encarece o envio.
- *Deixar a Shippo decidir.* Não decide a embalagem; só cota o que lhe enviamos.
- *Empacotamento 3D exato.* Complexo e desproporcionado para o âmbito do projeto.

**Consequências.** O envio cotado é razoável e previsível. O empacotamento é uma aproximação, que pode usar mais caixas do que o ótimo; é uma escolha consciente.

## 11. Entidades sem métodos, regras nos serviços

**Contexto.** Os objetos de domínio podiam carregar a lógica (modelo "rico") ou só os dados (modelo "anémico").

**Decisão.** As entidades JPA só têm campos e relações. As regras de negócio vivem nos **serviços**, e a tradução entre entidades e respostas faz-se nos **mappers**.

**Alternativas.**

- *Modelo rico, com métodos nas entidades.* Mais coeso para regras que dizem respeito a um único objeto. Mas as regras do VELO_CITI atravessam várias entidades e dependem de operações atómicas na base de dados (decisões 6 e 7), por isso ficariam divididas entre a entidade e o repositório.

**Consequências.** Cada regra tem um sítio fixo e é testada com testes unitários de serviço. O custo é que o diagrama de classes parece mostrar classes vazias; isso está explicado em [diagrama de classes](class-diagram.md).

## 12. Imagens atrás de uma interface, otimizadas no servidor

**Contexto.** As imagens dos produtos têm de ser guardadas num sítio que sobreviva a um novo arranque do backend, e as fotografias originais são pesadas.

**Decisão.**

- O armazenamento está atrás de uma interface (`ImageStorage`) com duas implementações: **Cloudinary** em produção e **disco local** em desenvolvimento, escolhida por configuração.
- Antes de guardar, o servidor **valida e otimiza** a imagem: aceita JPEG, PNG e WebP até 5 MB, limita as dimensões da fonte, reduz a largura a 1200 px e converte para JPEG (ou PNG se houver transparência). Os WebP passam sem alteração.

**Alternativas.**

- *Guardar no disco do contentor.* O sistema de ficheiros do contentor é descartável, por isso as imagens perdiam-se.
- *Guardar a imagem na base de dados.* Aumenta o tamanho e a carga da base de dados.

**Consequências.** Trocar de fornecedor é mudar uma implementação. O servidor protege-se de imagens enormes e poupa largura de banda. O custo é processar a imagem no backend, o que gasta CPU e memória no plano gratuito (por isso o limite de pixels).

## 13. Esquema com Flyway, validado pelo Hibernate

**Contexto.** O esquema da base de dados tem de ser reproduzível e não pode mudar sozinho.

**Decisão.** O esquema é criado e alterado por **migrações Flyway** (`V1__init_schema.sql`). O Hibernate está em `ddl-auto: validate`: só **confirma** que as entidades correspondem às tabelas e recusa arrancar se não corresponderem. A `open-in-view` está desligada, para as consultas acontecerem dentro dos serviços e não durante a resposta.

**Alternativas.**

- *Deixar o Hibernate criar e atualizar as tabelas (`ddl-auto: update`).* Cómodo, mas não é reproduzível e pode alterar a base de dados de produção sem ninguém ver.

**Consequências.** Qualquer alteração ao modelo tem de ser acompanhada de uma migração, e um desencontro entre código e esquema aparece logo ao arrancar (e nos testes). O custo é escrever o SQL à mão.

## 14. Carrinho de convidado no browser, fundido ao entrar

**Contexto.** Um visitante deve poder montar um carrinho (e uma lista de desejos) sem criar conta.

**Decisão.** O carrinho e a lista de desejos de um visitante vivem **no browser** (`localStorage`). Ao iniciar sessão, o frontend envia-os ao backend para serem **fundidos** com os da conta, e só limpa a cópia local se isso correr bem. Os de um utilizador autenticado vivem na base de dados.

**Alternativas.**

- *Carrinho de convidado no servidor.* Obriga a um identificador de visitante e a limpar carrinhos abandonados.

**Consequências.** Visitantes sem conta não gastam espaço no servidor. O carrinho de convidado está ligado a um browser, e os preços e o stock só são confirmados quando o carrinho é validado no servidor.

## 15. Tarefas agendadas só com tráfego

**Contexto.** O projeto corre em planos gratuitos, onde manter o backend e a base de dados acordados gasta recursos.

**Decisão.** As três tarefas agendadas só trabalham se houve pedidos HTTP nos últimos 5 minutos (`RequestActivityFilter`). Sem tráfego, não fazem nada.

**Alternativas.**

- *Tarefas sempre ativas.* Mantinham o backend e a base de dados acordados sem ninguém a usar a loja.

**Consequências.** Sem visitas, as sessões de pagamento não expiram e a simulação de encomendas não avança, até alguém voltar. Os detalhes (tarefas, frequências, o que fazem) estão em [arquitetura](architecture.md#tarefas-agendadas).

## 16. Auditoria na mesma transação da ação

**Contexto.** As ações administrativas (alterar um produto, mudar um papel, reembolsar) devem ficar registadas, e o registo nunca pode contar uma história diferente da realidade.

**Decisão.** Os métodos de registo do `AdminAuditLogService` exigem uma transação em curso (`Propagation.MANDATORY`). O registo grava-se **na mesma transação** da ação: se a ação for revertida, o registo também é; se o registo falhar, a ação também.

**Alternativas.**

- *Registar numa transação independente.* Um registo de uma ação que depois falhou ficava a mentir; uma ação sem registo ficava por contar.

**Consequências.** O registo e a ação são sempre coerentes. Quem chamar o registo fora de uma transação recebe um erro imediato, em vez de um registo solto.

## 17. Testes de dados com PostgreSQL real

**Contexto.** Muitas regras estão em consultas escritas à mão (atualizações condicionais, `EXISTS`, agregações por dia, ordenações). Uma base de dados em memória pode comportar-se de maneira diferente da de produção.

**Decisão.** Os testes de persistência correm contra **PostgreSQL verdadeiro**, num contentor Docker (Testcontainers), com o esquema criado pelas mesmas migrações Flyway.

**Alternativas.**

- *H2 em memória.* Mais rápido e sem Docker, mas aceita SQL que o PostgreSQL recusa e vice-versa, e não valida as migrações.

**Consequências.** Os testes provam o que corre em produção. Em contrapartida, precisam de Docker e são mais lentos (cerca de 15 segundos para os testes de persistência, num build completo de menos de 40 segundos). A estratégia completa está em [estratégia de testes](testing-strategy.md).

---

## Limitações assumidas

Escolhas que sabemos que têm um custo e que se aceitaram para este âmbito:

- **O filtro do refresh depende do `servletPath`.** A defesa contra CSRF do endpoint de refresh reconhece o caminho pelo `servletPath`, que no servidor atual é o caminho inteiro. Se um dia a aplicação passasse a correr com um prefixo de servlet, o filtro deixava de reconhecer o caminho sem dar erro.
- **O empacotamento é uma aproximação** por volume e peso (decisão 10).
- **A reserva de stock depende de uma tarefa.** Uma encomenda abandonada só liberta o stock quando a tarefa de expiração corre, e essa só corre com tráfego (decisões 6 e 15).
- **Os serviços externos estão em modo de teste.** Não há pagamentos reais.
