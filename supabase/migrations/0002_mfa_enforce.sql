-- Server-side 2FA enforcement: once an admin has a verified authenticator, only 2FA-verified (aal2) sessions count as admin.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.admin_users where user_id=(select auth.uid()))
   and ( (select auth.jwt()->>'aal')='aal2'
         or not exists(select 1 from auth.mfa_factors where user_id=(select auth.uid()) and status='verified') ) $$;
