# Backlog de Gestão do Projeto — Sabor Criollo PWA

| Campo | Valor |
|---|---|
| **Projeto** | Sabor Criollo — PWA de Comidas e Bebidas Venezuelanas |
| **Versão Base** | MVP `v1.0` (`sabor-criollo-v12` em `main` / `https://caribean-coffe.web.app` aguardando redeploy) |
| **Data** | 29/12/2026 |
| **Metodologia Sugerida** | Scrum / Kanban com sprints de 2 semanas |
| **Escala de Estimativa** | Story Points (Fibonacci: `1, 2, 3, 5, 8, 13`) |
| **Priorização** | `P0` Crítica (bloqueador/risco) • `P1` Alta (core) • `P2` Média (crescimento) • `P3` Baixa (expansão) |

---

## 1. Visão Geral dos Épicos

| Código | Épico | Itens | Pontos Totais | Foco Principal |
|---|---|---:|---:|---|
| **E1 — SEC** | Segurança & Governança | 7 | 31 | Zero-Trust, Custom Claims, Firestore Rules, LGPD, CI/CD seguro |
| **E2 — DB** | Banco de Dados (Firebase) | 9 | 52 | Cloud Firestore, Storage, `localStorage` resiliente, repositórios, transações, CRM, faturamento, fornecedores |
| **E3 — SAL** | Sistema de Venda & Operação | 7 | 36 | Checkout real, orçamentos → pedido, cupons, frete, KDS/fila em tempo real |
| **E4 — PAY** | Passarela de Pagamento | 6 | 34 | Pix, cartão de crédito/débito, webhooks idempotentes, conciliação e estorno |
| **E5 — SOC** | Redes Sociais & Marketing | 5 | 21 | Open Graph/SEO, Instagram/TikTok catalog, compartilhamento, analytics/pixel |
| **E6 — WA** | Integração com WhatsApp | 6 | 31 | Pedido formatado via link, WhatsApp Cloud API, status automático e recuperação 10 min |
| **E7 — AI** | AI Agent (Atendimento & Vendas) | 6 | 37 | Assistente multilíngue PT/ES/EN, recomendação, cotação, dúvidas e handoff humano |
| **Total** | **7 Épicos** | **46 itens** | **242 pts** | Evolução completa de MVP local para operação escalável |

### Mapa de Dependências e Ondas de Entrega

```mermaid
flowchart LR
    W1["Onda 1 — Fundação Segura<br/>(SEC + DB Core)"] --> W2["Onda 2 — Vendas & Pagamentos<br/>(SAL + PAY + DB Comercial)"]
    W2 --> W3["Onda 3 — Canais & Crescimento<br/>(WA + SOC)"]
    W3 --> W4["Onda 4 — Inteligência & Escala<br/>(AI Agent + Automação)"]
```

---

## 2. Legenda de Status

- `✅ Done (MVP)` — Já implementado no MVP local/produção atual
- `🟡 Parcial` — Base pronta; falta conexão com back-end/produção
- `📋 Backlog` — Não iniciado

---

## 3. Épico E1 — Segurança & Governança (`SEC`)

| ID | Título | Prior. | Pts | Status | Dependências |
|---|---|---:|---:|---|---|
| **SEC-01** | Ativar GitHub Actions seguro (permissões + SHA pinning) | `P0` | 3 | 🟡 Parcial | — |
| **SEC-02** | Rotacionar credenciais/tokens CLI e configurar Service Account | `P0` | 2 | 📋 Backlog | — |
| **SEC-03** | Implementar Firebase Custom Claims (`admin` / `staff` / `client`) | `P0` | 5 | 📋 Backlog | DB-01 |
| **SEC-04** | Escrever e publicar `firestore.rules` e `storage.rules` | `P0` | 8 | 📋 Backlog | SEC-03, DB-02 |
| **SEC-05** | Ativar Firebase App Check (reCAPTCHA v3 / Enterprise) | `P1` | 3 | 📋 Backlog | DB-01 |
| **SEC-06** | Adequação LGPD (consentimento, exportação e exclusão de conta) | `P1` | 5 | 📋 Backlog | DB-03 |
| **SEC-07** | Cabeçalhos HTTP de segurança (CSP, HSTS, X-Frame-Options) e auditoria XSS | `P1` | 5 | 🟡 Parcial *(PR `#7` mesclado; pendente redeploy)* | — |

