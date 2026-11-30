# Documento de Visão

## 1. Introdução

O **VELO_CITI** é uma loja online de roupa urbana técnica (*urban technical streetwear*), construída de ponta a ponta como **projeto de portfólio**. Inclui uma loja para clientes, um painel de administração para a equipa e a integração com serviços reais de pagamento e envios, em modo de teste.

Este documento diz **o que o sistema é, para quem é, o que inclui e o que não inclui**. Os detalhes estão nos outros documentos, indicados em cada secção.

### Nota sobre o contexto

O projeto não tem cliente nem encomendante externo: foi concebido e desenvolvido pelo autor para demonstrar competências de engenharia de software. Por isso, os "stakeholders" e as necessidades descritas aqui são **os de uma loja online real**, usados como cenário realista. O sistema está pensado e implementado como se essa loja existisse, mas é uma demonstração.

## 2. Objetivo

**Objetivo do produto:** permitir que uma loja de moda venda online, do catálogo ao pós-venda, e que a sua equipa a opere sem ferramentas externas.

**Objetivo do projeto:** demonstrar, num único sistema funcional e testado, o ciclo completo de uma aplicação web profissional:

- uma API REST com regras de negócio reais (stock, pagamentos, envios, devoluções);
- autenticação e autorização por cargos e permissões;
- integração com serviços externos (Stripe, Shippo, Cloudinary);
- um frontend moderno com loja e painel de administração;
- testes automáticos, integração contínua e implantação na nuvem;
- documentação de engenharia (esta pasta).

## 3. Problema e oportunidade

Uma loja pequena de moda precisa de resolver, ao mesmo tempo, vários problemas que se influenciam uns aos outros:

| Problema | Como o sistema responde |
|---|---|
| Vender produtos com tamanhos e cores sem vender o que não existe | Stock por variante (tamanho e cor), reservado no início da compra e devolvido se esta não se concluir |
| Cobrar sem guardar dados de cartão | Pagamento na página da Stripe: o VELO_CITI nunca vê o cartão |
| Calcular o envio certo para cada encomenda | Taxas pedidas à Shippo, com base no peso e nas dimensões reais das variantes, e etiquetas compradas por caixa |
| Tratar devoluções sem erros de dinheiro | Fluxo com estados, prazo de 14 dias e cálculo automático do reembolso |
| Dar a cada pessoa da equipa só o acesso de que precisa | Seis cargos com permissões fixas, verificadas no servidor |
| Saber quem mudou o quê | Registo de auditoria das ações da equipa |

## 4. Âmbito

### 4.1. Dentro do âmbito

**Loja (clientes e visitantes)**

- Registo, início e fim de sessão, alteração de palavra-passe e edição do perfil.
- Catálogo com listagens, destaques, promoções, mais vendidos, melhor avaliados e pesquisa.
- Detalhe do produto com variantes, imagens, produtos relacionados e reviews.
- Carrinho e lista de desejos (também para visitantes, fundidos ao iniciar sessão).
- Códigos de desconto.
- Compra com escolha da taxa de envio e pagamento na Stripe.
- Consulta de encomendas e do rastreio, cancelamento antes da preparação e devolução até 14 dias depois da entrega.
- Reviews de produtos comprados.

**Painel de administração (equipa)**

- Métricas do negócio (vendas, encomendas por estado, produtos mais vendidos, stock baixo, devoluções por tratar).
- Gestão de produtos, variantes e imagens.
- Gestão de stock com ajustes.
- Tratamento de encomendas, etiquetas e envios.
- Tratamento de devoluções, do pedido ao reembolso.
- Códigos de desconto, clientes, reviews, equipa e registo de auditoria.
- Seis cargos com permissões diferentes.

**Demonstração**

- Dados de exemplo para o catálogo.
- Modo de demonstração do painel, que funciona sem backend.
- Simulação da logística e das devoluções, para ver uma encomenda percorrer todos os estados.

Os casos de uso estão em [casos de uso](use-cases.md) e os requisitos em [requisitos](requirements.md).

### 4.2. Fora do âmbito

Estas funcionalidades **não existem**, e não são promessa de trabalho futuro:

- Recuperação de palavra-passe e verificação do email.
- Envio de emails ou notificações (confirmação de encomenda, estado do envio).
- Pagamentos reais: a Stripe corre em modo de teste e a Shippo não cobra etiquetas reais.
- Várias moedas ou vários idiomas: a loja tem uma moeda (configurada) e a interface está em inglês.
- Aplicações móveis nativas.
- Gestão de fornecedores, compras ou faturação fiscal.
- Configurações da loja editáveis no painel (identidade, regras de envio gratuito, taxas fixas), que existiam no protótipo e não foram implementadas. Ver [protótipos](prototypes.md).

## 5. Stakeholders

