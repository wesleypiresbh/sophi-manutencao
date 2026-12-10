create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text,
  role text not null default 'agencia'
    check (role in ('admin','oficina','agencia')),
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.funcionarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text,
  telefone text,
  cargo text,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.equipamentos (
  id uuid primary key default gen_random_uuid(),
  marca_modelo text not null,
  numero_serie text unique,
  patrimonio text unique,
  acessorios text,
  observacoes text,
  status text not null default 'disponivel'
    check (status in ('disponivel','em_campo','manutencao','extraviado','baixado')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ordens_servico (
  id uuid primary key default gen_random_uuid(),
  numero_os text unique,
  equipamento_id uuid not null references public.equipamentos(id),
  status text not null default 'Recebido' check (status in (
    'Recebido','Em análise','Aguardando peça','Em manutenção',
    'Pronto','Em uso (campo)','Devolvido (estoque)','Devolvido (manutenção)',
    'Extraviado','Pendente devolução','Entregue','Sem conserto'
  )),
  defeito_relatado text,
  diagnostico text,
  tecnico_id uuid references public.profiles(id),
  valor numeric(10,2),
  data_entrada date not null default current_date,
  data_saida date,
  observacoes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.movimentacoes (
  id uuid primary key default gen_random_uuid(),
  equipamento_id uuid not null references public.equipamentos(id),
  ordem_servico_id uuid references public.ordens_servico(id),
  funcionario_id uuid references public.funcionarios(id),
  tipo text not null check (tipo in ('entrega','devolucao')),
  data timestamptz not null default now(),
  condicao text check (condicao in ('estoque','manutencao','extraviado')),
  data_prev_retorno date,
  observacoes text,
  created_by uuid references public.profiles(id)
);

create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  ordem_servico_id uuid references public.ordens_servico(id) on delete cascade,
  equipamento_id uuid references public.equipamentos(id) on delete cascade,
  storage_path text not null,
  nome_original text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (ordem_servico_id is not null or equipamento_id is not null)
);

create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;

create trigger trg_profiles_updated before update on public.profiles for each row execute function public.tg_set_updated_at();
create trigger trg_func_updated before update on public.funcionarios for each row execute function public.tg_set_updated_at();
create trigger trg_equip_updated before update on public.equipamentos for each row execute function public.tg_set_updated_at();
create trigger trg_os_updated before update on public.ordens_servico for each row execute function public.tg_set_updated_at();

create or replace function public.set_numero_os()
returns trigger language plpgsql as $$
declare
  ano text := to_char(coalesce(new.data_entrada, current_date), 'YYYY');
  ultimo integer;
begin
  if new.numero_os is null then
    select coalesce(max(split_part(numero_os, '-', 2)::integer), 0)
      into ultimo from public.ordens_servico
      where numero_os like ano || '-%';
    new.numero_os := ano || '-' || lpad((ultimo + 1)::text, 4, '0');
  end if;
  return new;
end; $$;

create trigger trg_set_numero_os before insert on public.ordens_servico
for each row execute function public.set_numero_os();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email,'@',1)),
    new.email,
    'agencia'
  );
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create index idx_os_status on public.ordens_servico(status);
create index idx_os_equip on public.ordens_servico(equipamento_id);
create index idx_mov_equip on public.movimentacoes(equipamento_id);
create index idx_mov_func on public.movimentacoes(funcionario_id);