### Histórias e Critérios de Aceite (Principais)
- **SEC-01:** *Como responsável técnico, quero os workflows do GitHub Actions aprovados com SHAs fixados e secrets configurados para evitar falhas de pipeline e ataques de supply chain.*
  - **CA:** `FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE` configurado em Repository Secrets (permissões atuais do repo: `allowed_actions: "all"`, `sha_pinning_required: false`); actions externas fixadas por SHA se desejado.
- **SEC-02:** *Como administrador, quero revogar tokens CLI antigos (`1//...`) e usar somente Service Account com menor privilégio (`roles/firebasehosting.admin`).*
  - **CA:** nenhum token em histórico local/chat ativo; deploy CI/CD funcionando via Service Account.
- **SEC-03:** *Como sistema, quero controlar o papel `admin` exclusivamente via Cloud Function (`setUserRole`) e Custom Claims para impedir escalonamento de privilégio pelo cliente.*
  - **CA:** alteração manual de `users/{uid}.role` no console/cliente não concede acesso às rotas ou coleções admin.
- **SEC-04:** *Como proprietário, quero regras `firestore.rules` validando autenticação, propriedade do dado e imutabilidade de `stock_movements` e `audit_logs`.*
  - **CA:** testes com Firebase Emulator Suite cobrem acesso permitido/negado para visitante, cliente e admin; `update`/`delete` bloqueados nos logs.
- **SEC-06:** *Como cliente, quero visualizar termos, gerenciar consentimento de mensagens e solicitar exportação/anonimização dos meus dados.*
  - **CA:** opção em `#account` exporta dados do usuário (JSON) e solicita exclusão/anonimização preservando registros fiscais obrigatórios.

---

## 4. Épico E2 — Banco de Dados Firebase (`DB`)

*(Referência técnica: [PROPOSTA_BANCO_FIREBASE.md](./PROPOSTA_BANCO_FIREBASE.md))*

| ID | Título | Prior. | Pts | Status | Dependências |
|---|---|---:|---:|---|---|
| **DB-01** | Habilitar Cloud Firestore API e provisionar banco (`southamerica-east1`) | `P0` | 3 | 📋 Backlog | — |
| **DB-02** | Criar camada Repository + Adapter (`js/data/`) com fallback local | `P0` | 8 | 📋 Backlog | DB-01 |
| **DB-03** | Migrar `users`, `products` e `stock_movements` para Firestore | `P0` | 8 | 🟡 Parcial | DB-02, SEC-03 |
| **DB-04** | Migrar upload de fotos de produtos para Firebase Storage | `P1` | 5 | 📋 Backlog | DB-01, SEC-04 |
| **DB-05** | Implementar módulo `customers` (CRM separado de `users`) | `P1` | 5 | 📋 Backlog | DB-02 |
| **DB-06** | Implementar `suppliers` e `purchase_orders` (fornecedores + entrada de estoque) | `P2` | 8 | 📋 Backlog | DB-03 |
| **DB-07** | Implementar `billing_entries` (receitas/despesas) e `analytics_daily/monthly` (CQRS) | `P1` | 8 | 📋 Backlog | DB-03, SAL-01 |
| **DB-08** | Configurar índices (`firestore.indexes.json`), paginação por cursor e backup diário | `P1` | 2 | 📋 Backlog | DB-03 |
| **DB-09** | Gerenciamento resiliente de `localStorage` (versionamento, quota, limpeza e sincronização) | `P1` | 5 | 📋 Backlog | DB-02 |

