-- Проверка прав на чистом локальном Postgres (не на рабочей базе): psql -v ON_ERROR_STOP=1 -f tests/rights.sql
-- Имитирует роли и auth.jwt() из Supabase, потом ставит schema.sql дважды.
\set QUIET on
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create schema auth; grant usage on schema auth to authenticated, anon;
create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
create publication supabase_realtime;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
\ir ../supabase/schema.sql
\ir ../supabase/schema.sql
insert into members values ('owner@test.dev','owner'),('edit@test.dev','edit'),('view@test.dev','view');
create function pg_temp.login(e text, p text default 'google') returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('email', e, 'app_metadata', jsonb_build_object('providers', jsonb_build_array(p)))::text, false) $$;
create function pg_temp.fails(q text, what text) returns text language plpgsql as $$
  begin execute q; exception when others then return 'ok    ' || what || ' (' || sqlerrm || ')'; end $$;
create function pg_temp.fails_or_raise(q text, what text) returns text language plpgsql as $$
  declare r text := pg_temp.fails(q, what); begin if r is null then raise exception 'FAIL: %', what; end if; return r; end $$;
create function pg_temp.yes(v boolean, what text) returns text language plpgsql as $$
  begin if v is not true then raise exception 'FAIL: %', what; end if; return 'ok    ' || what; end $$;
\pset tuples_only on
set role authenticated;
select pg_temp.login('Edit@test.dev');
select save_doc('devices','d1','set','{"name":"D1","f":{"use":{"v":"old"}}}','{"txt":"new"}');
select save_section('d1','install','Установка','[{"k":"power","h":"Питание","v":"12V","by":"fake@x.y"}]',null,'p');
select save_doc('tasks','t1','set','{"title":"T","dev":"d1","by":"fake@x.y"}','{"txt":"t"}');
select save_doc('tasks','t1','delete',null,'{"txt":"del"}');
select pg_temp.yes((select data->'f'->'use'->>'v'='old' and data->'secs'->'install'->>'by'='edit@test.dev' and not data->'secs'->'install'->'b'->0 ? 'by' from docs where id='d1'), 'секция сохраняется целиком, автора ставит сервер');
select pg_temp.yes((select count(*)=4 and bool_and(by='edit@test.dev' and dev='d1') from log), 'каждая правка в журнале с email');
select pg_temp.yes((select b->>'title'='T' from log where k='td'), 'удалённая задача сохранена в журнале');
select pg_temp.fails_or_raise($$select save_section('d1','install','У','[]',null,'x')$$, 'чужую свежую правку секции нельзя затереть вслепую');
select save_section('d1','install','Установка','[]',(select data->'secs'->'install'->>'at' from docs where id='d1'),'p2');
select pg_temp.yes((select count(*)=2 and bool_or(a->'b'->0->>'v'='12V') from log where k='s'), 'прежняя версия секции осталась в журнале');
select pg_temp.fails_or_raise($$select save_doc('devices','d1','update','{"secs":{}}')$$, 'историю секций нельзя обойти');
select pg_temp.fails_or_raise($$select set_member('x@y.z','owner')$$, 'редактор не раздаёт доступ');
select pg_temp.fails_or_raise($$select import_docs('[]')$$, 'редактор не загружает копию');
select pg_temp.fails_or_raise($$select save_doc('devices','d1','delete',null)$$, 'устройство нельзя удалить');
select pg_temp.fails_or_raise($$update docs set data='{}'$$, 'прямой записи в таблицу нет');
select pg_temp.fails_or_raise($$delete from log$$, 'журнал нельзя стереть');
select pg_temp.fails_or_raise($$insert into members values('x@y.z','owner')$$, 'себя нельзя добавить напрямую');
select pg_temp.login('view@test.dev');
select pg_temp.yes((select count(*)=1 from docs), 'читатель видит данные');
select pg_temp.fails_or_raise($$select save_doc('devices','d1','update','{"name":"X"}')$$, 'читатель не правит');
select pg_temp.fails_or_raise($$select save_section('d1','data','Д','[]',null,'x')$$, 'читатель не правит секции');
select pg_temp.login('stranger@test.dev');
select pg_temp.yes((select (select count(*) from docs)+(select count(*) from log)+(select count(*) from members)=0), 'посторонний не видит ничего');
select pg_temp.fails_or_raise($$select save_doc('qa','q1','set','{}')$$, 'посторонний не правит');
select pg_temp.login('owner@test.dev','email');
select pg_temp.yes(my_role() is null and (select count(*)=0 from docs), 'email владельца без входа через Google не работает');
select pg_temp.login('owner@test.dev');
select set_member(' New@Test.dev ','view');
select pg_temp.yes(exists(select 1 from members where email='new@test.dev'), 'владелец приглашает');
select set_member('new@test.dev',null);
select pg_temp.fails_or_raise($$select set_member('owner@test.dev','view')$$, 'последнего владельца убрать нельзя');
select pg_temp.yes(import_docs('[{"col":"devices","id":"d1","data":{}},{"col":"devices","id":"d2","data":{"name":"D2"}}]')=1, 'копия не заменяет существующее');
reset role; set role anon;
select pg_temp.fails_or_raise($$select * from public.docs$$, 'без входа чтение закрыто');
select pg_temp.fails_or_raise($$select public.save_doc('qa','q1','set','{}')$$, 'без входа функции закрыты');
