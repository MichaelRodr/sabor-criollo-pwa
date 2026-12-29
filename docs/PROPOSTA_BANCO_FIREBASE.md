# Proposta Técnica — Banco de Dados Firebase, Integração e Padrões de Projeto

| Campo | Valor |
|---|---|
| **Projeto** | Sabor Criollo PWA (`caribean-coffe`) |
| **Escopo** | Usuários, Produtos/Estoque, Pedidos, Faturamento, Orçamentos, Clientes e Fornecedores |
| **Data** | 29/12/2026 |
| **Status** | Proposta Técnica (pré-implementação) |
| **Diagnóstico atual do projeto Firebase** | `Cloud Firestore API` ainda **não habilitada** em `caribean-coffe` (nenhum banco provisionado) |

---

## 1. Diagnóstico do Estado Atual do Projeto

A PWA atual já possui uma separação modular favorável à migração para banco de dados em nuvem:

| Módulo atual | Persistência atual | Papel |
|---|---|---|
| `js/firebase-config.js` | `DEFAULT_FIREBASE_CONFIG` / `sc_firebase_config` | Adaptador modular **Firebase Auth v11.1.0** (`GoogleAuthProvider`) |
| `js/auth-store.js` | `sc_users_v1`, `sc_session_uid_v1`, `sc_orders_v1`, `sc_audit_v1` | Usuários, sessão, pedidos, auditoria geral |
| `js/stock-store.js` | `sc_stock_products_v1`, `sc_stock_logs_v1` | Produtos vivos (seed `js/products.js`), saldo, valor de estoque, logs |
| `js/app.js` | `sc_cart`, `sc_lang`, `sc_fulfillment`, `sc_cart_last_activity` | Vitrine, popup, carrinho e timer de 10 min |
| `js/sanitize.js` | Sem persistência (`firebase.json` aplica CSP/headers) | Helpers `escapeHtml()` e `sanitizeImageUrl()` contra XSS |
| `js/auth-ui.js` / `js/stock-ui.js` | DOM Vanilla + ES Modules | Telas de autenticação, perfil e abas do painel admin |

### Gargalos atuais que o banco Firebase resolve
1. **Sem compartilhamento multi-dispositivo:** dados em `localStorage` ficam presos ao navegador local.
2. **Imagens em Data URL (`stock-ui.js`):** comprimidas via Canvas no `localStorage` (limite ~5 MB por origem); devem migrar para **Firebase Storage**.
3. **RBAC apenas no cliente:** `role: 'admin'` hoje reside no `localStorage` — em produção precisa de **Firebase Custom Claims** + **Firestore Security Rules**.
4. **Falta de entidades financeiras e comerciais:** `customers` (CRM), `quotes` (orçamentos), `billing_entries` (faturamento/fluxo de caixa), `suppliers` (fornecedores) e `purchase_orders` (compras/entradas).
5. **Ausência de transações reais:** baixa de estoque + criação de pedido hoje são síncronas em memória; em concorrência multi-usuário exigem **transações atômicas**.

---

## 2. Escolha da Tecnologia de Banco no Firebase

| Critério | **Cloud Firestore** *(Recomendado agora)* | **Firebase Data Connect (PostgreSQL)** |
|---|---|---|
| Aderência à PWA atual | Alta — integra direto ao SDK Web v11.1.0 já usado em `firebase-config.js` | Média — exige schema GraphQL/SQL + geração de SDK + Cloud SQL |
| Tempo real (`onSnapshot`) | Nativo (estoque, fila de pedidos e auditoria ao vivo) | Suporte via queries/subscriptions GraphQL |
| Offline-first (PWA) | Nativo (`persistentLocalCache` + multi-tab) | Limitado |
| Custo inicial | Muito baixo (free tier generoso, pay-as-you-go) | Maior custo base (instância Cloud SQL) |
| Relatórios financeiros/fiscais complexos | Excelente com **pré-agregação (CQRS)** em `analytics_daily` / `monthly` | Excelente para `JOIN`s SQL pesados, contabilidade e NF-e |