### Critérios de Aceite (Destaques)
- **DB-02:** `app.js`, `auth-ui.js` e `stock-ui.js` consomem repositórios assíncronos (`LocalAdapter` / `FirestoreAdapter`) sem acoplar lógica de DOM às chamadas do SDK.
- **DB-03:** alterações de estoque feitas em um dispositivo refletem em tempo real (`onSnapshot`) em outro dispositivo; `stock_movements` mantém usuário, e-mail, perfil, motivo e timestamp do servidor (`serverTimestamp()`).
- **DB-04:** fotos deixam de ser salvas em Base64 no `localStorage`; URL otimizada (`thumb` + original) salva em `products/{id}.image`.
- **DB-06:** receber uma `purchase_order` incrementa `stockQty`, cria `stock_movements` (`entrada`) e lança despesa `payable` em `billing_entries` via `runTransaction`.
- **DB-07:** KPIs mensais no Dashboard carregam com **1 única leitura** via `analytics_monthly/{YYYY-MM}`.
- **DB-09:** *Como sistema/administrador, quero uma camada centralizada para `localStorage` com versionamento, tratamento de erros/quota, limpeza e backup local para garantir estabilidade offline e transição segura para o Firestore.*
  - Utilitário central (`storage.js`) com `try/catch` para `QuotaExceededError`, JSON corrompido e modo anônimo/restrito sem quebrar a aplicação.
  - Versionamento de schema (`sc_schema_version`) com migração automática de chaves legadas e limpeza de chaves órfãs.
  - Expiração/TTL para dados temporários (ex.: `sc_cart_last_activity`, `sc_reminder_shown_for`) e retenção controlada para logs locais (`sc_audit_v1`, `sc_stock_logs_v1`).
  - Indicador de uso de armazenamento no `#admin` (modo local), com opções de **exportar/restaurar backup JSON** e **resetar dados demo** (mediante confirmação).
  - Limpeza automática de dados sensíveis do `localStorage` ao migrar para Firebase Auth/Firestore (mantendo apenas preferências não sensíveis como `sc_lang` e carrinho offline).

---

## 5. Épico E3 — Sistema de Venda & Operação (`SAL`)

| ID | Título | Prior. | Pts | Status | Dependências |
|---|---|---:|---:|---|---|
| **SAL-01** | Checkout transacional real (`orders` + baixa estoque + `counters/orders`) | `P0` | 8 | 🟡 Parcial | DB-03 |
| **SAL-02** | Fluxo completo de **Orçamentos** (`quotes`) + conversão em 1 clique para pedido | `P1` | 8 | 📋 Backlog | DB-05, SAL-01 |
| **SAL-03** | Motor de cupons de desconto, combos promocionais e pedidos mínimos | `P2` | 5 | 📋 Backlog | SAL-01 |
| **SAL-04** | Cálculo dinâmico de frete por bairro/CEP/distância e horário de atendimento | `P1` | 5 | 📋 Backlog | SAL-01 |
| **SAL-05** | Painel operacional de pedidos (fila em tempo real / KDS simplificado + som) | `P1` | 5 | 🟡 Parcial | SAL-01 |
| **SAL-06** | Comprovante/resumo imprimível de pedido e orçamento (PDF/térmica 80mm) | `P2` | 3 | 📋 Backlog | SAL-01, SAL-02 |
| **SAL-07** | Lembrete de carrinho abandonado (10 min) sincronizado entre abas/sessões | `P2` | 2 | 🟡 Parcial | — |

### Critérios de Aceite (Destaques)
- **SAL-01:** nenhuma venda permite saldo negativo em concorrência; `unitPrice`, `unitCostSnapshot` e `customerSnapshot` ficam congelados no documento do pedido.
- **SAL-02:** orçamento criado para festas/catering tem validade (`validUntil`), status (`draft → sent → approved → converted`) e botão **Converter em pedido** transacional.
- **SAL-05:** novos pedidos aparecem automaticamente na aba **Pedidos** sem F5, com filtros por status e atualização de etapa (`Recebido → Em preparo → Em entrega → Entregue`).

---

## 6. Épico E4 — Passarela de Pagamento (`PAY`)

| ID | Título | Prior. | Pts | Status | Dependências |
|---|---|---:|---:|---|---|
| **PAY-01** | Definir e integrar gateway (ex.: **Mercado Pago**, **Asaas** ou **Stripe**) | `P0` | 8 | 📋 Backlog | SAL-01, SEC-03 |
| **PAY-02** | Pagamento via **Pix** (QR Code dinâmico + Copia e Cola + expiração) | `P0` | 8 | 📋 Backlog | PAY-01 |
| **PAY-03** | Pagamento via **Cartão de crédito/débito** (tokenização segura, sem tocar PAN) | `P1` | 8 | 📋 Backlog | PAY-01 |
| **PAY-04** | Webhooks idempotentes via Cloud Functions v2 (confirmação automática) | `P0` | 5 | 📋 Backlog | PAY-01, DB-07 |
| **PAY-05** | Conciliação financeira automática em `billing_entries` + controle de taxas | `P1` | 3 | 📋 Backlog | PAY-04 |
| **PAY-06** | Fluxo de cancelamento, estorno e reenvio de link de pagamento (admin) | `P2` | 2 | 📋 Backlog | PAY-04 |

