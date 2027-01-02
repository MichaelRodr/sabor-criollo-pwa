# Especificação de Sistema (SRS) — Sabor Criollo PWA

| Campo | Valor |
|---|---|
| **Sistema** | Sabor Criollo — Progressive Web App (PWA) de Comidas e Bebidas Venezuelanas |
| **Versão da Especificação** | `1.0` (alinhada ao Service Worker `sabor-criollo-v12`) |
| **Data** | 29/12/2026 |
| **Status** | MVP Funcional publicado em produção |
| **URL de Produção (Hosting)** | `https://caribean-coffe.web.app` |
| **Repositório** | `https://github.com/MichaelRodr/sabor-criollo-pwa` |
| **Stack Principal** | HTML5, Vanilla CSS3 (Material Design 3), JavaScript (ES Modules), PWA (`manifest.webmanifest` + `sw.js`), Firebase Auth / Hosting, GitHub Actions |

---

## 1. Visão Geral e Objetivo

A **Sabor Criollo PWA** é uma aplicação web progressiva, responsiva e multilíngue (**PT / ES / EN**) criada para a venda de comidas e bebidas típicas venezuelanas (tequeños, cachitos, postres artesanais, refrigerantes em lata e litro, sucos naturais e energizantes), além da apresentação institucional da marca, serviços para eventos e um **módulo administrativo completo** com gestão de usuários, pedidos e estoque auditável.

### 1.1 Objetivos do MVP
- Oferecer uma experiência de compra intuitiva em qualquer dispositivo (mobile-first, tablet e desktop), instalável como aplicativo via PWA.
- Suportar alternância instantânea entre **Português (`pt`)**, **Espanhol (`es`)** e **Inglês (`en`)**.
- Estimular a conclusão de pedidos através de um **lembrete automático após 10 minutos de inatividade no carrinho**.
- Fornecer **cadastro/login de usuários** (e-mail/senha e Google Sign-In via adaptador Firebase Auth) e **Painel do Administrador** com controle de usuários, pedidos e **estoque de produtos com log de auditoria completo**.
- Manter baixo custo operacional e zero etapa de build, permitindo deploy direto em hospedagem estática HTTPS.

### 1.2 Escopo

| Incluído no MVP (`v1.0`) | Fora do escopo atual (Roadmap) |
|---|---|
| Catálogo com 12 produtos iniciais, variações e serviços | Gateway de pagamento online (Pix/Cartão/Stripe) |
| Carrinho persistente com entrega/retirada e aviso de 10 min | Integração direta com checkout via WhatsApp Business API |
| Autenticação local (`localStorage` + SHA-256) e adaptador Firebase Google Auth | Back-end/API própria ou Cloud Firestore em tempo real |
| Painel Admin (KPIs, usuários, estoque, pedidos, config Firebase) | Controle de acesso via Firebase Custom Claims no servidor |
| Log de auditoria de estoque com usuário, data, hora e motivo | Notificações push nativas (FCM) para lembrete de carrinho |
| Exportação CSV (usuários, estoque e logs de estoque) | Multi-loja / gestão de filiais e cálculo dinâmico de frete por CEP |
| Pipeline CI/CD em GitHub Actions (merge + preview de PR) | Testes automatizados E2E no pipeline |

---

## 2. Perfis de Usuário e Matriz de Permissões (RBAC)

O sistema reconhece três perfis operacionais:

| Funcionalidade | Visitante (não autenticado) | Cliente (`client`) | Administrador (`admin`) |
|---|:---:|:---:|:---:|
| Navegar em Início, Catálogo, Quem Somos e Contato | ✅ | ✅ | ✅ |
| Alternar idioma (`PT` / `ES` / `EN`) e instalar PWA | ✅ | ✅ | ✅ |
| Pesquisar, filtrar produtos e abrir popup de detalhes | ✅ | ✅ | ✅ |
| Adicionar/remover itens no carrinho e receber aviso de 10 min | ✅ | ✅ | ✅ |
| Finalizar pedido (modo demo MVP) | ✅ | ✅ | ✅ |
| Criar conta, fazer login (e-mail ou Google) e logout | ✅ | ✅ | ✅ |
| Editar próprio perfil e ver histórico de pedidos | ❌ | ✅ | ✅ |
| Acessar Painel Admin (`#admin`) e KPIs | ❌ | ❌ | ✅ |
| Gerenciar usuários (criar, editar, perfil, bloquear, excluir, CSV) | ❌ | ❌ | ✅ |
| Gerenciar estoque (criar, editar, ajustar, excluir, CSV) | ❌ | ❌ | ✅ |
| Visualizar e exportar Log de Auditoria de Estoque | ❌ | ❌ | ✅ |
| Alterar status de pedidos | ❌ | ❌ | ✅ |
| Configurar credenciais públicas do Firebase Web App | ❌ | ❌ | ✅ |

