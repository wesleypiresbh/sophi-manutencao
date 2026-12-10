# Sophi Manutenção

Sistema interno de gestão de equipamentos e ordens de serviço.

## Stack
- Frontend: Vite + React + TypeScript + Tailwind + React Router
- Backend: Supabase (Postgres + Auth + Storage)
- Deploy: Vercel

## Papéis
- admin: tudo + gerenciar usuários
- oficina: abrir/editar/fechar OS, movimentar equipamentos
- agencia: consultar + cadastrar equipamentos

## Setup local

    npm install
    cp .env.example .env.local
    # preencha com URL e anon key do Supabase
    npm run dev

## Bootstrap do primeiro admin

1. Cadastre-se em /register (entra como agencia)
2. No Supabase: Table Editor -> profiles -> mude seu role para admin
3. Recarregue o app: menu "Usuários" aparece

## Deploy

### Vercel
1. git init && git add . && git commit -m "init"
2. Push para GitHub
3. Vercel -> New Project -> importe
4. Env vars: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
5. Deploy

### Supabase
1. Crie projeto em https://supabase.com
2. SQL Editor: execute as 3 migrações em ordem (001, 002, 003)
3. Authentication -> Email -> desligue "Confirm email"
4. Authentication -> URL Configuration -> Site URL = URL da Vercel
