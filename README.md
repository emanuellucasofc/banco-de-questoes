# Treino de Português (Vercel + Neon Postgres)

## Deploy
1. Em vercel.com: Add New > Project > importe o repositório. Framework Preset: Other. Clique em Deploy.
2. No projeto: aba Storage > crie/conecte um banco Neon (Postgres). Isso define `DATABASE_URL`.
3. Settings > Environment Variables: crie `ADMIN_TOKEN` (12 caracteres ou mais).
4. Deployments > no último deploy, Redeploy (para as variáveis valerem).

## Publicar questões
Abra "Administrador", informe a senha e marque a autorização. Importe a prova e clique em
"Publicar para todos". Publique apenas questões suas ou com autorização da banca.
Limite: 200 questões por envio.

## Testar no computador
    npm install
    npx vercel link
    npx vercel env pull
    npx vercel dev

## Dados
Questões compartilhadas ficam no Neon. Progresso e anotações ficam no navegador de cada pessoa.
