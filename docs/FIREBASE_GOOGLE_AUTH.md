# Guia de Integração: Google Sign-In com Firebase Auth

A PWA **Sabor Criollo** funciona imediatamente em **Modo MVP Local**, mas já traz o adaptador `js/firebase-config.js` pronto para autenticar usuários com **Google OAuth real** via **Firebase Authentication**.

> **Nunca faça commit** de chaves privadas, tokens de serviço (`service-account.json`) ou arquivos `.env` no repositório. As chaves do SDK Web do Firebase (`apiKey`, `authDomain`, `projectId`, `appId`) identificam o app cliente, mas devem ser sempre protegidas com **Authorized Domains** e **Security Rules** no back-end.

## 1. Criar projeto e ativar provedores

1. Acesse o [Firebase Console](https://console.firebase.google.com/) e crie um projeto.
2. Vá em **Authentication → Sign-in method**.
3. Ative os provedores:
   - **Google** (informe o e-mail de suporte e nome público do app).
   - **E-mail/senha** (opcional, caso deseje manter login tradicional via Firebase).
4. Vá em **Authentication → Settings → Authorized domains** e garanta que o domínio onde a PWA está hospedada esteja listado **sem** `https://` e **sem** porta (por exemplo: `localhost`, `seu-app.web.app` ou `seu-usuario.github.io`).

## 2. Obter a configuração do Web App

1. No Firebase Console, acesse **Project settings → General → Your apps**.
2. Clique em **Web (`</>`)** e registre o aplicativo.
3. Copie os campos:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `appId`

## 3. Ativar na PWA (duas opções)

### Opção A — Pela interface (sem editar código)
1. Entre no **Painel do Administrador** usando a conta demo admin.
2. Abra a aba **Google / Firebase**.
3. Preencha os 4 campos e clique em **Salvar e ativar Firebase**.
4. A configuração fica salva apenas no `localStorage` do navegador.

### Opção B — Em código (para ambiente hospedado)
Edite `DEFAULT_FIREBASE_CONFIG` em `js/firebase-config.js`:

```js
export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};
```

> Recomendação: se preferir não deixar nem a config pública versionada, mantenha `DEFAULT_FIREBASE_CONFIG = null` no repositório e injete via pipeline de deploy/CI.

## 4. Próximo passo recomendado para produção

Para persistência multi-dispositivo e segurança real do papel **Admin**:
- Armazene perfis e pedidos no **Cloud Firestore**.
- Atribua o papel `admin` por meio de **Firebase Custom Claims** (via Admin SDK/Cloud Functions), nunca permitindo que o próprio usuário altere `role` pelo cliente.
- Proteja as coleções com **Firestore Security Rules** verificando `request.auth != null` e `request.auth.token.role == 'admin'` para rotas administrativas (mantendo o mesmo esquema de Custom Claim multi-perfil `admin` / `staff` / `client` definido em `docs/PROPOSTA_BANCO_FIREBASE.md`).
