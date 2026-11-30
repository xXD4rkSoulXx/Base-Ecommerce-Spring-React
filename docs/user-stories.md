# User Stories

Este documento descreve **o que cada tipo de utilizador precisa de fazer e para quê**, escrito do ponto de vista deles e não da tecnologia. Cada story tem critérios de aceitação: são as condições que se podem verificar para dizer que está cumprida.

## O que mostra e porquê

Uma user story responde a: **quem precisa de quê, e para quê?** O "para quê" é a parte importante, porque explica a razão da funcionalidade e ajuda a decidir o que fazer quando há dúvidas.

Formato: **Como** `<persona>`, **quero** `<ação>`, **para** `<benefício>`.

### Nota sobre a origem

O projeto não tem cliente externo (ver [visão](vision.md)). As stories foram escritas a partir das necessidades de uma loja online real, para os papéis que o sistema suporta: visitantes, clientes e os cargos da equipa. Os critérios de aceitação descrevem o que o sistema **faz de facto**, e cada story aponta para os requisitos e casos de uso correspondentes.

## Personas

| Persona | Quem é |
|---|---|
| **Visitante** | Quem visita a loja sem sessão iniciada |
| **Cliente** | Cliente registado (cargo `CUSTOMER`) |
| **Suporte** | Equipa de apoio ao cliente (cargo `SUPPORT`) |
| **Logística** | Equipa de armazém e envios (cargo `FULFILLMENT`) |
| **Merchandiser** | Equipa de catálogo e promoções (cargo `MERCHANDISER`) |
| **Gestor** | Responsável da loja (cargo `MANAGER`) |
| **Administrador** | Responsável máximo, também gere a equipa (cargo `ADMIN`) |
| **Pessoa que avalia o projeto** | Recrutador ou equipa técnica que vê o projeto |

## Stories

### Cliente e sessão

#### US01. Registar-me

**Como** visitante, **quero** criar uma conta, **para** poder comprar e ter as minhas encomendas associadas a mim.

*Requisitos:* RF01 · *Casos de uso:* UC01

**Critérios de aceitação**

- Não consigo registar um email que já tenha conta.
- A palavra-passe tem de ter entre 8 e 72 caracteres, com maiúscula, minúscula e número.
- O nome e o apelido são obrigatórios.
- O email é guardado em minúsculas e sem espaços à volta.

#### US02. Iniciar sessão e mantê-la

**Como** visitante, **quero** entrar com o meu email e a minha palavra-passe e continuar com a sessão aberta, **para** não ter de voltar a escrever a password de 15 em 15 minutos.

*Requisitos:* RF02, RF03, RF13 · *Casos de uso:* UC02

**Critérios de aceitação**

- Com passwords erradas recebo um erro genérico, que não revela se o email existe.
- A sessão renova-se sozinha enquanto o meu token de renovação for válido (30 dias).
- O carrinho e a lista de desejos que juntei antes de entrar passam para a minha conta.
- Se um token de renovação já usado for apresentado outra vez, todas as minhas sessões terminam.

#### US03. Terminar sessão

**Como** cliente, **quero** sair da conta, **para** proteger a minha conta num dispositivo que não é meu.

*Requisitos:* RF04 · *Casos de uso:* UC03

**Critérios de aceitação**

- Posso terminar a sessão só neste dispositivo.
- Posso terminar a sessão em todos os dispositivos.

#### US04. Alterar a palavra-passe

**Como** cliente, **quero** mudar a minha palavra-passe, **para** manter a conta segura.

*Requisitos:* RF05 · *Casos de uso:* UC04

**Critérios de aceitação**

- Tenho de indicar a palavra-passe atual, e se estiver errada a mudança é recusada.
- A nova palavra-passe tem de ser diferente da atual e cumprir as regras de força.
- Depois da mudança, todas as sessões abertas terminam.

#### US05. Ver e editar o meu perfil

**Como** cliente, **quero** consultar e atualizar os meus dados, **para** ter a conta correta.

*Requisitos:* RF06 · *Casos de uso:* UC05

**Critérios de aceitação**

- Vejo os dados da minha conta.
- As alterações ficam guardadas e aparecem na vez seguinte.

### Catálogo

#### US06. Explorar o catálogo

**Como** visitante, **quero** navegar pelos produtos por categoria e ver destaques, promoções, mais vendidos e melhor avaliados, **para** encontrar o que me interessa sem saber o nome.

*Requisitos:* RF07, RF09 · *Casos de uso:* UC06

**Critérios de aceitação**

- A lista é paginada (no máximo 50 produtos por página), com filtro por categoria e ordenação.
- Só vejo produtos ativos.
- Há listas de destaques, promoções, mais vendidos e melhor avaliados.

