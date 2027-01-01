-- Библиотека IoT-девайсов: таблицы, права и журнал.
-- Вставьте весь файл в Supabase: SQL Editor, New query, Run. Повторный запуск безопасен.

create table if not exists public.members (
  email text primary key check (email = lower(trim(email)) and email like '%_@_%'),
  role text not null check (role in ('view', 'edit', 'owner')),
  added_at timestamptz not null default now()
);

create table if not exists public.docs (
  col text not null check (col in ('devices', 'tasks', 'qa')),
  id text not null check (id ~ '^[a-z0-9-]{1,80}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) < 200000),
  updated_at timestamptz not null default now(),
  primary key (col, id)
);

create table if not exists public.log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  by text not null,
  dev text not null default '',
  k text not null,
  key text,
  txt text not null,
  b jsonb,
  a jsonb
);
create index if not exists log_dev_at on public.log (dev, at desc);
create index if not exists log_at on public.log (at desc);

-- Кто обращается. Email берётся только из входа через Google: его подтвердил Google.
create or replace function public.my_email() returns text
language sql stable set search_path = '' as $$
  select case when coalesce(auth.jwt() -> 'app_metadata' -> 'providers', '[]'::jsonb) ? 'google'
    then lower(auth.jwt() ->> 'email') end
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.members where email = public.my_email()
$$;

alter table public.members enable row level security;
alter table public.docs enable row level security;
alter table public.log enable row level security;

-- Читают только приглашённые. Политик на запись нет: она идёт через функции ниже.
drop policy if exists read_members on public.members;
create policy read_members on public.members for select to authenticated using ((select public.my_role()) is not null);
drop policy if exists read_docs on public.docs;
create policy read_docs on public.docs for select to authenticated using ((select public.my_role()) is not null);
drop policy if exists read_log on public.log;
create policy read_log on public.log for select to authenticated using ((select public.my_role()) is not null);

revoke all on public.members, public.docs, public.log from anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.members, public.docs, public.log to authenticated;

-- Одна правка и одна запись в журнал вместе. Автора, время, «было» и «стало» ставит сервер.
create or replace function public.save_doc(p_col text, p_id text, p_op text, p_data jsonb, p_ev jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me text := public.my_email();
  r text := public.my_role();
  cur jsonb; patch jsonb := coalesce(p_data, '{}'::jsonb); nxt jsonb;
  was jsonb; became jsonb; kind text;
begin
  if r is null or r not in ('edit', 'owner') then
    raise exception 'no right to edit' using errcode = '42501';
  end if;
  if p_op not in ('set', 'update', 'delete') then raise exception 'bad op'; end if;
  if jsonb_typeof(patch) <> 'object' then raise exception 'bad data'; end if;
  select data into cur from public.docs where col = p_col and id = p_id for update;

  if p_op = 'delete' then
    if p_col = 'devices' then raise exception 'devices are archived, not deleted'; end if;
    if cur is null then raise exception 'not found' using errcode = 'P0002'; end if;
    delete from public.docs where col = p_col and id = p_id;
    was := cur;
  elsif p_op = 'set' then
    if cur is not null then raise exception 'already exists' using errcode = '23505'; end if;
    patch := patch - 'secs';
    if p_col <> 'devices' then patch := patch || jsonb_build_object('by', me, 'at', now()); end if;
    insert into public.docs (col, id, data) values (p_col, p_id, patch);
    became := patch;
  else
    if cur is null then raise exception 'not found' using errcode = 'P0002'; end if;
    if p_col = 'devices' and (patch ? 'f' or patch ? 'secs') then
      raise exception 'passport text is saved by save_section, reload the page';
    end if;
    patch := patch - 'by' - 'at';
    if p_col = 'qa' then patch := patch || jsonb_build_object('by', me, 'at', now()); end if;
    select jsonb_object_agg(x, cur -> x) into was from jsonb_object_keys(patch) x;
    became := patch;
    nxt := cur || patch;
    update public.docs set data = nxt, updated_at = now() where col = p_col and id = p_id;
  end if;

  if p_ev is null then return; end if;
  kind := case when p_col = 'tasks' and p_op = 'delete' then 'td'
    when p_col = 'tasks' then 't' when p_col = 'qa' then 'q' else 'd' end;
  insert into public.log (by, dev, k, key, txt, b, a) values (me,
    case when p_col = 'devices' then p_id else coalesce(nxt, became, was) ->> 'dev' end,
    kind, p_id, left(coalesce(p_ev ->> 'txt', 'Правка'), 500), was, became);
end $$;

-- Текст одной секции паспорта целиком. В журнал попадает полная новая версия, из них складывается история.
-- p_base: время версии, которую человек открыл. Если секцию успели изменить, правка не проходит (код LB409).
create or replace function public.save_section(p_dev text, p_sec text, p_title text, p_blocks jsonb, p_base text, p_txt text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me text := public.my_email();
  r text := public.my_role();
  cur jsonb; was jsonb; became jsonb; bl jsonb;
begin
  if r is null or r not in ('edit', 'owner') then
    raise exception 'no right to edit' using errcode = '42501';
  end if;
  if p_sec is null or p_sec !~ '^[a-z0-9-]{1,40}$' then raise exception 'bad section'; end if;
  if jsonb_typeof(p_blocks) is distinct from 'array' then raise exception 'bad blocks'; end if;
  if jsonb_array_length(p_blocks) > 100 then raise exception 'too many blocks'; end if;
  select data into cur from public.docs where col = 'devices' and id = p_dev for update;
  if cur is null then raise exception 'not found' using errcode = 'P0002'; end if;
  was := cur -> 'secs' -> p_sec;
  if coalesce(was ->> 'at', '') <> coalesce(p_base, '') then
    raise exception 'section changed' using errcode = 'LB409', detail = was ->> 'by';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('k', x ->> 'k', 'h', coalesce(x ->> 'h', ''), 'v', coalesce(x ->> 'v', ''),
    'c', coalesce(x ->> 'c', ''), 's', coalesce(x ->> 's', '')) order by n), '[]'::jsonb)
    into bl from jsonb_array_elements(p_blocks) with ordinality t(x, n);
  became := jsonb_build_object('t', left(coalesce(p_title, ''), 200), 'b', bl, 'by', me, 'at', clock_timestamp());
  update public.docs set updated_at = now(),
    data = cur || jsonb_build_object('secs', coalesce(cur -> 'secs', '{}'::jsonb) || jsonb_build_object(p_sec, became))
    where col = 'devices' and id = p_dev;
  insert into public.log (by, dev, k, key, txt, a)
    values (me, p_dev, 's', p_sec, left(coalesce(p_txt, 'Правка секции'), 500), became);
