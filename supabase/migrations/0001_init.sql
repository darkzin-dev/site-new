-- Schema, RLS, storage and seed for the darkzin portfolio. Run once in Supabase SQL Editor.
create table public.admin_users(user_id uuid primary key references auth.users(id) on delete cascade, email text, created_at timestamptz not null default now());
create table public.site_settings(
  id smallint primary key default 1 check(id=1),
  site_name text not null default 'darkzin' check(char_length(site_name) between 1 and 80),
  badge_text text check(char_length(badge_text)<=40),
  roles text[] not null default '{}', bio text[] not null default '{}',
  meta_description text check(char_length(meta_description)<=300),
  avatar_url text check(avatar_url ~* '^https?://\S+$'), banner_url text check(banner_url ~* '^https?://\S+$'),
  social_links jsonb not null default '[]' check(jsonb_typeof(social_links)='array' and jsonb_array_length(social_links)<=20),
  updated_at timestamptz not null default now());
create table public.projects(
  id uuid primary key default gen_random_uuid(),
  title text not null check(char_length(btrim(title)) between 1 and 120),
  description text not null default '' check(char_length(description)<=2000),
  mark text check(char_length(mark) between 1 and 3), category text check(char_length(category)<=60),
  tags text[] not null default '{}' check(cardinality(tags)<=20),
  cover_image_url text check(cover_image_url ~* '^https?://\S+$'),
  image_urls text[] not null default '{}' check(cardinality(image_urls)<=30),
  main_url text check(main_url ~* '^https?://\S+$' and char_length(main_url)<=2048),
  github_url text check(github_url ~* '^https?://\S+$' and char_length(github_url)<=2048),
  live_demo_url text check(live_demo_url ~* '^https?://\S+$' and char_length(live_demo_url)<=2048),
  extra_links jsonb not null default '[]' check(jsonb_typeof(extra_links)='array' and jsonb_array_length(extra_links)<=20),
  featured boolean not null default false,
  status text not null default 'draft' check(status in('draft','published')),
  display_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index projects_list_idx on public.projects(status, featured, display_order);

create function public.touch() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
create function public.validate_urls() returns trigger language plpgsql set search_path='' as $$
declare u text; j jsonb;
begin
  if tg_table_name='projects' then
    foreach u in array new.image_urls loop if u !~* '^https?://\S+$' then raise exception 'invalid image url'; end if; end loop;
    for j in select * from jsonb_array_elements(new.extra_links) loop if coalesce(j->>'url','') !~* '^https?://\S+$' then raise exception 'invalid link url'; end if; end loop;
  else
    for j in select * from jsonb_array_elements(new.social_links) loop if coalesce(j->>'url','') !~* '^(https?://|mailto:)\S+$' then raise exception 'invalid link url'; end if; end loop;
  end if; return new; end $$;
create trigger projects_touch before update on public.projects for each row execute function public.touch();
create trigger settings_touch before update on public.site_settings for each row execute function public.touch();
create trigger projects_val before insert or update on public.projects for each row execute function public.validate_urls();
create trigger settings_val before insert or update on public.site_settings for each row execute function public.validate_urls();

-- Authorization: only users listed in admin_users (added manually, never via the API) are admins.
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.admin_users where user_id=(select auth.uid())) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.projects enable row level security;
revoke all on public.admin_users, public.site_settings, public.projects from anon, authenticated;
grant select on public.projects, public.site_settings to anon;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update on public.site_settings to authenticated;
grant select on public.admin_users to authenticated;   -- no write grants/policies: only SQL Editor / service role can change admins

create policy admin_self_read on public.admin_users for select to authenticated using(user_id=(select auth.uid()));
create policy settings_read on public.site_settings for select to anon, authenticated using(true);
create policy settings_ins on public.site_settings for insert to authenticated with check(public.is_admin());
create policy settings_upd on public.site_settings for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy projects_read on public.projects for select to anon, authenticated using(status='published' or public.is_admin());
create policy projects_ins on public.projects for insert to authenticated with check(public.is_admin());
create policy projects_upd on public.projects for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy projects_del on public.projects for delete to authenticated using(public.is_admin());

-- Storage: public buckets (public URLs work for visitors; anon cannot list), admin-only writes, enforced types/sizes.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp','image/gif','image/avif']),
 ('banners','banners',true,15728640,array['image/jpeg','image/png','image/webp','image/gif','image/avif']),
 ('projects','projects',true,10485760,array['image/jpeg','image/png','image/webp','image/gif','image/avif']),
 ('media','media',true,10485760,array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict(id) do update set public=excluded.public, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
create policy media_sel on storage.objects for select to authenticated using(bucket_id in('avatars','banners','projects','media') and public.is_admin());
create policy media_ins on storage.objects for insert to authenticated with check(bucket_id in('avatars','banners','projects','media') and public.is_admin());
create policy media_upd on storage.objects for update to authenticated using(bucket_id in('avatars','banners','projects','media') and public.is_admin()) with check(bucket_id in('avatars','banners','projects','media') and public.is_admin());
create policy media_del on storage.objects for delete to authenticated using(bucket_id in('avatars','banners','projects','media') and public.is_admin());

-- Seed: the real content of the existing site (URLs were "#" in the export: fill them in the dashboard).
insert into public.site_settings(id,site_name,badge_text,roles,bio,meta_description,social_links) values(1,'darkzin','portfolio',
 array['developer','reverse engineer'],
 array['I write code and take things apart. Mostly security, reverse engineering and vulnerability research.','I also do design in Photoshop and edits in After Effects.'],
 'darkzin — Developer interested in Cybersecurity, Reverse Engineering and Vulnerability Research.',
 '[{"icon":"discord","label":"Discord","description":"@darkzin","url":"https://discord.com/users/371579095231758336"},
   {"icon":"github","label":"GitHub","description":"darkzin-dev","url":"https://github.com/darkzin-dev"},
   {"icon":"discord","label":"Community","description":"discord.gg/sinister666","url":"https://discord.gg/sinister666"},
   {"icon":"email","label":"Email","description":"darkzin.dev@gmail.com","url":"mailto:darkzin.dev@gmail.com"}]')
on conflict(id) do nothing;
insert into public.projects(title,description,mark,category,tags,featured,status,display_order)
select * from (values
 ('AspectX','Tweaks for the iOS interface.','AX','Customization',array['iOS'],true,'published',10),
 ('Bananatools','CLI tools for iOS devices.','BT','Tools',array['Python'],true,'published',20),
 ('DarkKit','Recon and automation scripts','DK','Security',array[]::text[],false,'published',10),
 ('HexView','Hex viewer for binaries','HV','Reversing',array[]::text[],false,'published',20),
 ('Sideloadr','Sideload apps on iOS','SL','iOS',array[]::text[],false,'published',30),
 ('GestureX','Custom gestures for iOS','GX','iOS',array[]::text[],false,'published',40)) v
where not exists(select 1 from public.projects);
