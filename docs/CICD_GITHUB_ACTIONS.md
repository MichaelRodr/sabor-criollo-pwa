# Pipeline CI/CD — GitHub Actions → Firebase Hosting

Este repositório inclui automação completa de **CI/CD** via **GitHub Actions** para o projeto Firebase **`caribean-coffe`**, sem armazenar chaves ou tokens no código.

## Workflows configurados

| Workflow | Gatilho | O que executa |
|---|---|---|
| `.github/workflows/firebase-hosting-merge.yml` | `push` na branch `main` (ou manual via `workflow_dispatch`) | Valida sintaxe JS, JSONs, arquivos obrigatórios da PWA, roda a suíte `scripts/verify-pwa.mjs` e checa ausência de segredos; injeta `FIREBASE_WEB_CONFIG_JSON` (se configurado); publica no canal **`live`** (`https://caribean-coffe.web.app`). |
| `.github/workflows/firebase-hosting-pull-request.yml` | `pull_request` para `main` | Roda as mesmas validações de CI (incluindo `scripts/verify-pwa.mjs`) e, para PRs do próprio repositório, publica um **canal de preview temporário** no Firebase Hosting com o link comentado no PR. |

---

## Configuração única dos Secrets no GitHub

Acesse o repositório → **Settings → Secrets and variables → Actions → New repository secret** e crie:

### 1. `FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE` *(obrigatório para deploy)*
1. No [Firebase Console](https://console.firebase.google.com/), abra **`caribean-coffe`**.
2. Vá em **Project settings → Service accounts → Generate new private key**.
3. Baixe o arquivo `.json` gerado (ele tem permissão para publicar no Firebase Hosting; **nunca faça commit dele no repositório**).
4. Copie **todo o conteúdo JSON** do arquivo e salve como o secret **`FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE`** no GitHub.
5. Apague o arquivo `.json` local depois se não precisar dele.

> Dica de segurança: você também pode criar uma Service Account dedicada no Google Cloud IAM com apenas o papel **Firebase Hosting Admin** (`roles/firebasehosting.admin`).

### 2. `FIREBASE_WEB_CONFIG_JSON` *(opcional — ativa Google Sign-In real no deploy sem versionar config)*
Como mantemos `js/firebase-config.js` limpo (`DEFAULT_FIREBASE_CONFIG = null`) no repositório público, você pode cadastrar a configuração pública do Web App como secret JSON:

```json
{
  "apiKey": "YOUR_FIREBASE_API_KEY",
  "authDomain": "caribean-coffe.firebaseapp.com",
  "projectId": "caribean-coffe",
  "storageBucket": "caribean-coffe.firebasestorage.app",
  "messagingSenderId": "YOUR_SENDER_ID",
  "appId": "YOUR_FIREBASE_APP_ID"
}
```

Durante o deploy, o pipeline injeta automaticamente essa configuração antes de enviar os arquivos para o Firebase Hosting — mantendo o GitHub totalmente livre de chaves.

---

## Suíte de verificação (`scripts/verify-pwa.mjs`)

Script Node.js **sem dependências** executado em CI (PR e `main`) e localmente com:

```bash
node scripts/verify-pwa.mjs
```

Falha (exit code `1`) se detectar:

- **Paridade i18n**: chaves ausentes ou vazias entre `pt` / `es` / `en` em `TRANSLATIONS`, `AUTH_TRANSLATIONS` e `STOCK_TRANSLATIONS`, ou chaves `data-i18n*` usadas em `index.html` sem tradução.
- **Service Worker**: `CACHE_NAME` fora do padrão `sabor-criollo-vN`, itens de `CORE_ASSETS` inexistentes/duplicados ou scripts de `index.html` fora do precache.
- **Sanitização**: regressões em `escapeHtml()` e `sanitizeImageUrl()` (`javascript:`, `http:`, SVG data URL, path traversal, etc.).
- **Limite de estoque no carrinho**: simulação da lógica de `getProductCartQty` / `addToCart` / `updateCartItemQty` de `js/app.js` (clamp por variação, bloqueio no stepper e `stockQty = 0`).
- **Hosting/manifest**: `firebase.json` sem `.git/**`, `*.log`, `docs/**`, `scripts/**` no `ignore` ou sem cabeçalhos de segurança (CSP, HSTS, nosniff, referrer); manifest inválido ou ícones ausentes.

> `scripts/**` é ignorado pelo Firebase Hosting, portanto o script não é publicado.

## Versões das actions

| Action | Versão | Runtime |
|---|---|---|
| `actions/checkout` | `@v7` | `node24` |
| `actions/setup-node` | `@v7` | `node24` |
| `FirebaseExtended/action-hosting-deploy` | `@v0` | `node24` |

As versões estão fixadas por **tag major** (sem SHA pinning). Fixar por SHA é opcional e está registrado em `SEC-01`.

## Como testar o pipeline

1. Após criar `FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE`, vá em **Actions → CI/CD — Validate & Deploy to Firebase Hosting (Live) → Run workflow**.
2. A partir daí, todo `git push` na branch `main` (ou merge de PR) validará e publicará automaticamente em:
   - [https://caribean-coffe.web.app](https://caribean-coffe.web.app)

## Segurança incluída no pipeline

- **Validação antes do deploy**: erros de sintaxe JS, JSON inválido ou ausência de `index.html`, `manifest.webmanifest`, `sw.js` ou `firebase.json` bloqueiam o deploy.
- **Verificação contra vazamento de segredos**: interrompe o workflow se detectar padrões de chave privada, GitHub token ou CI token `1//...`.
- **Proteção para PRs de forks**: `preview_deploy` só roda quando o PR vem do próprio repositório.
- **Permissões mínimas**: `contents: read` no workflow de produção; `checks: write` e `pull-requests: write` no workflow de PR (necessárias para o comentário/status de preview).
- **Preview condicional**: se `FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE` ainda não estiver cadastrado no GitHub, o workflow de PR conclui apenas a validação, emite um **aviso explícito** (`::warning::` + resumo no *Job Summary*) e não publica canal de preview (enquanto o workflow de `main` falha explicitamente até o secret ser criado).
- **`.git/`, logs e docs ignorados**: `firebase.json` ignora `.git`, dotfiles, `firebase-debug.log`, `*.log`, `README.md`, `docs/**` e `scripts/**`, garantindo que apenas os arquivos públicos da PWA sejam publicados.