#### US07. Pesquisar produtos

**Como** visitante, **quero** pesquisar por texto, **para** chegar depressa a um produto que já conheço.

*Requisitos:* RF08 · *Casos de uso:* UC06

**Critérios de aceitação**

- A pesquisa devolve produtos que correspondem ao texto, com paginação.

#### US08. Ver o detalhe de um produto

**Como** visitante, **quero** ver tamanhos, cores, preço, stock, imagens e produtos parecidos, **para** decidir o que comprar com informação suficiente.

*Requisitos:* RF10 · *Casos de uso:* UC07

**Critérios de aceitação**

- Vejo as variantes (tamanho e cor), com o stock e o desconto de cada uma.
- Vejo as imagens da variante escolhida.
- Vejo produtos relacionados.

#### US09. Ler as reviews

**Como** visitante, **quero** ler o que outros clientes escreveram, **para** confiar na compra.

*Requisitos:* RF11 · *Casos de uso:* UC07

**Critérios de aceitação**

- As reviews aparecem paginadas.
- As reviews ocultas pela equipa não aparecem.

### Carrinho e lista de desejos

#### US10. Gerir o carrinho

**Como** visitante, **quero** adicionar, alterar e remover artigos do carrinho, mesmo sem conta, **para** preparar a compra ao meu ritmo.

*Requisitos:* RF12, RF13 · *Casos de uso:* UC08

**Critérios de aceitação**

- Posso adicionar, mudar a quantidade, remover e esvaziar.
- Cada artigo tem no máximo 10 unidades e o carrinho no máximo 20 linhas.
- Quando inicio sessão, o carrinho do visitante junta-se ao da conta.

#### US11. Usar um código de desconto

**Como** visitante, **quero** aplicar um código ao carrinho, **para** pagar menos.

*Requisitos:* RF14 · *Casos de uso:* UC08

**Critérios de aceitação**

- Posso aplicar e remover um código.
- Um código inativo não é aplicado.
- Cada cliente só pode usar cada código uma vez.

#### US12. Guardar produtos na lista de desejos

**Como** visitante, **quero** guardar produtos para mais tarde, **para** não me esquecer deles.

*Requisitos:* RF15 · *Casos de uso:* UC09

**Critérios de aceitação**

- Posso adicionar e remover produtos.
- Os produtos guardados antes de iniciar sessão passam para a minha conta.

### Compra

#### US13. Escolher o envio

**Como** cliente, **quero** ver as opções de envio para a minha morada e o preço de cada uma, **para** saber quanto vou pagar antes de pagar.

*Requisitos:* RF16 · *Casos de uso:* UC10

**Critérios de aceitação**

- As taxas são calculadas para a minha morada, com base no peso e nas dimensões dos artigos.
- O preço do envio vem sempre do servidor: não se pode impor outro valor.
- Se a taxa escolhida já não existir, a compra é recusada e posso escolher outra.

#### US14. Pagar com segurança

**Como** cliente, **quero** pagar a compra sem dar o meu cartão à loja, **para** comprar com confiança.

*Requisitos:* RF17, RF18, RF19, RF20 · *Casos de uso:* UC10

**Critérios de aceitação**

- O pagamento é feito na página da Stripe: a loja nunca vê o meu cartão.
- O stock fica reservado quando a compra começa, e se algum artigo não tiver stock a compra é recusada e diz qual.
- A encomenda só passa a paga quando a Stripe o confirma, mesmo que eu feche a página.
- Se não pagar em 10 minutos, a encomenda é cancelada e o stock volta.
- O carrinho só é limpo depois do pagamento: se desistir, não o perco.

### Depois da compra

#### US15. Acompanhar as minhas encomendas

**Como** cliente, **quero** ver as minhas encomendas, o estado e o rastreio, **para** saber onde está o que comprei.

*Requisitos:* RF21 · *Casos de uso:* UC11

**Critérios de aceitação**

- Vejo a lista das minhas encomendas e o detalhe de cada uma.
- Vejo os envios e os eventos de rastreio.
- Só vejo as minhas encomendas, não as de outros clientes.

#### US16. Cancelar uma encomenda

**Como** cliente, **quero** cancelar uma encomenda paga antes de ela ser preparada, **para** não ficar com algo que já não quero.

*Requisitos:* RF22 · *Casos de uso:* UC12

**Critérios de aceitação**

- Só posso cancelar enquanto a encomenda está paga e ainda não em preparação.
- O stock volta e o valor é reembolsado.
- Se o reembolso falhar, vejo uma mensagem e posso tentar de novo.

#### US17. Devolver artigos

**Como** cliente, **quero** pedir a devolução de artigos de uma encomenda entregue, **para** não ficar com o que não serve.

