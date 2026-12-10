create or replace function public.meu_role()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'agencia');
$$;

alter table public.profiles enable row level security;
create policy "profiles leitura" on public.profiles for select to authenticated using (true);
create policy "profiles self update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles admin" on public.profiles for all to authenticated
  using (public.meu_role() = 'admin') with check (public.meu_role() = 'admin');

alter table public.funcionarios enable row level security;
create policy "func leitura" on public.funcionarios for select to authenticated using (true);
create policy "func admin oficina" on public.funcionarios for all to authenticated
  using (public.meu_role() in ('admin','oficina'))
  with check (public.meu_role() in ('admin','oficina'));

alter table public.equipamentos enable row level security;
create policy "equip leitura" on public.equipamentos for select to authenticated using (true);
create policy "equip insert" on public.equipamentos for insert to authenticated
  with check (public.meu_role() in ('admin','agencia','oficina'));
create policy "equip update" on public.equipamentos for update to authenticated
  using (public.meu_role() in ('admin','oficina'))
  with check (public.meu_role() in ('admin','oficina'));
create policy "equip delete" on public.equipamentos for delete to authenticated
  using (public.meu_role() = 'admin');

alter table public.ordens_servico enable row level security;
create policy "os leitura" on public.ordens_servico for select to authenticated using (true);
create policy "os insert" on public.ordens_servico for insert to authenticated
  with check (public.meu_role() in ('admin','oficina'));
create policy "os update" on public.ordens_servico for update to authenticated
  using (public.meu_role() in ('admin','oficina'))
  with check (public.meu_role() in ('admin','oficina'));
create policy "os delete" on public.ordens_servico for delete to authenticated
  using (public.meu_role() = 'admin');

alter table public.movimentacoes enable row level security;
create policy "mov leitura" on public.movimentacoes for select to authenticated using (true);
create policy "mov insert" on public.movimentacoes for insert to authenticated
  with check (public.meu_role() in ('admin','oficina'));
create policy "mov delete" on public.movimentacoes for delete to authenticated
  using (public.meu_role() = 'admin');

alter table public.fotos enable row level security;
create policy "fotos leitura" on public.fotos for select to authenticated using (true);
create policy "fotos insert" on public.fotos for insert to authenticated
  with check (public.meu_role() in ('admin','oficina'));
create policy "fotos delete" on public.fotos for delete to authenticated
  using (public.meu_role() in ('admin','oficina'));
