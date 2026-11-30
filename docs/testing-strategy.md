# Estratégia de testes

Este documento explica **o que o VELO_CITI testa, como e porquê**, com os números reais da última execução e os defeitos que os testes apanharam. Os testes não existem para chegar a uma percentagem: existem onde há **lógica ou risco**.

Para as regras que os testes protegem ver [segurança](security.md) e [requisitos](requirements.md). Para a escolha de PostgreSQL real nos testes ver [decisões de arquitetura](architecture-decisions.md) (decisão 17).

## Resumo

| | Ficheiros | Testes executados | Como corre |
|---|---|---|---|
| Backend, testes unitários e de controladores | maioria dos 104 | **978** | `mvnw verify` (Surefire) |
| Backend, testes de integração com PostgreSQL | restantes dos 104 | **203** | `mvnw verify` (Failsafe) |
| Frontend | 209 | **1653** | `npm run test:run` |
| **Total** | | **2834** | |

Última execução: 0 falhas, 0 erros, 0 ignorados. O build completo do backend, com os testes de integração, demora cerca de 38 segundos (os de persistência, 14). Os números são de 29 de novembro de 2026 e não são uma meta: mudam sempre que se acrescenta ou remove um teste. Os 978 do backend contam cada caso de um teste parametrizado (só as permissões do painel de administração são 192).

## O critério: testar onde há lógica ou risco

A pergunta para cada classe é: **se isto estiver errado, alguém repara?** Se a resposta for "não, até ser tarde", testa-se. Se for código sem decisões, não.

**Testa-se:**

- regras de negócio (estados da encomenda, devoluções, descontos, embalagem das encomendas);
- segurança (quem pode entrar, o que cada papel pode fazer, sessões, CSRF, CORS);
- consultas escritas à mão (eliminações, atualizações condicionais, `EXISTS`, agregações do painel) e os filtros de pesquisa;
- fronteiras com o exterior (Stripe, Shippo, Cloudinary, imagens);
- transformações que podem perder dados (mapeadores, geração do PDF).

**Não se testa:**

- consultas derivadas do Spring Data (`findByEmail` e semelhantes): o nome é a consulta, e testá-las seria testar o Spring;
- getters, setters e código gerado pelo Lombok;
- configuração que só liga peças, sem decisões.

Isto explica porque a cobertura medida não é um objetivo do projeto: um número alto com testes que não verificam nada seria pior do que um número menor com testes que verificam o que importa.

## As camadas do backend

| Camada | O que prova | Ferramentas | Onde |
|---|---|---|---|
| Serviços | Regras de negócio, com tudo à volta simulado | JUnit 5, Mockito, AssertJ | `service/`, `service/admin/` |
| Controladores | Rotas, permissões, validação e códigos de erro, sem base de dados | `@WebMvcTest`, MockMvc, Spring Security Test | `controller/`, `controller/admin/` |
| Segurança | Cadeia de filtros, CSRF, CORS, tokens | MockMvc, testes unitários | `security/` |
| Repositórios | Consultas escritas à mão e filtros, contra PostgreSQL real | `@DataJpaTest`, Testcontainers | `persistence/` |
| Esquema | As migrações Flyway criam o esquema que o código espera | Testcontainers | `persistence/FlywayMigrationIT` |
| Peças isoladas | Mapeadores, enumerados, PDF, armazenamento de imagens, agendadores, clientes Stripe e Shippo | JUnit 5, AssertJ | `mapper/`, `enums/`, `pdf/`, `storage/`, `scheduler/`, `integration/` |

### Dois tipos de teste, dois momentos

O Maven separa os testes em duas fases:

- **Surefire** corre os testes unitários e de controladores. São rápidos e não precisam de Docker.
- **Failsafe** corre os testes de integração (`*IT`), que levantam um PostgreSQL real num contentor. Precisam do Docker aberto.

`mvnw verify` corre as duas por ordem. Os ficheiros de integração têm o sufixo `IT` e vivem em `persistence/`.

### Testes de controladores: uma base comum

Todos os testes de controladores herdam de `ControllerSecurityTestBase`, que levanta só a camada web, simula todos os serviços e importa a configuração de segurança e de CORS verdadeiras. Assim, cada teste passa pelos **filtros reais** e não por uma versão simplificada. O auxiliar `bearer(...)` cria tokens com as permissões pedidas.

### Testes de persistência: PostgreSQL real