*Requisitos:* RF23, RF24 · *Casos de uso:* UC13

**Critérios de aceitação**

- Só posso pedir a devolução até 14 dias depois da entrega.
- Posso devolver só alguns artigos ou parte das unidades, sem passar o que já foi devolvido.
- Tenho de indicar o motivo, e se for "outro" tenho de escrever um comentário.
- Recebo a guia de devolução em PDF.

#### US18. Avaliar um produto

**Como** cliente, **quero** escrever uma review de um produto que comprei, **para** ajudar outros clientes.

*Requisitos:* RF25 · *Casos de uso:* UC14

**Critérios de aceitação**

- Só posso avaliar produtos que comprei.
- Só posso avaliar cada produto uma vez.
- A classificação vai de 1 a 5, o título tem até 100 caracteres e a descrição até 2000.

### Equipa

#### US19. Ver como o negócio está a correr

**Como** gestor, **quero** ver as métricas da loja num painel, **para** tomar decisões com dados.

*Requisitos:* RF26 · *Casos de uso:* UC20

**Critérios de aceitação**

- O painel mostra vendas, encomendas por estado, vendas por categoria e produtos mais vendidos.
- Mostra o que precisa de atenção: encomendas e devoluções pendentes e stock baixo.
- Cada bloco depende da permissão do seu tema: as vendas pedem a permissão de encomendas, o stock baixo a de stock, e assim por diante.

#### US20. Gerir o catálogo

**Como** merchandiser, **quero** criar e editar produtos, variantes e imagens, **para** manter a loja atualizada.

*Requisitos:* RF27, RF28 · *Casos de uso:* UC21

**Critérios de aceitação**

- Posso criar, editar, arquivar e restaurar produtos e variantes, em vez de os apagar.
- A categoria acessórios só admite o tamanho único.
- Posso enviar imagens (JPEG, PNG ou WebP, até 5 MB) e escolher a capa do produto e da variante.
- Só dois produtos podem estar em destaque, um em cada lugar (esquerda e direita).

#### US21. Gerir o stock

**Como** logística, **quero** ver e ajustar o stock por variante, **para** a loja só vender o que existe.

*Requisitos:* RF29 · *Casos de uso:* UC22

**Critérios de aceitação**

- Vejo o stock de cada variante.
- Posso definir um valor ou fazer um ajuste, e fica registado na auditoria.

#### US22. Preparar e enviar encomendas

**Como** logística, **quero** passar as encomendas pagas a preparação e acompanhar os envios, **para** entregar o que foi vendido.

*Requisitos:* RF30, RF31, RF32 · *Casos de uso:* UC23

**Critérios de aceitação**

- Ao passar a encomenda a em preparação, as etiquetas de envio são compradas, uma por caixa.
- A encomenda passa a enviada quando um envio entra em trânsito, e a entregue quando todos os envios foram entregues.
- Posso imprimir a guia de envio em PDF.

#### US23. Tratar devoluções

**Como** suporte, **quero** aprovar, rejeitar, receber e reembolsar devoluções, **para** resolver os problemas dos clientes.

*Requisitos:* RF33 · *Casos de uso:* UC24

**Critérios de aceitação**

- Ao rejeitar tenho de indicar o motivo, e a encomenda volta a entregue.
- Ao receber os artigos, o stock volta.
- Ao reembolsar, o sistema calcula o valor e reembolsa na Stripe. Se falhar, nada fica alterado e posso tentar de novo.
- Cada decisão fica no registo de auditoria.

#### US24. Gerir códigos de desconto

**Como** merchandiser, **quero** criar, editar, ativar e desativar códigos, **para** fazer promoções.

*Requisitos:* RF34 · *Casos de uso:* UC25

**Critérios de aceitação**

- O código é único e a percentagem vai de 1 a 100.
- Posso ativar e desativar sem apagar o código.

#### US25. Consultar clientes

**Como** suporte, **quero** ver a lista de clientes e o detalhe de cada um, com as suas encomendas, **para** ajudar um cliente que me contacta.

*Requisitos:* RF35 · *Casos de uso:* UC26

**Critérios de aceitação**

- Vejo os clientes e o detalhe de cada um.
- Para ver as encomendas de um cliente preciso também da permissão de encomendas.

#### US26. Moderar reviews

**Como** suporte, **quero** ocultar e voltar a mostrar reviews, **para** manter as reviews adequadas.

*Requisitos:* RF36 · *Casos de uso:* UC27

**Critérios de aceitação**

- Uma review oculta deixa de aparecer na loja.
- Posso voltar a mostrá-la.

#### US27. Gerir a equipa

**Como** administrador, **quero** atribuir cargos a quem trabalha na loja, **para** cada pessoa ter o acesso de que precisa.