> **Observação de segurança:** no MVP atual o RBAC é validado no front-end (`js/auth-store.js`, `js/stock-store.js` e `js/auth-ui.js`). Em ambiente produtivo definitivo, a validação deve ser espelhada no servidor (**Firebase Custom Claims** + **Cloud Firestore Security Rules**).

---

## 3. Requisitos Funcionais (RF)

### 3.1 Institucional, Navegação e PWA
- **RF-01 — Navegação SPA por hash:** o sistema deve alternar sem recarregar a página entre as rotas `#home` (Início), `#catalog` (Catálogo e Serviços), `#about` (Quem Somos), `#contact` (Contato), `#account` (Minha Conta) e `#admin` (Painel Admin), mantendo o estado ativo na barra superior (desktop) e na barra inferior (mobile).
- **RF-02 — Instalação e uso offline (PWA):** o sistema deve expor `manifest.webmanifest`, ícones (`192×192`, `512×512`, `maskable`), botão **Instalar app** (quando o navegador disparar `beforeinstallprompt`) e Service Worker (`sw.js`) para operação offline de mídia e fallback.
- **RF-03 — Formulário de Contato:** a rota `#contact` deve validar preenchimento obrigatório de nome, contato (e-mail/WhatsApp) e mensagem, exibindo feedback via Snackbar em caso de sucesso ou erro.

### 3.2 Internacionalização (i18n)
- **RF-04 — Suporte a 3 idiomas:** todo o conteúdo de interface, navegação, filtros, produtos base, carrinho, lembretes, autenticação, perfil, dashboard e estoque deve estar disponível em **Português (`pt`)**, **Espanhol (`es`)** e **Inglês (`en`)**.
- **RF-05 — Persistência de idioma:** a escolha de idioma deve ser salva em `sc_lang` e reaplicada automaticamente nos acessos seguintes, atualizando também o atributo `lang` do documento HTML (`pt-BR`, `es-ES`, `en-US`).

### 3.3 Catálogo, Cards e Popup de Detalhes
- **RF-06 — Exibição em cards:** os produtos devem ser exibidos em cards responsivos contendo imagem (`4:3`), selo/status (ex.: *Mais pedido*, *Últimas unidades*, *Esgotado*), categoria + classificação, unidade/porção, nome, resumo, preço inicial e botão de adição rápida (`+ Adicionar`).
- **RF-07 — Busca e filtros:** o catálogo deve permitir busca textual (nome, classificação, descrição e tags em PT/ES/EN) e filtragem por categoria (`Todos`, `Salgados`, `Postres`, `Refri Lata`, `Refri Litro`, `Sucos`, `Energizantes`).
- **RF-08 — Popup de detalhes do produto:** ao clicar em qualquer card, deve abrir um modal (desktop) ou bottom sheet (mobile) exibindo foto, categoria + opção selecionada, nome, preço dinâmico, **classificação**, **saldo disponível em estoque**, descrição completa, chips de variação/tamanho com delta de preço, tags/ingredientes (ocultando a seção se não houver tags) e seletor de quantidade limitado ao estoque disponível.
- **RF-09 — Seção de Serviços:** o catálogo deve apresentar os serviços complementares (*Festas & Aniversários*, *Coffee Break Corporativo*, *Encomendas Congeladas*) com atalho para a rota `#contact`.

### 3.4 Carrinho de Compras e Lembrete de 10 Minutos
- **RF-10 — Gestão de carrinho:** permitir adicionar/remover itens, alterar quantidades via stepper, alternar modalidade (`Entrega` / `Retirada`), calcular subtotal, taxa e total em tempo real, e limpar o carrinho, persistindo tudo em `localStorage`.
- **RF-11 — Lembrete de abandono após 10 minutos:** enquanto houver ao menos 1 item no carrinho, o sistema deve manter um cronômetro de inatividade de **10 minutos (`600.000 ms`)** visível dentro do drawer do carrinho. Ao atingir `00:00` sem finalizar a compra, deve exibir um banner flutuante convidando a concluir o pedido (**Finalizar compra** / **Continuar navegando**). O drawer também oferece um atalho **Testar aviso** para validação imediata no MVP.
- **RF-12 — Confirmação de pedido (MVP):** ao finalizar o pedido, o sistema deve gerar um código `#SC-XXXX`, registrar o pedido em `sc_orders_v1`, efetuar a **baixa automática de estoque** dos itens comprados (registrando evento `sale` no log de estoque), limpar o carrinho/timer e exibir modal de confirmação.

