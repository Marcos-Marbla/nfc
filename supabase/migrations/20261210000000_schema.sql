-- =====================================================================
-- Carta en vídeo: esquema, permisos (RLS) y almacenamiento
-- =====================================================================

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.menu_layout as enum ('grid', 'strips');
create type public.dish_status as enum ('draft', 'published', 'hidden');
create type public.media_kind as enum ('image', 'video');
create type public.nutrition_basis as enum ('per_serving', 'per_100g');

-- ---------------------------------------------------------------------
-- Propietarios de la plataforma (administrador general).
-- Solo se escribe con la clave de servicio (script del servidor).
-- ---------------------------------------------------------------------
create table public.platform_owners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Restaurantes
-- ---------------------------------------------------------------------
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  tagline text check (tagline is null or char_length(tagline) <= 160),
  logo_media_id uuid,
  color_primary text not null default '#1f3d2b' check (color_primary ~ '^#[0-9a-fA-F]{6}$'),
  color_accent text not null default '#e8a33d' check (color_accent ~ '^#[0-9a-fA-F]{6}$'),
  color_background text not null default '#fbf7f0' check (color_background ~ '^#[0-9a-fA-F]{6}$'),
  layout public.menu_layout not null default 'grid',
  currency text not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Asignaciones usuario ↔ restaurante
create table public.restaurant_members (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);
create index restaurant_members_user_idx on public.restaurant_members (user_id);

-- Medios (fotos, vídeos, portadas, logotipos) almacenados en Storage
create table public.media (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  kind public.media_kind not null,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now(),
  unique (restaurant_id, id),
  -- la ruta siempre empieza por el id del restaurante
  check (split_part(storage_path, '/', 1) = restaurant_id::text)
);

alter table public.restaurants
  add constraint restaurants_logo_fk
  foreign key (id, logo_media_id) references public.media (restaurant_id, id)
  on delete set null (logo_media_id);

-- Categorías
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, id)
);
create index categories_restaurant_idx on public.categories (restaurant_id, position);

-- Platos
create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 600),
  price_cents integer not null check (price_cents >= 0 and price_cents <= 100000000),
  status public.dish_status not null default 'draft',
  position integer not null default 0,
  photo_media_id uuid,
  video_media_id uuid,
  poster_media_id uuid,
  -- null = el restaurante no ha declarado alérgenos → «Consulta al personal»
  allergens text[],
  dietary_tags text[] not null default '{}',
  nutrition_basis public.nutrition_basis,
  nutrition jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- la categoría y los medios deben pertenecer al mismo restaurante
  foreign key (restaurant_id, category_id) references public.categories (restaurant_id, id) on delete cascade,
  foreign key (restaurant_id, photo_media_id) references public.media (restaurant_id, id) on delete set null (photo_media_id),
  foreign key (restaurant_id, video_media_id) references public.media (restaurant_id, id) on delete set null (video_media_id),
  foreign key (restaurant_id, poster_media_id) references public.media (restaurant_id, id) on delete set null (poster_media_id),
  check (allergens is null or allergens <@ array['gluten','crustaceos','huevos','pescado','cacahuetes','soja','lacteos','frutos_cascara','apio','mostaza','sesamo','sulfitos','altramuces','moluscos']::text[]),
  check (dietary_tags <@ array['vegetariano','vegano','sin_gluten','sin_lactosa','picante','halal']::text[]),
  check (jsonb_typeof(nutrition) = 'object'),
  -- un plato publicado necesita un medio: foto, o vídeo con portada
  check (status <> 'published' or photo_media_id is not null or (video_media_id is not null and poster_media_id is not null)),
  check (video_media_id is null or poster_media_id is not null or status <> 'published')
);
create index dishes_restaurant_idx on public.dishes (restaurant_id, category_id, position);

