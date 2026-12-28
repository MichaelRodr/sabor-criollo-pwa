# Arquitetura Técnica — Sabor Criollo PWA

Este documento resume a arquitetura front-end, o gerenciamento de estado local, a estratégia de cache da PWA e os princípios de segurança adotados neste MVP.

## Visão geral dos módulos

| Arquivo | Responsabilidade |
|---|---|
| `js/app.js` | Inicialização do app, roteamento SPA via hash (`#home`, `#catalog`, `#about`, `#contact`, `#account`, `#admin`), renderização de cards, busca/filtros, modal de detalhes, carrinho de compras, cronômetro de **10 minutos** e registro de pedidos. |
| `js/i18n.js` | Dicionário base em `pt`, `es` e `en`, mesclado automaticamente com `AUTH_TRANSLATIONS`. |
| `js/auth-i18n.js` | Dicionário isolado para autenticação, perfil e painel administrativo em `pt`, `es` e `en`. |
| `js/products.js` | Lista de produtos com suporte a múltiplos idiomas, categorias, tags, imagens e variações com delta de preço (`options`). |
| `js/auth-store.js` | Camada de dados local para usuários, sessão, pedidos e log de auditoria (`audit`). Usa Web Crypto API (`SHA-256`) para não gravar senhas em texto puro no `localStorage`. |
| `js/auth-ui.js` | Renderização e eventos do modal de autenticação, seletor Google demo, menu do usuário, página de perfil e 4 abas do painel administrativo. |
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
| `sc_audit_v1` | Registro das últimas 30 ações (logins, cadastros, edições admin e pedidos). |
| `sc_firebase_config` | Configuração pública do Firebase Web App informada manualmente na aba **Google / Firebase** (se utilizada). |

## Estratégia de cache (`sw.js`)

O Service Worker (`sabor-criollo-v6`) combina duas estratégias:
1. **Network-first com fallback de cache** para navegações HTML e arquivos `.js`, `.css` e `.webmanifest` da mesma origem — garante que atualizações de layout ou tradução apareçam imediatamente sem conflitos entre versões antigas e novas.
2. **Cache-first com fallback de rede** para imagens (`.jpg`, `.svg`) e ícones PWA (`.png`) — mantém carregamento rápido e uso offline.

## Segurança no MVP vs. Produção

- Todo conteúdo digitado pelo usuário (nome, e-mail, endereço, observações, resumo de pedido) passa por `escapeHtml()` antes de ser inserido no DOM para prevenir XSS.
- O administrador logado não pode rebaixar, bloquear ou excluir a própria conta ativa (`self-protection`).
- **Importante para produção:** `localStorage` e controle de papel (`role`) no front-end servem exclusivamente para demonstração do MVP. Em produção, toda autorização de administrador, CRUD de usuários e armazenamento de pedidos devem ser validados no back-end (por exemplo, **Firebase Authentication** + **Cloud Firestore Security Rules** / **Custom Claims**).
