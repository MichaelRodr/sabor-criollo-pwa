# Pipeline CI/CD — GitHub Actions → Firebase Hosting

Este repositório inclui automação completa de **CI/CD** via **GitHub Actions** para o projeto Firebase **`caribean-coffe`**, sem armazenar chaves ou tokens no código.

## Workflows configurados

| Workflow | Gatilho | O que executa |
|---|---|---|
| `.github/workflows/firebase-hosting-merge.yml` | `push` na branch `main` (ou manual via `workflow_dispatch`) | Valida sintaxe JS, JSONs, arquivos obrigatórios da PWA e ausência de segredos; injeta `FIREBASE_WEB_CONFIG_JSON` (se configurado); publica no canal **`live`** (`https://caribean-coffe.web.app`). |
| `.github/workflows/firebase-hosting-pull-request.yml` | `pull_request` para `main` | Roda as mesmas validações de CI e, para PRs do próprio repositório, publica um **canal de preview temporário** no Firebase Hosting com o link comentado no PR. |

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

## Como testar o pipeline

1. Após criar `FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE`, vá em **Actions → CI/CD — Validate & Deploy to Firebase Hosting (Live) → Run workflow**.
2. A partir daí, todo `git push` na branch `main` (ou merge de PR) validará e publicará automaticamente em:
   - [https://caribean-coffe.web.app](https://caribean-coffe.web.app)

## Segurança incluída no pipeline

- **Validação antes do deploy**: erros de sintaxe JS, JSON inválido ou ausência de `index.html`, `manifest.webmanifest`, `sw.js` ou `firebase.json` bloqueiam o deploy.
- **Verificação contra vazamento de segredos**: interrompe o workflow se detectar padrões de chave privada, GitHub token ou CI token `1//...`.
- **Proteção para PRs de forks**: `preview_deploy` só roda quando o PR vem do próprio repositório.
- **Permissões mínimas**: `contents: read` no workflow de produção; `checks: write` e `pull-requests: write` no workflow de PR (necessárias para o comentário/status de preview).
- **Preview condicional**: se `FIREBASE_SERVICE_ACCOUNT_CARIBEAN_COFFE` ainda não estiver cadastrado no GitHub, o workflow de PR conclui apenas a validação sem publicar canal de preview (enquanto o workflow de `main` falha explicitamente até o secret ser criado).
- **`.git/`, logs e docs ignorados**: `firebase.json` ignora `.git`, dotfiles, `firebase-debug.log`, `*.log`, `README.md` e `docs/**`, garantindo que apenas os arquivos públicos da PWA sejam publicados.
