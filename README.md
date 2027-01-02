# Sabor Criollo — PWA de Comidas e Bebidas Venezuelanas

Progressive Web App (PWA) responsiva para venda de comidas e bebidas com identidade venezuelana, design baseado em **Google Material Design 3**, suporte a **3 idiomas (PT, ES, EN)**, carrinho de compras com **lembrete automático após 10 minutos**, cadastro/login de usuários, integração pronta para **Google Sign-In (Firebase Auth)** e **Painel Dashboard do Administrador**.

> **Aviso de segurança:** este repositório contém **apenas código-fonte de MVP e dados fictícios de demonstração**. Nenhuma chave privada, token, credencial real ou arquivo `.env` está incluído.

---

## Principais funcionalidades

- **PWA instalável e offline-first**
  - `manifest.webmanifest`, ícones (`192×192`, `512×512` e `maskable`) e `sw.js` com estratégia **network-first** para HTML/JS/CSS e **cache-first** para imagens e ícones.
- **3 idiomas em tempo real (`PT` / `ES` / `EN`)**
  - Alternância instantânea no topo com persistência em `localStorage`, cobrindo navegação, catálogo, serviços, modal de produto, carrinho, lembretes, autenticação, perfil e painel administrativo.
- **Catálogo em cards + modal de detalhes**
  - **12 produtos de exemplo**: tequeños clássicos, prato festa de tequeños + guasacaca, cachito de presunto e queijo, combo de cachitos, torta tres leches, quesillo venezuelano, marquesa de chocolate, refrigerantes de lata, refrigerantes de litro, papelón con limón, sucos tropicais e energizantes.
  - Clique em qualquer card para abrir detalhes, ingredientes, escolha de variação/tamanho, quantidade e botão de adicionar ao carrinho.
  - Busca instantânea e filtros por categoria (chips M3) + seção de **Serviços para eventos e empresas**.
- **Carrinho de compras com lembrete de 10 minutos**
  - Opção `Entrega` / `Retirada`, ajuste de quantidades, subtotal/taxa/total e persistência em `localStorage`.
  - Temporizador de inatividade de **10 minutos** com contagem regressiva ao vivo no carrinho e banner convidando a finalizar a compra (inclui botão **Testar aviso** para validação imediata do MVP).
- **Páginas institucionais**
  - **Início**, **Catálogo & Serviços**, **Quem Somos**, **Contato** (com validação e snackbar), **Minha Conta** e **Painel Admin**.
- **Autenticação, Perfil e Painel Dashboard Admin**
  - Cadastro e login por e-mail/senha (hash `SHA-256` via Web Crypto no modo local).
  - Botão **Continuar com Google**:
    - No **Modo MVP Local**, abre um seletor demonstrativo de contas Google para teste imediato.
    - Quando configurado com credenciais do Firebase Web App, usa **Firebase Auth (`GoogleAuthProvider`)** real.
  - **Perfil do usuário**: edição de nome, telefone, endereço padrão e histórico de pedidos vinculado à conta.
  - **Painel do Administrador** (protegido por perfil `admin`):
    - **Visão geral**: KPIs de usuários, ativos, admins, pedidos/receita, gráficos de barras e log de atividade recente.
    - **Usuários**: busca, filtros por perfil/status, criação, edição, promoção/rebaixamento (`Admin` ↔ `Cliente`), bloqueio/ativação, exclusão (com proteção da própria conta) e exportação **CSV**.
    - **Estoque**: cadastro/edição de produtos sincronizados com os cards do catálogo e o popup de detalhes (foto, nome, classificação, preço unitário, quantidade/mínimo e valor de estoque), controles rápidos `−1`/`+1`, ajustes com motivo, upload de foto comprimida, alertas de estoque baixo/esgotado, **log de auditoria completo** (usuário, e-mail, perfil, data, hora e motivo) e exportação **CSV** do estoque e do log.
    - **Pedidos**: tabela de pedidos com atualização de status (`Recebido`, `Em preparo`, `Em entrega`, `Entregue`, `Cancelado`).
    - **Google / Firebase**: formulário para conectar um projeto Firebase real e alternar entre modo local e OAuth Google real.

---

## Paleta de cores aplicada

Baseada na paleta pastel fornecida, com tons derivados acessíveis (WCAG) para texto e botões:

| Token | Hex | Uso principal |
|---|---|---|
| `--pal-coral` | `#FF9D9D` | Pílulas ativas, KPIs, badges e barra superior |
| `--pal-peach` | `#FFC5AA` | Destaques secundários, categorias e status |
| `--pal-cream` | `#EEF8CD` | Fundos tonais, rodapé, seletor de idioma e tabelas |
| `--pal-mint` | `#BBF1D2` | Status ativo, sucesso, botão Dashboard e gradiente |
| `--md-primary` | `#B8424A` | Botões primários, preços e links (alto contraste) |
| `--md-tertiary` | `#236B4B` | Ícones/textos sobre fundos claros/menta |

---

## Estrutura do projeto

```text
sabor-criollo/
├── index.html                  # Shell principal da PWA (views, modais, drawer e snackbar)
├── manifest.webmanifest        # Configuração instalável da PWA
├── sw.js                       # Service Worker (network-first p/ código, cache-first p/ mídia)
├── firebase.json               # Configuração de deploy no Firebase Hosting (ignora .git, docs e scripts)
├── scripts/
│   └── verify-pwa.mjs          # Suíte de verificação (node scripts/verify-pwa.mjs) usada no CI
├── .gitignore                  # Exclusão de segredos, logs, build e arquivos locais
├── README.md                   # Documentação principal
├── css/
│   ├── styles.css              # Design system Material Design 3 + layout responsivo
│   └── auth-admin.css          # Estilos de login, Google picker, perfil, estoque e dashboard
├── js/
│   ├── i18n.js                 # Traduções principais (PT / ES / EN)
│   ├── auth-i18n.js            # Traduções de auth, conta e painel admin (PT / ES / EN)
│   ├── stock-i18n.js           # Traduções do módulo de estoque e auditoria (PT / ES / EN)
│   ├── products.js             # Catálogo inicial (seed) de 12 produtos e variações
│   ├── stock-store.js          # Store de estoque (admin-only), valor total e log de auditoria
│   ├── stock-ui.js             # Cards de estoque, modais, preview e tabela de auditoria
│   ├── firebase-config.js      # Adaptador opcional para Firebase Auth (Google OAuth real)
│   ├── auth-store.js           # Store local de usuários, pedidos, hash e auditoria
│   ├── auth-ui.js              # Controladores de autenticação, perfil e dashboard admin
│   └── app.js                  # Lógica principal (rotas, catálogo, modal, carrinho, timer 10 min)
├── assets/
│   ├── icons/                  # Ícones PWA (192x192, 512x512, maskable)
│   └── images/                 # Fotos otimizadas e ilustrações vetoriais (SVG)
└── docs/
    ├── ARQUITETURA.md          # Detalhes técnicos, chaves de storage e fluxos
    └── FIREBASE_GOOGLE_AUTH.md # Guia passo a passo para ativar Google OAuth real
```

---

## Como executar localmente

O projeto usa **HTML, CSS e ES Modules** sem etapa de build. Sirva a pasta por HTTP (necessário para `ES Modules` e `Service Worker`):

```bash
# Opção 1: Python 3
python3 -m http.server 8090

# Opção 2: Node.js (npx)
npx -y serve -l 8090 .
```

Abra `http://localhost:8090` no navegador.

---

## Contas de demonstração (Modo MVP Local)

> Estes dados são **fictícios** e armazenados apenas no `localStorage` do seu navegador. Ao conectar o Firebase, a autenticação passa a ser validada pelo servidor do Google/Firebase.

| Perfil | E-mail | Senha |
|---|---|---|
| **Admin** | `admin@saborcriollo.app` | `admin123` |
| **Cliente** | `maria@exemplo.com` | `cliente123` |

Também é possível entrar diretamente pelos botões **Demo Admin**, **Demo Cliente** ou **Continuar com Google** (seletor de demonstração).

---

## Documentação adicional

- [Especificação de Sistema (SRS)](./docs/ESPECIFICACAO_SISTEMA.md)
- [Proposta Técnica — Banco de Dados Firebase](./docs/PROPOSTA_BANCO_FIREBASE.md)
- [Backlog de Gestão do Projeto](./docs/BACKLOG_PROJETO.md)
- [Arquitetura técnica e fluxo de dados](./docs/ARQUITETURA.md)
- [Guia de ativação do Google Sign-In com Firebase Auth](./docs/FIREBASE_GOOGLE_AUTH.md)
- [Pipeline CI/CD (GitHub Actions → Firebase Hosting)](./docs/CICD_GITHUB_ACTIONS.md)

---

## Publicação (Deploy)

Por ser uma PWA estática, você pode publicar diretamente a raiz do repositório em:
- **Firebase Hosting**
- **GitHub Pages**
- **Netlify** ou **Vercel**

Para que o prompt de instalação PWA e o `Service Worker` funcionem em produção, utilize **HTTPS**.
