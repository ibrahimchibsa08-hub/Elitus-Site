-- Matric format: CLS/25/MBB/00000 (MBBS) or CLS/25/DEN/00000 (Dentistry)
alter table profiles add constraint matric_format check (matric_no ~ '^CLS/[0-9]{2}/(MBB|DEN)/[0-9]{5}$');

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare
  v_code text := upper(trim(new.raw_user_meta_data->>'invite_code'));
  v_matric text := upper(regexp_replace(coalesce(new.raw_user_meta_data->>'matric_no',''), '\s', '', 'g'));
begin
  if v_matric !~ '^CLS/[0-9]{2}/(MBB|DEN)/[0-9]{5}$' then raise exception 'Invalid matric number'; end if;
  if exists (select 1 from profiles where matric_no = v_matric) then raise exception 'Matric number already registered'; end if;
  update invite_codes set uses = uses + 1
   where code = v_code and uses < max_uses and (expires_at is null or expires_at > now());
  if not found then raise exception 'Invalid or expired class code'; end if;
  insert into profiles(id, full_name, email, matric_no, programme)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, v_matric,
          case split_part(v_matric, '/', 3) when 'MBB' then 'MBBS' else 'BDS' end);
  return new;
end $$;
