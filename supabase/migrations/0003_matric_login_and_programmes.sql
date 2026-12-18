alter table profiles
  add column matric_no text unique,
  add column programme text check (programme in ('MBBS','BDS'));

create or replace function guard_profile() returns trigger language plpgsql set search_path=public as $$
begin
  if auth.uid() is not null and not is_admin() and (
       new.role <> old.role or new.status <> old.status or new.email <> old.email
       or new.matric_no is distinct from old.matric_no or new.programme is distinct from old.programme) then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;

create function matric_available(p text) returns boolean language sql stable security definer set search_path=public as $$
  select not exists (select 1 from profiles where matric_no = upper(regexp_replace(p, '\s', '', 'g'))) $$;
grant execute on function matric_available(text) to anon, authenticated;