*Requisitos:* RF37 · *Casos de uso:* UC28

**Critérios de aceitação**

- Só quem tem a permissão de escrita na equipa pode atribuir cargos.
- Não posso alterar o meu próprio cargo.
- A alteração fica no registo de auditoria, com o cargo anterior e o novo.

#### US28. Consultar a auditoria

**Como** gestor, **quero** ver quem fez o quê e quando, **para** saber a origem de uma alteração.

*Requisitos:* RF38 · *Casos de uso:* UC29

**Critérios de aceitação**

- Cada ação da equipa (criar, editar, arquivar, mudar estado, reembolsar...) fica registada com quem a fez.
- O registo continua legível mesmo que o item a que se refere seja apagado.

#### US29. Limitar o acesso por cargo

**Como** administrador, **quero** que cada cargo só aceda ao que lhe compete, **para** reduzir o risco de erros e de abusos.

*Requisitos:* RF39 · *Casos de uso:* UC20 a UC29

**Critérios de aceitação**

- Existem seis cargos com permissões fixas.
- O servidor recusa as ações sem permissão, mesmo que o pedido seja feito diretamente à API.
- No painel, as secções sem permissão não aparecem e as rotas redirecionam para uma página de falta de permissão.

### Demonstração

#### US30. Explorar o projeto sem barreiras

**Como** pessoa que avalia o projeto, **quero** experimentar o painel de administração sem precisar de backend nem de conta, **para** avaliar o trabalho rapidamente, mesmo que o servidor esteja desligado.

*Requisitos:* RF40, RF41 · *Casos de uso:* UC20 a UC29

**Critérios de aceitação**

- Na página de início de sessão há uma opção para entrar no painel em modo de demonstração.
- O modo de demonstração funciona com dados simulados, sem chamar o backend.
- Com a simulação ligada no backend, as encomendas e as devoluções avançam sozinhas pelos estados.

## Resumo e rastreabilidade

30 user stories.

| Story | Persona | Requisitos | Casos de uso |
|---|---|---|---|
| US01 Registar-me | Visitante | RF01 | UC01 |
| US02 Iniciar sessão e mantê-la | Visitante | RF02, RF03, RF13 | UC02 |
| US03 Terminar sessão | Cliente | RF04 | UC03 |
| US04 Alterar a palavra-passe | Cliente | RF05 | UC04 |
| US05 Ver e editar o meu perfil | Cliente | RF06 | UC05 |
| US06 Explorar o catálogo | Visitante | RF07, RF09 | UC06 |
| US07 Pesquisar produtos | Visitante | RF08 | UC06 |
| US08 Ver o detalhe de um produto | Visitante | RF10 | UC07 |
| US09 Ler as reviews | Visitante | RF11 | UC07 |
| US10 Gerir o carrinho | Visitante | RF12, RF13 | UC08 |
| US11 Usar um código de desconto | Visitante | RF14 | UC08 |
| US12 Guardar produtos na lista de desejos | Visitante | RF15 | UC09 |
| US13 Escolher o envio | Cliente | RF16 | UC10 |
| US14 Pagar com segurança | Cliente | RF17, RF18, RF19, RF20 | UC10 |
| US15 Acompanhar as minhas encomendas | Cliente | RF21 | UC11 |
| US16 Cancelar uma encomenda | Cliente | RF22 | UC12 |
| US17 Devolver artigos | Cliente | RF23, RF24 | UC13 |
| US18 Avaliar um produto | Cliente | RF25 | UC14 |
| US19 Ver como o negócio está a correr | Gestor | RF26 | UC20 |
| US20 Gerir o catálogo | Merchandiser | RF27, RF28 | UC21 |
| US21 Gerir o stock | Logística | RF29 | UC22 |
| US22 Preparar e enviar encomendas | Logística | RF30, RF31, RF32 | UC23 |
| US23 Tratar devoluções | Suporte | RF33 | UC24 |
| US24 Gerir códigos de desconto | Merchandiser | RF34 | UC25 |
| US25 Consultar clientes | Suporte | RF35 | UC26 |
| US26 Moderar reviews | Suporte | RF36 | UC27 |
| US27 Gerir a equipa | Administrador | RF37 | UC28 |
| US28 Consultar a auditoria | Gestor | RF38 | UC29 |
| US29 Limitar o acesso por cargo | Administrador | RF39 | UC20 a UC29 |
| US30 Explorar o projeto sem barreiras | Pessoa que avalia o projeto | RF40, RF41 | UC20 a UC29 |

Os requisitos estão em [requisitos](requirements.md), os casos de uso em [casos de uso](use-cases.md) e os fluxos mais complexos em [diagramas de sequência](sequence-diagrams.md).