### Critérios de Aceite (Destaques)
- **PAY-02:** ao escolher Pix, o cliente recebe QR Code válido com expiração (ex.: 15 min) e o pedido muda automaticamente de `pending` para `paid` assim que o webhook confirma o pagamento.
- **PAY-03:** conformidade **PCI-DSS** usando Checkout/SDK oficial do gateway (zero dado de cartão salvo no Firestore).
- **PAY-04:** validação criptográfica da assinatura do webhook + chave de idempotência para evitar baixa ou receita duplicada.
- **PAY-05:** registra valor bruto, taxa do gateway e valor líquido em `billing_entries`.

---

## 7. Épico E5 — Redes Sociais & Marketing (`SOC`)

| ID | Título | Prior. | Pts | Status | Dependências |
|---|---|---:|---:|---|---|
| **SOC-01** | Metatags Open Graph / Twitter Card / Schema.org (`Restaurant` + `Product`) | `P1` | 3 | 📋 Backlog | — |
| **SOC-02** | Links sociais, botão de compartilhamento de produto e link na bio otimizado | `P1` | 3 | 📋 Backlog | — |
| **SOC-03** | Integração com **Google Analytics 4 (GA4)** + **Meta Pixel** (eventos e-commerce) | `P1` | 5 | 📋 Backlog | SEC-06 |
| **SOC-04** | Feed de catálogo exportável (XML/CSV) para **Instagram Shopping / Meta Catalog** | `P2` | 5 | 📋 Backlog | DB-03 |
| **SOC-05** | Galeria/prova social (posts do Instagram + avaliações de clientes no `#home`) | `P3` | 5 | 📋 Backlog | DB-03 |

### Critérios de Aceite (Destaques)
- **SOC-01:** compartilhar link do site ou de um produto no WhatsApp/Instagram/Facebook exibe imagem, título e descrição ricos (no idioma correto).
- **SOC-03:** dispara eventos `view_item`, `add_to_cart`, `begin_checkout` e `purchase` somente após consentimento de cookies (LGPD).

---

## 8. Épico E6 — Integração com WhatsApp (`WA`)

| ID | Título | Prior. | Pts | Status | Dependências |
|---|---|---:|---:|---|---|
| **WA-01** | Checkout rápido via link `wa.me` com resumo do pedido formatado (PT/ES/EN) | `P0` | 3 | 📋 Backlog | SAL-01 |
| **WA-02** | Envio de orçamento aprovado/pendente em 1 clique pelo painel Admin | `P1` | 3 | 📋 Backlog | SAL-02 |
| **WA-03** | Integrar **WhatsApp Business Cloud API** (Meta) via Cloud Functions | `P1` | 8 | 📋 Backlog | SEC-02, DB-07 |
| **WA-04** | Notificações automáticas por template (pedido recebido, em preparo, saiu p/ entrega) | `P1` | 8 | 📋 Backlog | WA-03, SAL-05 |
| **WA-05** | Recuperação ativa de carrinho abandonado após **10 min** (com opt-in do usuário) | `P2` | 5 | 📋 Backlog | WA-03, SEC-06 |
| **WA-06** | Histórico de mensagens e status de entrega no perfil do cliente/admin | `P2` | 4 | 📋 Backlog | WA-03 |

### Critérios de Aceite (Destaques)
- **WA-01:** gera mensagem organizada com código `#SC-XXXX`, itens, variações, endereço/retirada, pagamento e total no idioma ativo do cliente.
- **WA-03 / WA-04:** tokens da Meta guardados em **Firebase Secret Manager** (nunca no front-end); respeita opt-in e templates aprovados pela Meta.
- **WA-05:** dispara no máximo **1 lembrete** por carrinho abandonado e interrompe imediatamente se o pedido for concluído antes do disparo.

---

## 9. Épico E7 — AI Agent de Atendimento & Vendas (`AI`)

| ID | Título | Prior. | Pts | Status | Dependências |
|---|---|---:|---:|---|---|
| **AI-01** | Definir arquitetura do agente (Gemini API / Vertex AI via Cloud Functions + RAG do catálogo) | `P1` | 5 | 📋 Backlog | DB-03 |
| **AI-02** | Widget de chat web na PWA (multilíngue `PT / ES / EN`, voz opcional) | `P1` | 8 | 📋 Backlog | AI-01 |
| **AI-03** | Ferramentas (function calling): buscar cardápio, checar estoque, sugerir combos e montar carrinho | `P1` | 8 | 📋 Backlog | AI-01, SAL-01 |
| **AI-04** | Conectar o mesmo AI Agent ao webhook do **WhatsApp Cloud API** | `P2` | 8 | 📋 Backlog | AI-01, WA-03 |
| **AI-05** | Pré-orçamento inteligente de eventos/catering (calcula bandejas por nº de pessoas) | `P2` | 5 | 📋 Backlog | AI-03, SAL-02 |
| **AI-06** | Guardrails, limite de custo/rate limit, log de conversas e **handoff para humano** | `P0` | 3 | 📋 Backlog | AI-01 |