**Recomendação:** iniciar com **Cloud Firestore** (região **`southamerica-east1` — São Paulo** para menor latência no Brasil, edição **Enterprise** para novos bancos caso não exista instância prévia, seguindo o guia oficial do Firebase) combinado com **Firebase Storage** (fotos) e **Cloud Functions v2** (Custom Claims, agregações de faturamento e validação de servidor). Caso no futuro a operação evolua para ERP fiscal pesado, exportar eventos para BigQuery ou migrar apenas o núcleo contábil para Data Connect.

---

## 3. Modelagem de Dados (Cloud Firestore)

> **Princípio NoSQL adotado:** coleções de topo bem delimitadas, **snapshots imutáveis** em registros históricos (pedidos, faturas, orçamentos, movimentações), zero arrays de crescimento ilimitado (limite de `1 MiB` por documento) e **chaves estrangeiras denormalizadas** com campos mínimos de exibição.

### 3.1 Diagrama de Relacionamento das Coleções

```mermaid
erDiagram
    users ||--o| customers : "userId (opcional)"
    customers ||--o{ orders : "customerId"
    customers ||--o{ quotes : "customerId"
    suppliers ||--o{ products : "supplierId"
    suppliers ||--o{ purchase_orders : "supplierId"
    products ||--o{ stock_movements : "productId"
    quotes ||--o| orders : "convertedOrderId"
    orders ||--o{ billing_entries : "orderId (receita)"
    purchase_orders ||--o{ billing_entries : "purchaseOrderId (despesa)"
    orders ||--o{ stock_movements : "orderId (baixa)"
    purchase_orders ||--o{ stock_movements : "purchaseOrderId (entrada)"
```

### 3.2 Esquema das Coleções

#### 1. `users/{uid}` *(Contas de acesso — `uid` igual ao Firebase Auth)*
```json
{
  "name": "Carlos Mendoza",
  "email": "admin@saborcriollo.app",
  "phone": "+55 11 98888-1000",
  "photoURL": "",
  "provider": "google",
  "role": "admin",
  "status": "active",
  "customerId": "cust_abc123",
  "createdAt": "Timestamp",
  "lastLoginAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```
> **Segurança:** a autorização real lê `request.auth.token.role == 'admin'` (**Custom Claim**), nunca apenas o campo `role` editável no documento.

#### 2. `customers/{customerId}` *(CRM — Clientes, com ou sem login)*
Separar `customers` de `users` permite cadastrar clientes de catering/eventos/B2B sem obrigar criação de conta, e vincular `userId` quando o cliente se registra.
```json
{
  "userId": "uid_ou_null",
  "type": "pf",
  "document": "000.000.000-00",
  "name": "Maria Valentina",
  "email": "maria@exemplo.com",
  "phone": "+55 11 97777-2020",
  "defaultAddress": {
    "street": "Rua das Palmeiras",
    "number": "118",
    "complement": "",
    "neighborhood": "Bela Vista",
    "city": "São Paulo",
    "state": "SP",
    "zip": "01320-000"
  },
  "tags": ["vip", "eventos"],
  "stats": {
    "totalOrders": 5,
    "totalSpent": 342.50,
    "lastOrderAt": "Timestamp"
  },
  "notes": "Prefere guasacaca extra",
  "active": true,
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```

#### 3. `suppliers/{supplierId}` *(Fornecedores)*
```json
{
  "legalName": "Laticínios Llanero Ltda",
  "tradeName": "Llanero Queijos",
  "document": "00.000.000/0001-00",
  "category": "laticinios",
  "contactName": "Luis Herrera",
  "email": "comercial@llanero.example",
  "phone": "+55 11 90000-1111",
  "leadTimeDays": 2,
  "paymentTerms": "30 dias / Pix",
  "rating": 4.8,
  "status": "active",
  "notes": "",
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```

