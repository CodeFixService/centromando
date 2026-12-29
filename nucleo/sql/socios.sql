-- ---------------------------------------------------------------------
-- CodeFix · Socios comunes (lo reparte nucleo/sincronizar.py). Los usan Billetera, Órbita y Estaciona (las otras apps tienen
-- sus propios socios). Solo el administrador dueño agrega o quita socios (CM → Control → 🤝 Socios).
-- G234 🔒: el socio SOLO crea negocios (CM → /admin/ → ＋ Nuevo negocio) y ve los que creó él. Ya no administra: cfx_es_socio() (que las apps
-- suman a su función de administrador) responde siempre que no; quien necesita saber si alguien es socio usa cfx_socio_uid(uid).
-- ---------------------------------------------------------------------
create table if not exists public.cfx_socios (email text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  nombre text not null default '' check (length(nombre) <= 60), creado timestamptz not null default now());
alter table public.cfx_socios enable row level security;
revoke all on public.cfx_socios from anon, authenticated;
create or replace function public.cfx_es_socio() returns boolean
language sql stable security definer set search_path = '' as $$
  select false
$$;
create or replace function public.cfx_socio_uid(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cfx_socios s join auth.users u on lower(u.email) = s.email where u.id = p_uid and u.email_confirmed_at is not null)
$$;
revoke all on function public.cfx_socio_uid(uuid) from public, anon, authenticated;
-- Lo que ve el socio: { puede: ¿puede crear aquí?, negocios: [{ nombre, email, creado }] } solo con los que creó él. Cada app guarda quién lo creó a su manera:
-- Reservaki barberias.socio_id · BiciTaller perfiles.created_by · Billetera negocios.socio_id · Despega profiles.created_by. Las otras apps: nada.
create or replace function public.cfx_socio_mios() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); puede boolean := false; q text; l jsonb;
  tiene constant text := 'select exists (select 1 from pg_catalog.pg_attribute where attrelid = to_regclass($1) and attname = $2 and not attisdropped)';
  a boolean; b boolean; c boolean; d boolean;
begin
  if u is null then return jsonb_build_object('puede', false, 'negocios', '[]'::jsonb); end if;
  execute tiene into a using 'public.barberias', 'socio_id';
  execute tiene into b using 'public.talleres', 'owner_id';
  execute tiene into c using 'public.negocios', 'socio_id';
  execute tiene into d using 'public.profiles', 'empresa';
  if a then
    execute 'select exists (select 1 from public.profiles where id = $1 and role = ''socio'' and not suspended and coalesce((permisos ->> ''crear'')::boolean, false))' into puede using u;
    q := 'select x.nombre, p.email, x.created_at creado from public.barberias x join public.profiles p on p.id = x.owner_id where x.socio_id = $1';
  elsif b then
    execute 'select exists (select 1 from public.perfiles where id = $1 and rol = ''socio'' and not suspendido)' into puede using u;
    q := 'select x.nombre, p.email, p.created_at creado from public.talleres x join public.perfiles p on p.id = x.owner_id where p.created_by = $1';
  elsif c then
    puede := public.cfx_socio_uid(u);
    q := 'select x.nombre, u.email::text, u.created_at creado from public.negocios x join auth.users u on u.id = x.dueno where x.socio_id = $1';
  elsif d then
    puede := public.cfx_socio_uid(u);
    q := 'select p.empresa nombre, p.email, p.created_at creado from public.profiles p where p.role = ''user'' and p.created_by = $1';
  end if;
  if puede then
    execute 'select jsonb_agg(to_jsonb(t) order by t.creado desc) from (' || q || ' order by creado desc limit 500) t' into l using u;
  end if;
  return jsonb_build_object('puede', puede, 'negocios', coalesce(l, '[]'::jsonb));
end $$;
revoke all on function public.cfx_socio_mios() from public, anon;
grant execute on function public.cfx_socio_mios() to authenticated;
create or replace function public.cfx_socios_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform <CHK>;
  return coalesce((select jsonb_agg(jsonb_build_object('email', s.email, 'nombre', s.nombre, 'creado', s.creado, 'tiene_cuenta', exists (select 1 from auth.users u where lower(u.email) = s.email)) order by s.creado) from public.cfx_socios s), '[]');
end $$;
create or replace function public.cfx_socio_guardar(p_email text, p_nombre text default '', p_si boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(p_email));
begin
  perform <CHK>;
  if public.cfx_es_socio() then raise exception 'Solo el administrador agrega o quita socios'; end if;
  if coalesce(p_si, true) then
    insert into public.cfx_socios (email, nombre) values (e, left(coalesce(trim(p_nombre), ''), 60)) on conflict (email) do update set nombre = excluded.nombre;
    perform public.cfx_anotar('socio', 'agregó a ' || e);
  else
    delete from public.cfx_socios where email = e;
    perform public.cfx_anotar('socio', 'quitó a ' || e);
  end if;
end $$;
revoke all on function public.cfx_es_socio(), public.cfx_socios_lista(), public.cfx_socio_guardar(text, text, boolean) from public, anon;
grant execute on function public.cfx_es_socio(), public.cfx_socios_lista(), public.cfx_socio_guardar(text, text, boolean) to authenticated;