-- Solicitudes de demo desde la landing
create table public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  contact_name text not null check (char_length(btrim(contact_name)) between 2 and 120),
  restaurant_name text not null check (char_length(btrim(restaurant_name)) between 2 and 120),
  email extensions.citext not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (phone is null or char_length(phone) <= 40),
  city text check (city is null or char_length(city) <= 80),
  message text check (message is null or char_length(message) <= 1000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------
create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger restaurants_touch before update on public.restaurants for each row execute function public.touch_updated_at();
create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();
create trigger dishes_touch before update on public.dishes for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Funciones de autorización
-- ---------------------------------------------------------------------
create function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_owners where user_id = (select auth.uid()));
$$;

create function public.is_member(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.restaurant_members where restaurant_id = rid and user_id = (select auth.uid()))
      or exists (select 1 from public.platform_owners where user_id = (select auth.uid()));
$$;

revoke all on function public.is_owner() from public, anon;
revoke all on function public.is_member(uuid) from public, anon;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.is_member(uuid) to authenticated;

-- El slug es estable y solo el propietario activa/desactiva una carta
create function public.guard_restaurant_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.slug is distinct from old.slug then
    raise exception 'El slug de un restaurante no se puede cambiar' using errcode = '42501';
  end if;
  if new.is_active is distinct from old.is_active
     and coalesce((select auth.role()), '') <> 'service_role'
     and session_user <> 'postgres'
     and not public.is_owner() then
    raise exception 'Solo el administrador general puede activar o desactivar una carta' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger restaurants_guard before update on public.restaurants
  for each row execute function public.guard_restaurant_update();

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.platform_owners enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_members enable row level security;
alter table public.media enable row level security;
alter table public.categories enable row level security;
alter table public.dishes enable row level security;
alter table public.demo_requests enable row level security;

-- El rol anónimo no lee tablas directamente: usa public_menu().
revoke all on all tables in schema public from anon;
grant insert on public.demo_requests to anon, authenticated;

create policy "owner lee propietarios" on public.platform_owners
  for select to authenticated using (user_id = (select auth.uid()));

create policy "miembros leen su restaurante" on public.restaurants
  for select to authenticated using (public.is_member(id));
create policy "propietario crea restaurantes" on public.restaurants
  for insert to authenticated with check (public.is_owner());
create policy "miembros editan su restaurante" on public.restaurants
  for update to authenticated using (public.is_member(id)) with check (public.is_member(id));
create policy "propietario borra restaurantes" on public.restaurants
  for delete to authenticated using (public.is_owner());

create policy "ver asignaciones" on public.restaurant_members
  for select to authenticated using (user_id = (select auth.uid()) or public.is_owner());
create policy "propietario asigna" on public.restaurant_members
  for insert to authenticated with check (public.is_owner());
create policy "propietario revoca" on public.restaurant_members
  for delete to authenticated using (public.is_owner());

create policy "miembros leen medios" on public.media
  for select to authenticated using (public.is_member(restaurant_id));
create policy "miembros crean medios" on public.media
  for insert to authenticated with check (public.is_member(restaurant_id));
create policy "miembros borran medios" on public.media
  for delete to authenticated using (public.is_member(restaurant_id));

create policy "miembros leen categorías" on public.categories
  for select to authenticated using (public.is_member(restaurant_id));
create policy "miembros crean categorías" on public.categories
  for insert to authenticated with check (public.is_member(restaurant_id));
create policy "miembros editan categorías" on public.categories
  for update to authenticated using (public.is_member(restaurant_id)) with check (public.is_member(restaurant_id));
create policy "miembros borran categorías" on public.categories
  for delete to authenticated using (public.is_member(restaurant_id));

create policy "miembros leen platos" on public.dishes
  for select to authenticated using (public.is_member(restaurant_id));
create policy "miembros crean platos" on public.dishes
  for insert to authenticated with check (public.is_member(restaurant_id));
create policy "miembros editan platos" on public.dishes
  for update to authenticated using (public.is_member(restaurant_id)) with check (public.is_member(restaurant_id));
create policy "miembros borran platos" on public.dishes
  for delete to authenticated using (public.is_member(restaurant_id));

create policy "cualquiera solicita demo" on public.demo_requests
  for insert to anon, authenticated with check (true);