#### 4. `products/{productId}` *(Catálogo + Estoque vivo)*
Mantém compatibilidade direta com o esquema já existente em `js/stock-store.js`.
```json
{
  "sku": "TEQ-CLAS-06",
  "category": "savory",
  "classification": "Clássico",
  "featured": true,
  "active": true,
  "image": "https://firebasestorage.googleapis.com/...",
  "price": 24.90,
  "costPrice": 11.20,
  "stockQty": 28,
  "minStock": 8,
  "supplierId": "sup_llanero",
  "supplierName": "Llanero Queijos",
  "badge": { "key": "popular", "pt": "Mais pedido", "es": "Más pedido", "en": "Best seller" },
  "unit": { "pt": "6 unidades", "es": "6 unidades", "en": "6 pieces" },
  "name": { "pt": "Tequeños Clássicos de Queijo", "es": "...", "en": "..." },
  "shortDesc": { "pt": "...", "es": "...", "en": "..." },
  "fullDesc": { "pt": "...", "es": "...", "en": "..." },
  "tags": { "pt": ["Queijo branco"], "es": ["Queso blanco"], "en": ["White cheese"] },
  "options": [{ "id": "6un", "label": { "pt": "...", "es": "...", "en": "..." }, "delta": 0 }],
  "updatedAt": "Timestamp",
  "updatedBy": { "uid": "...", "name": "...", "email": "...", "role": "admin" }
}
```
> **Adição estratégica:** `costPrice` (custo unitário) permite calcular **margem bruta** e **valor de estoque a custo vs. venda** no módulo de Faturamento.

#### 5. `stock_movements/{movementId}` *(Ledger imutável — substitui `sc_stock_logs_v1`)*
```json
{
  "action": "adjust",
  "productId": "tequenos-clasicos",
  "productName": "Tequeños Clássicos de Queijo",
  "delta": 12,
  "beforeQty": 28,
  "afterQty": 40,
  "unitPrice": 24.90,
  "afterStockValue": 996.00,
  "reason": "Reposição semanal",
  "refType": "purchase_order",
  "refId": "po_0012",
  "user": { "uid": "...", "name": "...", "email": "...", "role": "admin" },
  "createdAt": "Timestamp"
}
```
*(Sem `update`/`delete` nas regras de segurança: trilha de auditoria append-only.)*

#### 6. `quotes/{quoteId}` *(Orçamentos — Catering, Eventos e Encomendas)*
```json
{
  "code": "ORC-2026-0042",
  "customerId": "cust_abc123",
  "customerSnapshot": { "name": "Empresa XYZ", "email": "...", "phone": "..." },
  "eventDate": "2027-01-20",
  "validUntil": "2027-01-05",
  "items": [
    {
      "productId": "tequenos-fiesta",
      "name": "Prato Festa Tequeños + Guasacaca",
      "optionLabel": "Misto Queijo + Goiabada",
      "qty": 4,
      "unitPrice": 53.90,
      "lineTotal": 215.60
    }
  ],
  "discount": 15.60,
  "deliveryFee": 0,
  "subtotal": 215.60,
  "total": 200.00,
  "status": "sent",
  "convertedOrderId": null,
  "notes": "Coffee break para 40 pessoas",
  "createdBy": { "uid": "...", "name": "..." },
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```
**Ciclo de vida:** `draft` → `sent` → `approved` → `converted` (ou `rejected` / `expired`).

#### 7. `orders/{orderId}` *(Pedidos — compatível com `recordOrder`)*
```json
{
  "code": "#SC-1094",
  "source": "pwa",
  "quoteId": null,
  "userId": "uid_ou_null",
  "customerId": "cust_abc123",
  "customerSnapshot": { "name": "Maria Valentina", "email": "...", "phone": "..." },
  "fulfillment": "delivery",
  "deliveryAddress": { "street": "...", "number": "...", "neighborhood": "..." },
  "items": [
    {
      "productId": "tequenos-clasicos",
      "optionId": "12un",
      "optionLabel": "12 un. (Compartilhar)",
      "name": "Tequeños Clássicos de Queijo",
      "qty": 1,
      "unitPrice": 43.90,
      "unitCostSnapshot": 20.00,
      "lineTotal": 43.90
    }
  ],
  "itemsSummary": "1× Tequeños Clássicos (12 un.)",
  "itemCount": 1,
  "subtotal": 43.90,
  "discount": 0,
  "fee": 8.00,
  "total": 51.90,
  "paymentMethod": "pix",
  "paymentStatus": "pending",
  "status": "received",
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```