Os testes de repositórios herdam de `AbstractIntegrationTest` e correm numa transação revertida no fim de cada teste. O esquema vem das migrações Flyway, as mesmas de produção, e `ddl-auto` está em `validate`. Testa-se com PostgreSQL 17 (`postgres:17-alpine`) porque algumas regras só se verificam de verdade ali: restrições únicas (`uk_product_size_color`, `uk_product_featured_slot`), o desconto de stock atómico e as agregações por dia.

### Serviços com transação real

Há uma exceção deliberada à regra "os serviços testam-se com simulações": o `RefreshTokenServiceIT`. Quando se deteta a **reutilização de um refresh token**, o serviço apaga todas as sessões e lança uma exceção. Se a transação fizesse rollback, as sessões voltavam a existir e a defesa não funcionava. A anotação `noRollbackFor` impede isso, mas **só uma transação verdadeira o prova**: com simulações o teste passaria sempre. Por isso este serviço tem um teste de integração, e só os serviços que dependem de comportamento transacional (`noRollbackFor`, `REQUIRES_NEW`, `Propagation.MANDATORY`) o terão.

## A administração em três camadas

O painel de administração tem 12 áreas (controladores) e 5 papéis de equipa com permissões diferentes (apoio, expedição, merchandising, gestor e administrador). Cada rota é protegida em três camadas independentes, e cada uma tem os seus testes:

| Camada | Pergunta | Teste |
|---|---|---|
| Quem pode entrar | Cada papel acede às rotas certas e é recusado nas outras? | `AdminPermissionsSecurityTest` (192 casos) |
| O que o pedido aceita | A validação rejeita dados maus com o código certo? Os controladores devolvem o formato esperado? | `AdminRequestValidationTest` (26), `Admin*ControllerTest` |
| O que a regra decide | As transições de estado, os totais, o stock e o registo de auditoria estão corretos? | `Admin*ServiceTest` (por exemplo, 34 em `AdminOrderServiceTest`) |

Depois destas, `AdminDashboardQueriesIT` valida as agregações do painel contra dados reais.

A vantagem de separar é a **localização do erro**: se um teste de permissões falha, o problema é a regra de acesso; se falha um teste de serviço, é a lógica. Misturar tudo num só teste esconderia a causa.

## O frontend

O frontend usa Vitest com Testing Library e MSW, que simula a API ao nível da rede. Os componentes são testados como o utilizador os usa (clicar, escrever, ver o resultado) e não pela sua implementação interna. São 1653 testes em 209 ficheiros, a correr em segundos.

## Integração contínua

Dois fluxos do GitHub Actions correm em **cada push e pull request**:

- **Backend CI:** `mvnw clean verify` com JDK 25. Se falhar, os relatórios dos testes ficam guardados como artefacto.
- **Frontend CI:** instalação limpa, lint, verificação de formatação (Prettier), testes e build de produção.

O Docker já vem instalado nas máquinas do GitHub, por isso os testes de integração correm sem configuração extra.

Para além disto, o Sonar analisa o código durante o desenvolvimento e as suas regras moldaram o estilo dos testes: um só ponto que lança exceção por `assertThatThrownBy`, sem parâmetros que tenham sempre o mesmo valor, sem asserções redundantes e com asserções encadeadas sobre o mesmo objeto.

## Limitações conhecidas

- **O filtro do refresh depende do `servletPath`.** O `RefreshRequestHeaderFilter` decide se se aplica lendo `getServletPath()`. Numa aplicação na raiz funciona, mas se houvesse um *context path* ou outro mapeamento do servlet, a proteção desligava-se sem erro. Em testes com MockMvc, o `servletPath` vem vazio, por isso os testes têm de o indicar à mão. A alternativa seria um `RequestMatcher` do Spring Security; fica registada como melhoria possível.
- **Não há testes de ponta a ponta no navegador** (Playwright, Cypress). A cadeia completa (frontend, API, pagamentos) verifica-se à mão no ambiente de teste.
- **Stripe e Shippo são testados nas fronteiras**, com respostas simuladas em `StripeApiClientTest` e `ShippoApiClientTest`. O teste real corre manualmente no modo de teste de cada serviço (ver o [README](../README.md) para os cartões de teste).
- **Não há medição de cobertura** (JaCoCo), por escolha: ver o critério no início.
- **Os agendadores** são testados na lógica (`OrderExpirationSchedulerTest`), não no disparo temporizado.

## Como correr os testes

```
# Backend (precisa do Docker aberto para os testes de integração)
cd backend
mvnw verify

# Frontend
cd frontend
npm run test:run
```

No PowerShell, o comando do Maven é `.\mvnw verify`.