### 3.5 Autenticação, Perfil e Google Sign-In
- **RF-13 — Cadastro e login por e-mail/senha:** permitir registro de novos clientes (`role: 'client'`), login com validação de credenciais e bloqueio de acesso caso a conta esteja com status `blocked`.
- **RF-14 — Autenticação com Google (dual-mode):**
  - **Modo Firebase ativo** (quando `DEFAULT_FIREBASE_CONFIG` ou `sc_firebase_config` está preenchido): utiliza `GoogleAuthProvider` + `signInWithPopup` do Firebase Auth (`v11.1.0` modular via CDN).
  - **Modo MVP Local** (sem config Firebase): exibe seletor demonstrativo de contas Google (contas de exemplo ou nome/e-mail customizado) devidamente identificado como simulação.
- **RF-15 — Perfil do usuário (`#account`):** usuários autenticados devem visualizar avatar/iniciais, nome, e-mail, método de login, perfil (`Admin`/`Cliente`), status (`Ativo`/`Bloqueado`), editar nome/telefone/endereço padrão e consultar o histórico dos próprios pedidos.

### 3.6 Painel Administrativo (`#admin`)
- **RF-16 — Visão geral (Overview):** exibir KPIs (*Total de usuários*, *Usuários ativos*, *Administradores*, *Pedidos / Receita*), gráficos de barras (distribuição por provedor/perfil/status e status dos pedidos) e *Atividade recente*.
- **RF-17 — Gestão de Usuários:** listar usuários com busca e filtros por perfil/status; permitir **criar**, **editar**, **alternar perfil (`Admin` ↔ `Cliente`)**, **bloquear/ativar**, **excluir** (com confirmação) e **exportar CSV**.
- **RF-18 — Gestão de Estoque e Log de Auditoria (exclusivo Admin):**
  - Exibir 4 KPIs (*Produtos ativos*, *Unidades em estoque*, *Valor total em estoque* e *Estoque baixo / zerado*).
  - Exibir **cards de estoque** com foto (clicável para abrir o popup real da loja), nome, classificação, preço unitário, quantidade + mínimo, **valor de estoque (`preço × quantidade`)**, última alteração (usuário + data/hora), botões rápidos **`−1` / `+1`**, **`Ajustar`**, **`Editar`** e **`Excluir`**.
  - Permitir **cadastro e edição** de produto sincronizados instantaneamente com os cards e popup do catálogo, aceitando foto via **preset do catálogo**, **URL** ou **upload local** (comprimido via Canvas).
  - Registrar em **Log de Auditoria** (`sc_stock_logs_v1`) **toda** criação (`create`), edição (`update`), ajuste (`adjust`), exclusão (`delete`) ou venda (`sale`), contendo **ação, produto, resumo antes → depois, motivo, nome, e-mail, perfil do usuário responsável, data e hora exatas** (até 150 registros armazenados; a tabela na UI exibe os 40 mais recentes e o CSV exporta todos).
  - Filtrar logs por ação e exportar CSV tanto do estoque quanto do histórico de auditoria.
- **RF-19 — Gestão de Pedidos:** listar todos os pedidos registrados com alteração de status (`received`, `preparing`, `delivering`, `delivered`, `canceled`).
- **RF-20 — Integração Google / Firebase:** aba dedicada para salvar ou remover a configuração pública do Firebase Web App (`apiKey`, `authDomain`, `projectId`, `appId` obrigatórios na UI) no `localStorage`.

---

## 4. Regras de Negócio (RN)