#### 8. `purchase_orders/{poId}` *(Pedidos de compra para fornecedores)*
```json
{
  "code": "PC-2026-0012",
  "supplierId": "sup_llanero",
  "supplierName": "Llanero Queijos",
  "items": [
    { "productId": "tequenos-clasicos", "name": "Tequeños Clássicos", "qty": 30, "unitCost": 11.20, "lineTotal": 336.00 }
  ],
  "totalCost": 336.00,
  "expectedDate": "2026-12-31",
  "status": "received",
  "billingEntryId": "fat_exp_0012",
  "receivedAt": "Timestamp",
  "createdAt": "Timestamp"
}
```

#### 9. `billing_entries/{entryId}` *(Faturamento & Fluxo de Caixa — Receitas e Despesas)*
Unificar lançamentos de entrada (`receivable`) e saída (`payable`) simplifica DRE, fluxo de caixa e conciliação:
```json
{
  "code": "FAT-2026-0088",
  "type": "income",
  "category": "venda_pwa",
  "orderId": "ord_1094",
  "purchaseOrderId": null,
  "customerId": "cust_abc123",
  "supplierId": null,
  "counterpartyName": "Maria Valentina",
  "paymentMethod": "pix",
  "amount": 51.90,
  "estimatedCost": 20.00,
  "status": "paid",
  "dueDate": "2026-12-29",
  "paidAt": "Timestamp",
  "invoiceNumber": null,
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```

#### 10. `analytics_daily/{YYYY-MM-DD}` & `analytics_monthly/{YYYY-MM}` *(CQRS / KPIs pré-agregados)*
```json
{
  "ordersCount": 14,
  "ordersCanceled": 1,
  "grossRevenue": 842.50,
  "totalExpenses": 336.00,
  "estimatedProfit": 318.20,
  "quotesApproved": 2,
  "newCustomers": 3,
  "updatedAt": "Timestamp"
}
```
> **Impacto em custo:** carregar os KPIs do mês no Dashboard custa **1 leitura** em vez de varrer centenas ou milhares de documentos em `orders` e `billing_entries`.

#### 11. `counters/{entity}` *(Sequenciais legíveis: `orders`, `quotes`, `billing`, `purchase_orders`)*
```json
{ "current": 1094 }
```
Incrementado via `runTransaction` (ou Cloud Function) para gerar códigos sequenciais `#SC-1095`, `#ORC-2026-0043`, `#FAT-2026-0089` sem colisões.

#### 12. `audit_logs/{logId}` *(Auditoria transversal do sistema — append-only)*
Registra alterações em `users`, `customers`, `suppliers`, `quotes`, `billing_entries`, `orders` e `settings` (com `entityType`, `entityId`, `action`, `summary`, `actor`, `createdAt`).

---

## 4. Padrões de Projeto para Performance, Escalabilidade e Manutenção

### 4.1 Repository + Adapter Pattern *(Integração limpa com a arquitetura atual)*
Manter as funções de negócio em contratos assíncronos uniformes com dois adaptadores intercambiáveis:

```text
js/
├── data/
│   ├── data-adapter.js          # Seleciona LocalAdapter (offline/dev) ou FirestoreAdapter (prod)
│   ├── firestore-client.js      # Singleton de initializeApp / getFirestore / persistentLocalCache
│   ├── local-adapter.js         # Lógica atual do localStorage encapsulada
│   └── repositories/
│       ├── users.repo.js
│       ├── customers.repo.js
│       ├── suppliers.repo.js
│       ├── products.repo.js     # Inclui stock_movements
│       ├── quotes.repo.js
│       ├── orders.repo.js
│       ├── billing.repo.js
│       └── analytics.repo.js
```

**Benefício:** `js/app.js`, `js/auth-ui.js` e `js/stock-ui.js` não falam diretamente com `firebase/firestore`; eles consomem repositórios (`ordersRepo.create(...)`, `productsRepo.listActive()`). Trocar provedor ou rodar testes locais fica trivial.

### 4.2 Observer / Reactive Store Pattern (`onSnapshot` com lifecycle)
- Criar assinaturas em tempo real **somente nas telas ativas**:
  - Vitrine: `products` (`where('active', '==', true)`).
  - Admin → Pedidos: fila do dia (`where('status', 'in', ['received','preparing','delivering'])`).
  - Admin → Estoque: produtos com ordenação controlada + paginação nos logs.
- **Sempre chamar `unsubscribe()`** ao navegar para outra aba/view em `navigateTo()` para evitar vazamento de memória e leituras desnecessárias.