end $$;
create index if not exists log_section on public.log (dev, key, id desc) where k = 's';

-- Приглашения. p_role = null убирает доступ.
create or replace function public.set_member(p_email text, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(p_email)); was text;
begin
  if public.my_role() is distinct from 'owner' then
    raise exception 'owner only' using errcode = '42501';
  end if;
  lock table public.members in share row exclusive mode;
  select role into was from public.members where email = e;
  if was = 'owner' and p_role is distinct from 'owner'
    and (select count(*) from public.members where role = 'owner') = 1 then
    raise exception 'last owner' using errcode = 'P0001';
  end if;
  if p_role is null then delete from public.members where email = e;
  else insert into public.members (email, role) values (e, p_role)
    on conflict (email) do update set role = excluded.role;
  end if;
  insert into public.log (by, k, txt) values (public.my_email(), 'm',
    'Доступ ' || e || ': ' || coalesce(was, 'нет') || ' → ' || coalesce(p_role, 'нет'));
end $$;

-- Загрузка копии. Существующие записи не заменяет.
create or replace function public.import_docs(p_docs jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if public.my_role() is distinct from 'owner' then
    raise exception 'owner only' using errcode = '42501';
  end if;
  insert into public.docs (col, id, data)
    select x ->> 'col', x ->> 'id', x -> 'data' from jsonb_array_elements(p_docs) x
    on conflict do nothing;
  get diagnostics n = row_count;
  insert into public.log (by, k, txt) values (public.my_email(), 'd', 'Загружена копия, новых записей: ' || n);
  return n;
end $$;

revoke all on function public.my_email(), public.my_role(), public.save_doc(text, text, text, jsonb, jsonb),
  public.save_section(text, text, text, jsonb, text, text),
  public.set_member(text, text), public.import_docs(jsonb) from public, anon;
grant execute on function public.my_email(), public.my_role(), public.save_doc(text, text, text, jsonb, jsonb),
  public.save_section(text, text, text, jsonb, text, text),
  public.set_member(text, text), public.import_docs(jsonb) to authenticated;

-- Правки коллег видны сразу, без обновления страницы.
do $$ declare t text; begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['docs', 'log', 'members'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