| ID | Regra |
|---|---|
| **RN-01** | O preço exibido no popup e adicionado ao carrinho é calculado por `(product.price + option.delta) × quantity`. |
| **RN-02** | A taxa de entrega é fixa em **R$ 8,00** quando há itens no carrinho e modalidade `delivery`; na modalidade `pickup` (retirada) a taxa é **R$ 0,00** (*Grátis*). |
| **RN-03** | Todos os valores monetários são formatados com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` (separador de milhar e vírgula decimal, ex.: `R$ 4.395,80`). |
| **RN-04** | O cronômetro de abandono é fixado em **10 minutos** (`600.000 ms`) a partir da última interação no carrinho (`sc_cart_last_activity`). Qualquer adição, remoção ou alteração de quantidade reinicia o ciclo e oculta o banner. |
| **RN-05** | O popup de detalhes, a adição rápida no card e o stepper do carrinho impedem ultrapassar o `stockQty` disponível somado entre variações do mesmo produto (teto visual de `20` unidades por adição no popup). Se `stockQty === 0`, os botões de compra ficam desabilitados e o card exibe **Esgotado**. |
| **RN-06** | Um produto é classificado como **Estoque baixo** quando `0 < stockQty <= minStock`, **Esgotado** quando `stockQty === 0` e **Em estoque** quando `stockQty > minStock`. |
| **RN-07** | O **Valor de estoque** de um produto é `price × stockQty`; o **Valor total em estoque** é a soma sobre todos os produtos ativos. |
| **RN-08** | Toda mutação de estoque valida `actor && actor.role === 'admin' && actor.status !== 'blocked'`. Tentativas não autorizadas retornam erro `stockErrAdminOnly`. |
| **RN-09** | Ao concluir um pedido no carrinho, cada item tem sua quantidade descontada do `stockQty` (limitada a `>= 0`) e gera um log de ação `sale`. |
| **RN-10** | Auto-proteção de administrador: o admin autenticado **não pode** rebaixar, bloquear ou excluir a própria conta ativa. |
| **RN-11** | Novos usuários cadastrados via formulário público ou Google Sign-In recebem sempre o perfil `client` e status `active`. Contas com status `blocked` são impedidas de autenticar. |
| **RN-12** | Imagens enviadas pelo dispositivo no cadastro de estoque são redimensionadas para largura máxima de `720px` e convertidas em JPEG (`quality: 0.8`) para reduzir o uso de `localStorage`. |

---

## 5. Requisitos Não Funcionais (RNF)

| ID | Categoria | Especificação |
|---|---|---|
| **RNF-01** | **Responsividade** | Layout fluido mobile-first (testado de `390×844` até `1280×712+`), sem overflow horizontal. Breakpoints principais: `540px`, `560px`, `600px`, `640px`, `680px`, `720px`, `768px`, `820px`, `860px`, `900px`, `920px`, `1000px`, `1020px`. |
| **RNF-02** | **Usabilidade e Design** | Componentes inspirados em **Google Material Design 3** (elevação tonal, bordas arredondadas `16–28px`, pílulas, chips de filtro, snackbar, side sheet/bottom sheet). |
| **RNF-03** | **Desempenho e Offline** | Assets otimizados (`~100–250 KB` por foto), zero bundle/framework pesado e Service Worker (`sabor-criollo-v12`) com bypass de requisições cross-origin, **network-first** para código (`html/js/css/webmanifest`) e **cache-first** para mídia (`jpg/png/svg`). |
| **RNF-04** | **Segurança** | Escape de conteúdo dinâmico (`escapeHtml()`) e validação de URLs de imagem (`sanitizeImageUrl()`) via `js/sanitize.js` contra XSS (exceção estática: `data-i18n-html` em `index.html` apenas para `heroTitle` do dicionário interno); 7 cabeçalhos HTTP globais incluindo `Content-Security-Policy` em `firebase.json`; senhas locais com hash `SHA-256` (Web Crypto API, salt fixo de MVP `sc_mvp_salt` e fallback 32-bit se `crypto.subtle` estiver indisponível); nenhum segredo/token versionado no Git; `.git/`, `.github/`, `.firebaserc`, `*.log`, `firebase-debug.log`, `README.md`, `docs/**` e `scripts/**` ignorados no Firebase Hosting. |
| **RNF-05** | **Acessibilidade** | Contraste WCAG adequado (textos escuros/berry `#B8424A` e verde `#236B4B` sobre fundos pastéis claros), navegação por teclado (`Enter`/`Space` nos cards, `Escape` nos modais), foco visível e atributos `role`/`aria-*`. |
| **RNF-06** | **Manutenibilidade** | Arquitetura modular em ES Modules nativos separando dados, traduções, estilização e controladores de UI, sem etapa de transpilação. |
| **RNF-07** | **Compatibilidade** | Suporte aos navegadores modernos (Chrome, Edge, Safari, Firefox mobile e desktop) com suporte a `ES Modules`, `localStorage`, `Service Worker` e `Intl.NumberFormat`. |
| **RNF-08** | **Auditabilidade** | Retenção de até **30 eventos** no log geral (`sc_audit_v1`) e até **150 eventos** detalhados no log de estoque (`sc_stock_logs_v1`, com exibição dos **40** mais recentes na tabela e exportação completa via CSV). |

---

## 6. Arquitetura do Sistema

### 6.1 Diagrama de Componentes

```mermaid
flowchart TD
    UI["index.html + css/styles.css + css/auth-admin.css"] --> APP["js/app.js (Roteamento, Vitrine, Popup, Carrinho, Timer 10m)"]
    APP --> SAN["js/sanitize.js (escapeHtml + sanitizeImageUrl)"]
    APP --> I18N["js/i18n.js + js/auth-i18n.js + js/stock-i18n.js"]
    APP --> STOCK_STORE["js/stock-store.js (Produtos vivos, Valor de estoque, Auditoria)"]
    STOCK_STORE --> SEED["js/products.js (Seed inicial de 12 produtos)"]
    STOCK_STORE --> SAN
    APP --> AUTH_UI["js/auth-ui.js (Auth Modal, Perfil, Painel Admin)"]
    AUTH_UI --> AUTH_STORE["js/auth-store.js (Usuários, Sessão, Pedidos, Log geral)"]
    AUTH_UI --> STOCK_UI["js/stock-ui.js (Cards de Estoque, Modais, Tabela de Log)"]
    STOCK_UI --> STOCK_STORE
    STOCK_STORE --> AUTH_STORE
    AUTH_UI --> FB["js/firebase-config.js (Adaptador Firebase Auth v11.1.0)"]
    APP --> SW["sw.js (Service Worker sabor-criollo-v12)"]
    SW --> LS[("localStorage / Cache Storage")]
    AUTH_STORE --> LS
    STOCK_STORE --> LS
    FB -.->|"OAuth Google (quando configurado)"| GAUTH["Firebase Authentication"]
```

### 6.2 Fluxo de Compra, Baixa de Estoque e Lembrete de 10 Minutos

```mermaid
sequenceDiagram
    participant U as Usuário
    participant A as app.js (Vitrine / Carrinho)
    participant S as stock-store.js
    participant O as auth-store.js

    U->>A: Clica no card do produto
    A->>S: getStockProductById(id)
    S-->>A: Produto + stockQty + classification
    A-->>U: Abre popup de detalhes (limite = stockQty)
    U->>A: Seleciona opção/qtd e adiciona ao carrinho
    A->>A: Inicia/reinicia timer de 10 min (sc_cart_last_activity)
    alt Inatividade >= 10 min sem finalizar
        A-->>U: Exibe banner "Seus sabores estão esperando!"
    end
    U->>A: Clica em "Finalizar pedido (MVP)"
    A->>O: recordOrder(pedido)
    A->>S: decrementStockForOrder(itens, codigo, usuario)
    S->>O: logAudit("Baixa por pedido ...")
    A->>A: Limpa carrinho e timer, exibe confirmação #SC-XXXX
```

### 6.3 Fluxo de Autenticação Dual-Mode

```mermaid
flowchart LR
    C["Usuário clica em Entrar"] --> M["Modal de Autenticação"]
    M --> E["E-mail / Senha"]
    M --> G["Continuar com Google"]
    E --> AS["auth-store.js (SHA-256 + status check)"]
    G --> Q{"Firebase Config presente?"}
    Q -->|"Sim"| LIVE["firebase-config.js (GoogleAuthProvider Popup)"]
    Q -->|"Não (MVP)"| PICK["Seletor Google Demo MVP"]
    LIVE --> SYNC["loginOrCreateGoogleUser()"]
    PICK --> SYNC
    AS --> OK{"role == admin?"}
    SYNC --> OK
    OK -->|"Sim"| ADM["Libera #admin (Usuários, Estoque, Pedidos, Firebase)"]
    OK -->|"Não"| ACC["Perfil #account / Vitrine"]
```

---

## 7. Modelo de Dados e Persistência Local (`localStorage`)

### 7.1 Chaves Utilizadas

| Chave | Estrutura / Finalidade | Retenção / Limite |
|---|---|---|
| `sc_lang` | String: `'pt' \| 'es' \| 'en'` | Persistente |
| `sc_cart` | Array de `{ productId, optionId, qty }` | Limpo no checkout |
| `sc_fulfillment` | `'delivery' \| 'pickup'` | Persistente |
| `sc_cart_last_activity` | Timestamp epoch (`ms`) da última ação no carrinho | Limpo ao esvaziar |
| `sc_reminder_shown_for` | Timestamp do ciclo cujo banner já foi exibido | Resetado ao interagir |
| `sc_users_v1` | Array de objetos `User` (com `passwordHash`) | Persistente |
| `sc_session_uid_v1` | String (`user.id`) da sessão ativa | Removido no logout |
| `sc_orders_v1` | Array de objetos `Order` | Persistente |
| `sc_audit_v1` | Array de eventos de auditoria geral | Últimos `30` registros |
| `sc_stock_products_v1` | Array de objetos `StockProduct` (fonte viva do catálogo) | Persistente |
| `sc_stock_logs_v1` | Array de eventos `StockLog` | Últimos `150` registros |
| `sc_firebase_config` | JSON `{ apiKey, authDomain, projectId, appId }` (opcionalmente `storageBucket`, `messagingSenderId`, `measurementId` via config completa/CI) | Opcional |

### 7.2 Principais Entidades

- **`StockProduct`**: `id`, `category`, `classification`, `featured`, `badge`, `image`, `price`, `stockQty`, `minStock`, `unit{pt,es,en}`, `name{pt,es,en}`, `shortDesc{pt,es,en}`, `fullDesc{pt,es,en}`, `tags{pt[],es[],en[]}`, `options[]`, `updatedAt`, `updatedBy{id,name,email,role}`.
- **`StockLog`**: `id`, `action` (`create|update|adjust|delete|sale`), `productId`, `productName`, `summary`, `reason`, `changes{before,after}`, `user{id,name,email,role}`, `at` (ISO-8601).
- **`User`**: `id`, `name`, `email`, `phone`, `address`, `provider` (`google|email`), `role` (`admin|client`), `status` (`active|blocked`), `passwordHash`, `notes`, `createdAt`, `lastLoginAt`, `photoURL`.
- **`Order`**: `code` (`#SC-XXXX`), `userId`, `customerName`, `customerEmail`, `itemsSummary`, `itemCount`, `fulfillment`, `subtotal`, `fee`, `total`, `status` (`received|preparing|delivering|delivered|canceled`), `createdAt`.

### 7.3 Carga Inicial de Produtos (`seed` em `js/products.js` + `js/stock-store.js`)

| ID | Nome (PT) | Categoria | Classificação | Preço base | Qtd. inicial | Mín. | Destaque |
|---|---|---|---|---:|---:|---:|:---:|
| `tequenos-clasicos` | Tequeños Clássicos de Queijo | `savory` | Clássico | R$ 24,90 | 28 | 8 | ✅ |
| `tequenos-fiesta` | Prato Festa Tequeños + Guasacaca | `savory` | Festa | R$ 49,90 | 12 | 4 | — |
| `cachito-jamon` | Cachito de Presunto e Queijo | `savory` | Artesanal | R$ 16,50 | 24 | 6 | ✅ |
| `cachitos-combo` | Combo Cachitos da Casa | `savory` | Combo | R$ 54,00 | 9 | 4 | — |
| `tres-leches` | Torta Tres Leches | `desserts` | Premium | R$ 22,00 | 14 | 5 | ✅ |
| `quesillo` | Quesillo Venezuelano | `desserts` | Tradicional | R$ 18,50 | 16 | 5 | ✅ |
| `marquesa-chocolate` | Marquesa de Chocolate | `desserts` | Premium | R$ 19,50 | 5 | 6 | — |
| `refri-lata` | Refrigerantes de Lata | `cans` | Gelado | R$ 7,50 | 48 | 12 | ✅ |
| `refri-litro` | Refrigerantes de Litro | `liters` | Família | R$ 14,90 | 18 | 6 | — |
| `papelon-limon` | Papelón con Limón | `juices` | Artesanal | R$ 12,00 | 22 | 6 | ✅ |
| `sucos-tropicais` | Sucos Tropicais Naturais | `juices` | Natural | R$ 13,50 | 19 | 6 | — |
| `energizantes` | Energizantes Gelados | `energy` | Gelado | R$ 13,90 | 4 | 8 | — |

*(Dados iniciais de usuários: 5 contas fictícias — 1 admin e 4 clientes, sendo 1 bloqueada. Dados iniciais de pedidos: 4 pedidos `#SC-1084`, `#SC-1089`, `#SC-1091`, `#SC-1093`.)*

---

## 8. Design System e Identidade Visual

- **Paleta base fornecida:**
  - Coral: `#FF9D9D` (`--pal-coral`)
  - Pêssego: `#FFC5AA` (`--pal-peach`)
  - Creme-Limão: `#EEF8CD` (`--pal-cream`)
  - Menta: `#BBF1D2` (`--pal-mint`)
- **Tokens derivados para contraste WCAG:**
  - Primária (botões, preços, links): `#B8424A` (hover `#9C333B`)
  - Terciária (ênfase em fundos claros/menta): `#236B4B`
  - Superfície geral: `#FAFBF2` / Cards: `#FFFFFF` / Texto principal: `#2B2120`
- **Tipografia:** `Fraunces` (display/títulos), `Plus Jakarta Sans` (interface/corpo) e `Material Symbols Outlined` (ícones).
- **Barra de assinatura:** faixa horizontal superior de `5px` com as 4 cores exatas da paleta.

---

## 9. Estrutura de Arquivos do Projeto

```text
sabor-criollo/
├── index.html                        # Shell SPA, views, modais e drawer do carrinho
├── manifest.webmanifest              # Metadados PWA instalável
├── sw.js                             # Service Worker (sabor-criollo-v12)
├── firebase.json                     # Regras de Firebase Hosting, headers/CSP e ignore
├── .firebaserc                       # Projeto padrão local (não versionado no Git)
├── .gitignore                        # Exclusão de segredos, logs e arquivos locais
├── .github/workflows/
│   ├── firebase-hosting-merge.yml    # CI/CD: valida e publica live na main
│   └── firebase-hosting-pull-request.yml # CI: valida PR e publica preview channel
├── scripts/
│   └── verify-pwa.mjs                # Suíte de verificação sem dependências (i18n, SW, XSS, estoque)
├── css/
│   ├── styles.css                    # Design system Material Design 3
│   └── auth-admin.css                # Auth, perfil, dashboard e estoque
├── js/
│   ├── app.js                        # Orquestração geral, catálogo, popup, carrinho e timer
│   ├── sanitize.js                   # Helpers XSS (escapeHtml e sanitizeImageUrl)
│   ├── i18n.js                       # Dicionário base (PT/ES/EN) + merge modular
│   ├── auth-i18n.js                  # Traduções de auth/conta/admin
│   ├── stock-i18n.js                 # Traduções de estoque e auditoria
│   ├── products.js                   # Seed inicial de 12 produtos
│   ├── auth-store.js                 # Usuários, sessão, pedidos e auditoria geral
│   ├── auth-ui.js                    # UI de login, Google picker, perfil e dashboard
│   ├── stock-store.js                # Estoque (admin-only), valor total e logs
│   ├── stock-ui.js                   # Cards de estoque, modais e tabela de logs
│   └── firebase-config.js            # Adaptador Firebase Auth (clean no repo público)
├── assets/
│   ├── icons/                        # icon-192.png, icon-512.png, icon-maskable-512.png
│   └── images/                       # Fotos otimizadas (.jpg) e ilustrações (.svg)
└── docs/
    ├── ESPECIFICACAO_SISTEMA.md      # Este documento
    ├── ARQUITETURA.md                # Detalhes técnicos resumidos
    ├── FIREBASE_GOOGLE_AUTH.md       # Guia de configuração Google OAuth real
    ├── CICD_GITHUB_ACTIONS.md        # Guia de secrets e execução do pipeline CI/CD
    ├── PROPOSTA_BANCO_FIREBASE.md    # Proposta técnica Cloud Firestore e padrões
    └── BACKLOG_PROJETO.md            # Backlog priorizado e roadmap por sprints
```

---

## 10. Infraestrutura, Deploy e Pipeline CI/CD

### 10.1 Firebase Hosting (`caribean-coffe`)
- **Arquivos publicados:** `32` arquivos públicos da PWA no código atual (`main`, incluindo `js/sanitize.js`; último deploy em produção anterior serviu `31` arquivos / `v9`).
- **Exclusões obrigatórias (`ignore`):** `firebase.json`, `**/.*`, `**/.*/**`, `.git`, `.git/**`, `.gitignore`, `.firebaserc`, `firebase-debug.log`, `firebase-debug.*.log`, `*.log`, `**/node_modules/**`, `README.md`, `docs/**`.
- **Rewrites:** `** → /index.html` (SPA fallback).
- **Cabeçalhos HTTP:**
  - `**` → 7 cabeçalhos globais de segurança: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups` e `Content-Security-Policy` estrita.
  - `/sw.js` → `Cache-Control: no-cache, no-store, must-revalidate`
  - `/manifest.webmanifest` → `Content-Type: application/manifest+json; charset=utf-8`, `Cache-Control: no-cache`
  - `**/*.@(jpg|jpeg|png|svg|webp)` → `Cache-Control: public, max-age=604800`

### 10.2 GitHub Actions (CI/CD)
- **`firebase-hosting-merge.yml`** (gatilho: `push` em `main` / `workflow_dispatch`): valida sintaxe JS, valida JSONs/arquivos obrigatórios, roda `node scripts/verify-pwa.mjs`, checa ausência de segredos, injeta `FIREBASE_WEB_CONFIG_JSON` (se definido) e publica no canal `live`.
- **`firebase-hosting-pull-request.yml`** (gatilho: `pull_request` em `main`): executa as mesmas validações e cria canal de preview temporário (somente para PRs do próprio repositório, se o secret estiver configurado; caso contrário emite `::warning::` explícito).
- **Suíte `scripts/verify-pwa.mjs`:** paridade de chaves i18n `pt/es/en`, existência dos `CORE_ASSETS` do `sw.js`, testes de `escapeHtml`/`sanitizeImageUrl`, matemática do limite de estoque no carrinho e higiene de `firebase.json`/manifest.
- **Versões das actions:** `actions/checkout@v7` e `actions/setup-node@v7` (runtime `node24`, sem aviso de depreciação do Node.js 20) e `FirebaseExtended/action-hosting-deploy@v0`.
- **Secrets necessários no GitHub:**
  - `FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE` (obrigatório — JSON de Service Account com papel *Firebase Hosting Admin*).
  - `FIREBASE_WEB_CONFIG_JSON` (opcional — ativa Google Sign-In real sem versionar a config no repo público).
- **Permissões do Actions no repositório:** atualmente `allowed_actions: "all"` e `sha_pinning_required: false`; recomenda-se cadastrar os secrets acima e, opcionalmente, fixar as actions externas por SHA (`SEC-01`).

---

## 11. Considerações de Segurança e Prontidão para Produção

1. **Segredos e repositório público:** o código versionado no GitHub não contém chaves privadas, tokens CI nem a configuração real do projeto Firebase (mantida localmente / via secret de CI).
2. **Migração de persistência para produção:** substituir `localStorage` por **Cloud Firestore** para usuários, pedidos, produtos/estoque e logs de auditoria sincronizados entre dispositivos.
3. **Autorização real:** atribuir `role: 'admin'` (além de `'staff'` / `'client'`) exclusivamente via **Firebase Custom Claims** (Admin SDK / Cloud Functions) e aplicar **Firestore Security Rules** verificando `request.auth.token.role == 'admin'`, bloqueando escrita de estoque, pedidos e papéis por clientes comuns.
4. **Rotação de tokens:** sempre utilizar Service Accounts ou secrets de ambiente em vez de compartilhar tokens CLI em texto aberto.

---

## 12. Critérios de Aceitação e Validação do MVP

Os seguintes cenários foram verificados no navegador (`desktop 1280×712` e `mobile 390×844`, `0` erros de console) e em produção:

- Home com faixa da paleta, 5 categorias, 6 cards em destaque (`2×3`) e Catálogo com todos os produtos + 3 serviços.
- Modal de detalhes com atualização dinâmica de título/unidade/preço ao trocar variações, exibição de classificação e saldo de estoque, e ocultação da seção de tags quando vazia.
- Troca instantânea de idioma (`PT → ES → EN → PT`) em todas as páginas, modais e abas do painel.
- Carrinho persistente com cronômetro regressivo de 10 minutos e banner de lembrete funcional.
- Bloqueio da rota `#admin` para visitantes/não-admins.
- Login admin, CRUD de usuários, criação e ajuste `+1` de produto no **Estoque** (*Arepa Reina Pepiada*), prévia de valor de estoque em tempo real, registro completo no **Log de auditoria** (usuário, e-mail, perfil, data, hora e motivo) e formatação monetária `R$ 4.395,80`.
- Deploy HTTPS ativo em `https://caribean-coffe.web.app` (última publicação validada: `31` arquivos limpos, `sw.js` `v9`; `main` já avançou para `sabor-criollo-v12` com `js/sanitize.js`, cabeçalhos CSP e limite de estoque no carrinho, aguardando redeploy).

---

## 13. Roadmap Sugerido (Fase 2)

1. Conectar **Cloud Firestore** para produtos, estoque, pedidos e auditoria multi-dispositivo em tempo real.
2. Implementar **Firebase Custom Claims** + **Firestore Security Rules** para proteção real das rotas administrativas.
3. Integrar finalização de pedido via **WhatsApp** (resumo formatado) e/ou gateway de pagamento (Pix/Cartão).
4. Adicionar **push notifications** (FCM) e recuperação real de carrinho abandonado.
5. Incluir testes E2E automatizados (Playwright) no workflow de PR e fixação por SHA nas actions caso a política de segurança do repositório exija `sha_pinning_required`.
