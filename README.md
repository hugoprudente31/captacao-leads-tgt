# Captação de Leads — Óticas TGT

Sistema sem login para uso dos consultores.

## Fluxo

1. O consultor abre o link.
2. Preenche nome, e-mail, WhatsApp, loja, origem e consultor.
3. A API valida os dados.
4. O cadastro é salvo no PostgreSQL.
5. O contato é enviado à Lista VIP do MailingBoss.
6. Se o MailingBoss falhar, o lead permanece salvo com status `pendente`.

## Tecnologias

- Node.js
- Express
- PostgreSQL
- Railway
- HTML, CSS e JavaScript
- MailingBoss / Builderall

## Instalação local

```bash
npm install
cp .env.example .env
npm run migrate
npm run dev
```

Acesse:

```text
http://localhost:3000
```

## Deploy no Railway

1. Crie um repositório no GitHub.
2. Envie todos os arquivos deste projeto.
3. No Railway, crie um novo projeto usando o repositório.
4. Adicione um serviço PostgreSQL.
5. Configure as variáveis:

```env
NODE_ENV=production
DATABASE_URL=${{Postgres.DATABASE_URL}}
MAILINGBOSS_SUBSCRIBE_URL=https://app.mailingboss.com/lists/69aed2fb15918/subscribe
FORM_ACCESS_KEY=uma-chave-opcional
RATE_LIMIT_MAX=60
```

6. Faça o deploy.

O comando configurado executa as migrações automaticamente:

```bash
npm run migrate && npm start
```

## Link protegido sem login

Quando `FORM_ACCESS_KEY` estiver configurada, use:

```text
https://seu-dominio.com/?key=uma-chave-opcional
```

Sem a chave correta, a API bloqueia o cadastro.

## MailingBoss

Campos enviados:

- `EMAIL`
- `FNAME`
- `PHONE`
- `SUACIDADE[]`
- `ORIGIN_UID`
- `METACSUM`

Mapeamento de cidade:

- Gonzaga: `10` — Santos
- Pitangueiras: `12` — Guarujá
- Enseada: `12` — Guarujá
- Santo Antônio: `12` — Guarujá

## Reenvio de contatos pendentes

Rota:

```http
POST /api/retry-mailingboss
```

Quando houver `FORM_ACCESS_KEY`, envie a chave no cabeçalho:

```http
X-Form-Key: sua-chave
```

## Segurança

- Não coloque senhas ou tokens no GitHub.
- Use variáveis do Railway.
- O sistema possui limite de requisições por IP.
- O PostgreSQL é sempre o registro principal.
