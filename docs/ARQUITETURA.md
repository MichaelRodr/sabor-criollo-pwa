# Arquitetura Técnica — Sabor Criollo PWA

Este documento resume a arquitetura front-end, o gerenciamento de estado local, a estratégia de cache da PWA e os princípios de segurança adotados neste MVP.

## Visão geral dos módulos

| Arquivo | Responsabilidade |
|---|---|
| `js/app.js` | Inicialização do app, navegação SPA por hash (`#home`, `#catalog`, `#about`, `#contact`, `#account`, `#admin` — leitura do hash inicial e `history.replaceState`, sem listener de `hashchange`), renderização de cards, busca/filtros, modal de detalhes, carrinho com limite de `stockQty`, cronômetro de **10 minutos** e registro de pedidos. |
| `js/sanitize.js` | Helpers compartilhados contra XSS: `escapeHtml()` (escape de caracteres especiais) e `sanitizeImageUrl()` (permite apenas caminhos locais em `assets/`, URLs `https://` e Data URLs rasterizadas, bloqueando SVG/HTML inline). |
| `js/i18n.js` | Dicionário base em `pt`, `es` e `en`, mesclado automaticamente com `AUTH_TRANSLATIONS` e `STOCK_TRANSLATIONS`. |
| `js/auth-i18n.js` | Dicionário isolado para autenticação, perfil e painel administrativo em `pt`, `es` e `en`. |
| `js/stock-i18n.js` | Dicionário isolado para controle de estoque, alertas e log de auditoria em `pt`, `es` e `en`. |
| `js/products.js` | Catálogo inicial (`seed`) de produtos com múltiplos idiomas, categorias, tags, imagens e variações (`options`). |
| `js/stock-store.js` | Camada de dados de estoque exclusiva para `admin` (`create`, `update`, `adjust`, `delete`, baixa automática por venda `sale`), cálculo de valor de estoque, exportação CSV e log de auditoria com usuário/data/hora. |
| `js/stock-ui.js` | Aba **Estoque** do dashboard: KPIs, cards com foto/classificação/preço/valor de estoque, preview no popup da loja, upload de foto comprimida, modal de ajuste e tabela de auditoria filtrável (exibe os 40 registros mais recentes; CSV exporta todos os até 150). |
| `js/auth-store.js` | Camada de dados local para usuários, sessão, pedidos e log de auditoria (`audit`). Usa Web Crypto API (`SHA-256`) com salt fixo de MVP (`sc_mvp_salt`) e fallback de 32 bits se `crypto.subtle` não estiver disponível, evitando senhas em texto puro no `localStorage`. |
| `js/auth-ui.js` | Renderização e eventos do modal de autenticação, seletor Google demo, menu do usuário, página de perfil e abas do painel administrativo. |
| `js/firebase-config.js` | Adaptador opcional para **Firebase Auth** (`11.1.0` modular via CDN) com suporte a `GoogleAuthProvider` via popup. |

## Chaves de `localStorage`

| Chave | Descrição |
|---|---|
| `sc_lang` | Idioma selecionado (`pt`, `es`, `en`). |
| `sc_cart` | Itens no carrinho (`productId`, `optionId`, `qty`). |
| `sc_fulfillment` | Modalidade escolhida (`delivery` ou `pickup`). |
| `sc_cart_last_activity` | Timestamp da última interação no carrinho (usado pelo aviso de **10 minutos**). |
| `sc_reminder_shown_for` | Evita exibir o banner repetidamente para o mesmo ciclo de inatividade. |
| `sc_users_v1` | Lista de usuários do MVP (com `passwordHash`). |
| `sc_session_uid_v1` | ID do usuário autenticado na sessão atual. |
| `sc_orders_v1` | Histórico de pedidos realizados no MVP. |
| `sc_audit_v1` | Registro das últimas 30 ações (logins, cadastros, edições admin, estoque e pedidos). |
| `sc_stock_products_v1` | Produtos vivos do catálogo/estoque (inclui `stockQty`, `minStock`, `classification`, `updatedAt`, `updatedBy`). |
| `sc_stock_logs_v1` | Histórico de auditoria do estoque (até 150 registros com ação, antes→depois, motivo, usuário, data e hora). |
| `sc_firebase_config` | Configuração pública do Firebase Web App informada manualmente na aba **Google / Firebase** (se utilizada). |

## Estratégia de cache (`sw.js`)

O Service Worker (`sabor-criollo-v12`) ignora requisições cross-origin (`if (url.origin !== self.location.origin) return;`, evitando interferir em Google Fonts e endpoints Firebase Auth) e combina duas estratégias para a mesma origem:
1. **Network-first com fallback de cache** para navegações HTML e arquivos `.js`, `.css` e `.webmanifest` — garante que atualizações de layout ou tradução apareçam imediatamente sem conflitos entre versões antigas e novas.
2. **Cache-first com fallback de rede** para imagens (`.jpg`, `.svg`) e ícones PWA (`.png`) — mantém carregamento rápido e uso offline.

## Segurança no MVP vs. Produção

- Todo conteúdo digitado pelo usuário (nome, e-mail, endereço, observações, resumo de pedido) passa por `escapeHtml()` e URLs de imagem passam por `sanitizeImageUrl()` (ambos em `js/sanitize.js`) para prevenir XSS. A única exceção intencional de `innerHTML` sem escape é `data-i18n-html` (`index.html`), usado exclusivamente com a chave estática `heroTitle` do dicionário interno.
- `firebase.json` aplica 7 cabeçalhos globais de segurança em `**`: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin-allow-popups` e `Content-Security-Policy` estrita (liberando apenas origens necessárias para Google Fonts e Firebase Auth).
- O administrador logado não pode rebaixar, bloquear ou excluir a própria conta ativa (`self-protection`).
- **Importante para produção:** `localStorage` e controle de papel (`role`) no front-end servem exclusivamente para demonstração do MVP. Em produção, toda autorização de administrador, CRUD de usuários e armazenamento de pedidos devem ser validados no back-end (por exemplo, **Firebase Authentication** + **Cloud Firestore Security Rules** / **Custom Claims** usando `request.auth.token.role == 'admin'`).