### Critérios de Aceite (Destaques)
- **AI-01 / AI-03:** o agente **nunca** inventa preços ou disponibilidade — consulta sempre o estado real de `products` e `stockQty` via ferramentas controladas no back-end.
- **AI-02:** responde automaticamente no mesmo idioma do cliente (`PT`, `ES` ou `EN`) e permite adicionar o combo sugerido direto ao carrinho com 1 toque.
- **AI-06:** chave da LLM armazenada exclusivamente em **Secret Manager**; bloqueio contra prompt injection e transferência imediata para atendente humano quando solicitado ou em reclamações/estornos.

---

## 10. Sugestão de Roadmap por Sprints (2 semanas cada)

| Sprint | Foco | Itens Sugeridos | Pontos |
|---|---|---|---:|
| **Sprint 1** | Segurança & Base Firestore | `SEC-01`, `SEC-02`, `SEC-07`, `DB-01`, `DB-02`, `WA-01` | 24 |
| **Sprint 2** | Dados em Nuvem & Regras | `SEC-03`, `SEC-04`, `SEC-05`, `DB-03`, `DB-04`, `DB-08`, `DB-09` | 36 |
| **Sprint 3** | Venda Real & Operação | `DB-05`, `SAL-01`, `SAL-04`, `SAL-05`, `SAL-07`, `SOC-01`, `SOC-02` | 31 |
| **Sprint 4** | Pagamentos & Financeiro | `PAY-01`, `PAY-02`, `PAY-04`, `PAY-05`, `DB-07` | 32 |
| **Sprint 5** | Cartão, Orçamentos & Compras | `PAY-03`, `PAY-06`, `SAL-02`, `SAL-06`, `DB-06`, `WA-02` | 32 |
| **Sprint 6** | WhatsApp API & Marketing | `WA-03`, `WA-04`, `WA-05`, `WA-06`, `SOC-03`, `SOC-04`, `SEC-06` | 40 |
| **Sprint 7** | AI Agent (Web + WhatsApp) | `AI-01`, `AI-02`, `AI-03`, `AI-06`, `SAL-03` | 29 |
| **Sprint 8** | Inteligência Avançada & Social | `AI-04`, `AI-05`, `SOC-05` | 18 |

---

## 11. Riscos Principais e Mitigações

| Risco | Impacto | Mitigação |
|---|---|---|
| Credenciais/tokens expostos no front-end ou Git | Crítico | Secret Manager (Cloud Functions) + GitHub Secrets + varredura CI + `SEC-01..04` |
| Custos inesperados de leitura Firestore / LLM | Alto | `analytics_daily/monthly`, paginação por cursor, rate limiting no AI Agent e alertas de budget no GCP |
| Divergência de estoque em vendas simultâneas | Alto | `runTransaction` obrigatório em `SAL-01` e `DB-06` |
| Bloqueio de número na Meta (WhatsApp) | Médio | Usar **Cloud API oficial**, templates aprovados e opt-in explícito (`LGPD`) |
| Alucinação de preço/prazo pelo AI Agent | Alto | *Function calling* sobre dados reais + guardrails + handoff humano (`AI-06`) |
| Falhas de webhook de pagamento | Alto | Validação de assinatura + idempotência + fila de reprocessamento (`PAY-04`) |

---

## 12. Definition of Ready (DoR) & Definition of Done (DoD)

- **DoR (pronto para entrar na sprint):** história clara, dependências resolvidas, critérios de aceite testáveis, impacto em `PT / ES / EN` e regras de segurança mapeadas.
- **DoD (pronto para produção):** código revisado via PR, CI verde (sintaxe, JSON, verificação de segredos), testado em mobile (`390px`) e desktop (`1280px`), traduções `PT/ES/EN` revisadas, `sw.js` atualizado se necessário, documentação atualizada e deploy validado em `https://caribean-coffe.web.app`.