| Stakeholder | Interesse no sistema |
|---|---|
| **Clientes** | Comprar com segurança, acompanhar as encomendas, devolver o que não serve |
| **Dono ou gestor da loja** | Ver como o negócio está a correr e controlar quem faz o quê |
| **Suporte** | Tratar devoluções e responder a clientes, com acesso a encomendas, clientes e reviews |
| **Logística** | Preparar e enviar encomendas e manter o stock certo |
| **Merchandising** | Manter o catálogo, os preços, as promoções e as reviews |
| **Quem avalia o projeto** (recrutadores, equipas técnicas) | Perceber a qualidade técnica do trabalho: código, testes, documentação e decisões |
| **Autor** | Construir e demonstrar o projeto |

Os cargos da equipa correspondem aos atores descritos em [casos de uso](use-cases.md).

## 6. Equipa

| Papel | Pessoa |
|---|---|
| Autor | [Diogo Vieira](https://github.com/xXD4rkSoulXx), desenvolvimento individual: backend, frontend, testes, implantação e documentação |

## 7. Características do sistema

| Característica | Descrição |
|---|---|
| **Loja e painel na mesma aplicação** | O frontend serve a loja e o painel (`/admin`), com rotas protegidas por permissão |
| **Variantes com stock próprio** | Cada produto tem variantes (tamanho e cor) com stock, desconto e dimensões próprios |
| **Reserva de stock** | O stock desce quando a compra começa e volta se esta não se concluir |
| **Pagamento externo** | Pagamento na página da Stripe, confirmado por webhook |
| **Envios reais por caixa** | Os artigos são agrupados em caixas, com taxas e etiquetas por caixa através da Shippo |
| **Ciclo de vida de encomendas e devoluções** | Estados bem definidos, com transições atómicas na base de dados |
| **Cargos e permissões** | Seis cargos, 17 permissões, verificadas no servidor |
| **Auditoria** | Registo das ações da equipa |
| **Modo de demonstração** | O painel pode ser explorado sem backend |
| **Testes automáticos e CI** | Testes de serviços, controladores e repositórios, e verificação em cada push |

## 8. Arquitetura de referência

```mermaid
flowchart LR
    U([Utilizador]) --> FE[Frontend<br/>React na Vercel]
    FE -->|/api| BE[Backend<br/>Spring Boot no Railway]
    BE --> DB[(PostgreSQL<br/>Neon)]
    BE --> ST[Stripe]
    BE --> SH[Shippo]
    BE --> CL[Cloudinary]
```

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Zustand, React Hook Form e Zod |
| Backend | Java 25, Spring Boot 4.1 (Web MVC, Security, Data JPA, Validation, OAuth2 Resource Server), Flyway |
| Base de dados | PostgreSQL (Neon) |
| Integrações | Stripe (pagamentos), Shippo (envios), Cloudinary (imagens) |
| Testes | JUnit e Mockito, Testcontainers (backend), Vitest e Testing Library (frontend) |
| Implantação | Vercel (frontend), Railway (backend em Docker), GitHub Actions (CI) |

O detalhe está em [arquitetura](architecture.md) e a justificação das escolhas em [decisões de arquitetura](architecture-decisions.md).

## 9. Restrições

| Restrição | Efeito |
|---|---|
| **Planos gratuitos** (Vercel, Railway, Neon) | O backend pode estar desligado ou demorar a arrancar; há pouca memória e poucas ligações à base de dados. As tarefas agendadas só trabalham quando há tráfego |
| **Serviços externos em modo de teste** | Sem dinheiro real nem etiquetas reais. Os pagamentos usam cartões de teste da Stripe |
| **Autor único** | O âmbito foi escolhido para ser terminável e testável por uma só pessoa |
| **Imagens de demonstração** | Os produtos usam imagens geradas por código, não fotografia real |
| **Licença** | O código pode ser lido e estudado, mas o uso comercial não é permitido (PolyForm Noncommercial 1.0.0) |
| **Tecnologia** | Java 25 e Spring Boot 4: versões recentes, com menos exemplos e documentação disponíveis |

## 10. Relação com os outros documentos

| Documento | O que acrescenta |
|---|---|
| [Requisitos](requirements.md) | O que o sistema tem de fazer e de cumprir |
| [User stories](user-stories.md) | As necessidades dos utilizadores, com critérios de aceitação |
| [Casos de uso](use-cases.md) | Quem faz o quê e com que permissões |
| [Arquitetura](architecture.md) | Onde corre cada peça |
| [Diagramas de sequência](sequence-diagrams.md) | Os fluxos principais, passo a passo |
| [Diagrama de classes](class-diagram.md) e [modelo de dados](data-model.md) | O domínio e a base de dados |
| [Protótipos](prototypes.md) | O desenho inicial e o que mudou |
| [Decisões de arquitetura](architecture-decisions.md), [segurança](security.md), [testes](testing-strategy.md) | O porquê das escolhas |