create policy "propietario lee demos" on public.demo_requests
  for select to authenticated using (public.is_owner());

-- ---------------------------------------------------------------------
-- API pública: solo restaurantes activos y platos publicados
-- ---------------------------------------------------------------------
create function public.public_menu(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with r as (
    select * from public.restaurants where slug = p_slug and is_active
  ), d as (
    select d.* from public.dishes d join r on r.id = d.restaurant_id
    where d.status = 'published'
      and (d.photo_media_id is not null or (d.video_media_id is not null and d.poster_media_id is not null))
  ), c as (
    select c.* from public.categories c join r on r.id = c.restaurant_id
    where exists (select 1 from d where d.category_id = c.id)
  )
  select case when not exists (select 1 from r) then null else jsonb_build_object(
    'restaurant', (select jsonb_build_object(
        'id', r.id, 'slug', r.slug, 'name', r.name, 'tagline', r.tagline,
        'logo_path', (select m.storage_path from public.media m where m.id = r.logo_media_id),
        'color_primary', r.color_primary, 'color_accent', r.color_accent,
        'color_background', r.color_background, 'layout', r.layout, 'currency', r.currency)
      from r),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.position, c.created_at) from c), '[]'::jsonb),
    'dishes', coalesce((select jsonb_agg(jsonb_build_object(
        'id', d.id, 'category_id', d.category_id, 'name', d.name, 'description', d.description,
        'price_cents', d.price_cents,
        'photo_path', (select m.storage_path from public.media m where m.id = d.photo_media_id),
        'video_path', (select m.storage_path from public.media m where m.id = d.video_media_id),
        'poster_path', (select m.storage_path from public.media m where m.id = d.poster_media_id),
        'allergens', d.allergens, 'dietary_tags', d.dietary_tags,
        'nutrition_basis', d.nutrition_basis, 'nutrition', d.nutrition)
        order by c.position, c.created_at, d.position, d.created_at)
      from d join c on c.id = d.category_id), '[]'::jsonb)
  ) end;
$$;
revoke all on function public.public_menu(text) from public;
grant execute on function public.public_menu(text) to anon, authenticated;

-- ¿Puede el público leer este objeto de Storage?
create function public.is_public_media(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.media m
    join public.restaurants r on r.id = m.restaurant_id and r.is_active
    where m.storage_path = p_path
      and (
        r.logo_media_id = m.id
        or exists (
          select 1 from public.dishes d
          where d.restaurant_id = r.id and d.status = 'published'
            and m.id in (d.photo_media_id, d.video_media_id, d.poster_media_id)
        )
      )
  );
$$;
revoke all on function public.is_public_media(text) from public;
grant execute on function public.is_public_media(text) to anon, authenticated;

create function public.can_manage_path(p_path text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare rid uuid;
begin
  begin
    rid := split_part(p_path, '/', 1)::uuid;
  exception when others then
    return false;
  end;
  return public.is_member(rid);
end $$;
revoke all on function public.can_manage_path(text) from public, anon;
grant execute on function public.can_manage_path(text) to authenticated;

-- ---------------------------------------------------------------------
-- Storage: bucket privado; lectura pública solo de medios publicados
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-media', 'menu-media', false, 104857600,
        array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "menu-media lectura pública de publicados" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'menu-media' and public.is_public_media(name));
create policy "menu-media lectura de miembros" on storage.objects
  for select to authenticated
  using (bucket_id = 'menu-media' and public.can_manage_path(name));
create policy "menu-media subida de miembros" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'menu-media' and public.can_manage_path(name));
create policy "menu-media edición de miembros" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-media' and public.can_manage_path(name))
  with check (bucket_id = 'menu-media' and public.can_manage_path(name));
create policy "menu-media borrado de miembros" on storage.objects
  for delete to authenticated
  using (bucket_id = 'menu-media' and public.can_manage_path(name));

-- Búsqueda de usuario por email: solo para el servidor (clave de servicio)
create function public.find_user_id_by_email(p_email text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;
revoke all on function public.find_user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.find_user_id_by_email(text) to service_role;