### 4.3 Snapshot & Immutable Ledger Pattern
- Pedidos (`orders`), orçamentos (`quotes`) e lançamentos (`billing_entries`) **congelam** nome, preço unitário, custo e dados do cliente no momento da emissão.
- Alterar o preço de *Tequeños* amanhã **nunca** altera o valor histórico de pedidos e faturas passadas.
- Estoque e auditoria funcionam como **livro-razão (append-only)** — saldo atual em `products/{id}.stockQty`, trilha imutável em `stock_movements`.

### 4.4 Transações Atômicas (`runTransaction`) e `writeBatch`
Operações críticas que **não podem ficar inconsistentes**:

| Operação | Documentos atualizados atomicamente |
|---|---|
| **Finalizar pedido** | `counters/orders` + `orders/{id}` + decremento `products/{id}.stockQty` + `stock_movements` + `billing_entries` (receita `pending`/`paid`) + `customers/{id}.stats` |
| **Converter orçamento em pedido** | `quotes/{id}` (`status: 'converted'`, `convertedOrderId`) + criação de `orders/{id}` + reserva/baixa de estoque |
| **Receber pedido de compra** | `purchase_orders/{id}` (`status: 'received'`) + incremento `products/{id}.stockQty` + `stock_movements` (`entrada`) + `billing_entries` (despesa `payable`) |

### 4.5 CQRS / Pre-Aggregated Read Models
- Separar **leitura de dashboard** (`analytics_daily`, `analytics_monthly`) da **escrita operacional** (`orders`, `billing_entries`).
- Atualização recomendada via **Cloud Functions v2 (triggers Firestore `onDocumentWritten`)**, evitando que o cliente precise de permissão para escrever métricas financeiras globais.

### 4.6 Paginação por Cursor e Índices Compostos (`firestore.indexes.json`)
- Em vez de carregar todas as linhas em tabelas (`orders`, `stock_movements`, `billing_entries`, `customers`), usar `limit(25)` + `startAfter(lastVisibleDoc)`.
- Criar índices compostos explícitos para as consultas mais quentes:
  - `orders`: `(status ASC, createdAt DESC)` e `(customerId ASC, createdAt DESC)`
  - `stock_movements`: `(action ASC, createdAt DESC)` e `(productId ASC, createdAt DESC)`
  - `billing_entries`: `(type ASC, status ASC, dueDate ASC)` e `(createdAt DESC)`
  - `quotes`: `(status ASC, validUntil ASC)`
  - `products`: `(active ASC, category ASC, name.pt ASC)`

### 4.7 Cache Offline-First + Armazenamento de Mídia
- Habilitar cache persistente do Firestore (`initializeFirestore` com `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`), complementando o `sw.js` `sabor-criollo-v12`.
- Mover upload de fotos de produtos (hoje Base64 em `localStorage`) para **Firebase Storage** (`products/{productId}/cover.jpg`), salvando apenas a URL pública e mantendo `thumb` otimizada (~400px) para cards.

### 4.8 Zero-Trust & Governança de Segurança
- **Custom Claims:** promover/rebaixar administradores somente via **Cloud Function (`httpsCallable`)** autenticada por um admin existente (nunca direto do cliente no `users/{uid}.role`).
- **Firestore Security Rules** (a serem criadas via `firestore-rules-author` quando iniciar a implementação):
  - `products`: leitura pública (`active == true`), escrita apenas `admin`.
  - `orders`: cliente lê/cria os próprios (`userId == auth.uid`); edição de status/pagamento apenas `admin`.
  - `billing_entries`, `suppliers`, `purchase_orders`, `stock_movements`, `audit_logs`, `analytics_*`: acesso exclusivo `admin`.
  - `stock_movements` e `audit_logs`: `allow update, delete: if false;` (imutabilidade).
- **Firebase App Check (reCAPTCHA v3 / Enterprise):** reduz abuso de leituras/escritas por bots no Hosting público.
- **LGPD (Brasil):** coletar apenas dados necessários em `customers` (minimização), permitir exportação/anonimização de dados do cliente em `#account` e manter acesso a CPF/CNPJ restrito ao `admin` e ao próprio titular.

