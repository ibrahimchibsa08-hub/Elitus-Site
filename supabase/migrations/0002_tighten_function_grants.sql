revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile() from public, anon, authenticated;
revoke execute on function public.is_approved() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.submit_quiz(uuid, text, jsonb, boolean) from public, anon;
grant execute on function public.is_approved(), public.is_admin(), public.is_staff() to authenticated;
grant execute on function public.submit_quiz(uuid, text, jsonb, boolean) to authenticated;
do $$ declare p record; begin
  for p in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' and roles = '{public}' loop
    execute format('alter policy %I on %I.%I to authenticated', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;
