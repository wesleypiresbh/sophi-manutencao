insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;

create policy "fotos bucket leitura" on storage.objects for select
  using (bucket_id = 'fotos');
create policy "fotos bucket upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.meu_role() in ('admin','oficina'));
create policy "fotos bucket update" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.meu_role() in ('admin','oficina'));
create policy "fotos bucket delete" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.meu_role() in ('admin','oficina'));