### 4.9 Otimização de Custos Firestore
1. **Nunca** ouvir coleções inteiras sem `limit()`.
2. Evitar re-escritas sem mudança real (checar diff antes de `updateDoc`).
3. Usar **documentos de resumo** (`analytics_*`) para gráficos e KPIs.
4. Usar **soft delete** (`active: false` / `deletedAt`) em `products`, `customers` e `suppliers` para preservar integridade referencial de faturas e auditorias.
5. Agendar **backups automáticos** (export diário agendado do Firestore para um bucket GCS com retenção).

---

## 5. Estratégia de Integração e Migração em Fases

| Fase | Entregas | Impacto nos arquivos atuais |
|---|---|---|
| **Fase 0 — Provisionamento** | Ativar **Cloud Firestore API** (`southamerica-east1`), **Firebase Storage**, **Google Auth** e adicionar domínios autorizados (`caribean-coffe.web.app`). | `firebase.json` (adicionar `firestore` e `storage`), `.github/workflows/` |
| **Fase 1 — Camada de Repositórios** | Criar `js/data/firestore-client.js` e `data-adapter.js` mantendo fallback local quando offline/sem config. Converter funções síncronas em `async/await`. | `js/firebase-config.js`, novos arquivos em `js/data/` |
| **Fase 2 — Auth, Usuários e Produtos/Estoque** | Migrar `users`, `products` e `stock_movements` (+ fotos para Firebase Storage) e criar Cloud Function para **Custom Claims** de admin. | `js/auth-store.js`, `js/stock-store.js`, `js/stock-ui.js` |
| **Fase 3 — Clientes, Pedidos e Orçamentos** | Criar abas **Clientes (CRM)** e **Orçamentos** no `#admin`, implementar checkout transacional (`runTransaction`) e botão **"Converter orçamento em pedido"**. | `index.html`, `js/app.js`, `js/auth-ui.js`, `css/auth-admin.css` |
| **Fase 4 — Fornecedores, Compras e Faturamento** | Criar abas **Fornecedores / Compras** e **Faturamento** (receitas, despesas, fluxo de caixa, margem, filtros por período e exportação CSV). | Novos `js/billing-ui.js`, `js/suppliers-ui.js`, traduções `PT/ES/EN` |
| **Fase 5 — Hardening, Agregações e Observabilidade** | Triggers Cloud Functions v2 para `analytics_daily/monthly`, **Firestore Security Rules** completas, índices (`firestore.indexes.json`), App Check e backup agendado. | `functions/`, `firestore.rules`, `firestore.indexes.json` |

---

## 6. Módulos Novos Sugeridos na UI do `#admin`

Aproveitando o padrão atual de `.admin-tabs` em `index.html` e a paleta (`#FF9D9D`, `#FFC5AA`, `#EEF8CD`, `#BBF1D2`):

1. **Visão geral** *(existente, alimentada por `analytics_monthly`)*
2. **Usuários** *(existente, conectada a `users` + Custom Claims)*
3. **Clientes (CRM)** *(novo — histórico, endereço, tags VIP, total gasto)*
4. **Estoque** *(existente, conectada a `products` + `stock_movements` + Storage)*
5. **Fornecedores & Compras** *(novo — cadastro + ordem de compra que abastece estoque e gera despesa)*
6. **Orçamentos** *(novo — eventos/catering, validade, PDF/impressão e conversão em 1 clique para pedido)*
7. **Pedidos** *(existente, transacional + status em tempo real)*
8. **Faturamento** *(novo — contas a receber/pagar, métodos de pagamento, lucro estimado e exportação CSV)*
9. **Google / Firebase** *(existente)*

---

## 7. Próximo Passo Recomendado

Para iniciar a implementação com segurança, confirme:
1. Qual **edição do Firestore** deseja provisionar em `caribean-coffe` (**Enterprise** recomendada para novos bancos, ou **Standard**) e se prefere a região **`southamerica-east1` (São Paulo)**.
2. Se deseja seguir com **implementação incremental** (começando por **Fase 0 + Fase 1 + Fase 2**: `users`, `products`, `stock_movements` e `firestore.rules`) antes de adicionar os módulos **Clientes, Orçamentos, Fornecedores e Faturamento**.
