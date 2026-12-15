-- Run AFTER creating your user in Dashboard > Authentication > Users. Replace the email.
insert into public.admin_users(user_id,email) select id,email from auth.users where email='YOU@EXAMPLE.COM';
