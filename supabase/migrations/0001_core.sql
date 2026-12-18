-- ELITUS core schema v1 — run once in Supabase SQL editor or `supabase db push`
create extension if not exists pgcrypto;

create type user_role as enum ('student','moderator','admin');
create type account_status as enum ('pending','approved','suspended');
create type review_status as enum ('pending','approved','rejected');

-- ───────── Accounts ─────────
create table invite_codes (
  code text primary key,
  max_uses int not null default 250,
  uses int not null default 0,
  expires_at timestamptz,
  created_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  email text not null,
  role user_role not null default 'student',
  status account_status not null default 'pending',
  level text default '100L',
  bio text check (char_length(bio) <= 300),
  avatar_url text,
  interests text[] default '{}',
  public_birthday date,            -- only set if student opts into the birthday wall
  onboarded boolean default false,
  created_at timestamptz default now()
);

create function is_approved() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from profiles where id = auth.uid() and status = 'approved') $$;
create function is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from profiles where id = auth.uid() and status = 'approved' and role = 'admin') $$;
create function is_staff() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from profiles where id = auth.uid() and status = 'approved' and role in ('admin','moderator')) $$;

-- Pre-check used by the sign-up form (callable before login)
create function check_invite_code(p text) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from invite_codes where code = p and uses < max_uses and (expires_at is null or expires_at > now())) $$;
grant execute on function check_invite_code(text) to anon, authenticated;

-- Every sign-up must carry a valid class code; account starts as pending approval
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare v_code text := new.raw_user_meta_data->>'invite_code';
begin
  update invite_codes set uses = uses + 1
   where code = v_code and uses < max_uses and (expires_at is null or expires_at > now());
  if not found then raise exception 'Invalid or expired class code'; end if;
  insert into profiles(id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Students can't promote or approve themselves
create function guard_profile() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not is_admin()
     and (new.role <> old.role or new.status <> old.status or new.email <> old.email) then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on profiles for each row execute function guard_profile();

-- ───────── Class content (admin-managed) ─────────
create table countdowns (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('graduation','exam','other')), label text not null, target_at timestamptz not null);
create table announcements (id uuid primary key default gen_random_uuid(), title text not null, body text not null, pinned boolean default false, author_id uuid references profiles, created_at timestamptz default now());
create table events (id uuid primary key default gen_random_uuid(), title text not null, description text, location text, starts_at timestamptz not null, ends_at timestamptz, capacity int, created_by uuid references profiles, created_at timestamptz default now());
create table timetable_entries (id uuid primary key default gen_random_uuid(), day_of_week smallint check (day_of_week between 0 and 6), starts time not null, ends time not null, title text not null, subject text, venue text);
create table subjects (id uuid primary key default gen_random_uuid(), name text unique not null, slug text unique not null);

create table event_rsvps (event_id uuid references events on delete cascade, user_id uuid references profiles on delete cascade, status text not null default 'going' check (status in ('going','maybe','not_going')), primary key (event_id, user_id));

-- ───────── Academic hub ─────────
create table resources (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references subjects,
  topic text,
  title text not null,
  kind text not null check (kind in ('notes','pdf','slides','past_questions','manual','other')),
  file_path text not null unique,
  file_size bigint,
  mime text,
  uploaded_by uuid references profiles default auth.uid(),
  status review_status not null default 'pending',
  reviewed_by uuid references profiles,
  reviewed_at timestamptz,
  created_at timestamptz default now()
);

-- ───────── Community ─────────
create table posts (id uuid primary key default gen_random_uuid(), author_id uuid references profiles on delete cascade default auth.uid(), kind text not null default 'post' check (kind in ('post','question','discovery','experience','poll','resource')), body text not null check (char_length(body) <= 5000), subject_id uuid references subjects, resource_id uuid references resources, poll_options jsonb, is_hidden boolean default false, created_at timestamptz default now());
create table comments (id uuid primary key default gen_random_uuid(), post_id uuid references posts on delete cascade, parent_id uuid references comments on delete cascade, author_id uuid references profiles on delete cascade default auth.uid(), body text not null check (char_length(body) <= 2000), created_at timestamptz default now());
create table reactions (post_id uuid references posts on delete cascade, user_id uuid references profiles on delete cascade default auth.uid(), emoji text not null default '❤️', primary key (post_id, user_id, emoji));
create table poll_votes (post_id uuid references posts on delete cascade, user_id uuid references profiles on delete cascade default auth.uid(), option_idx int not null, primary key (post_id, user_id));
create table reports (id uuid primary key default gen_random_uuid(), post_id uuid references posts on delete cascade, comment_id uuid references comments on delete cascade, reporter_id uuid references profiles default auth.uid(), reason text not null, resolved boolean default false, created_at timestamptz default now());

-- ───────── Personal (owner-only) ─────────
create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade default auth.uid(), type text, title text not null, body text, link text, read_at timestamptz, created_at timestamptz default now());
create table study_tasks (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade default auth.uid(), title text not null, subject text, due_at timestamptz, duration_min int, done_at timestamptz, source text default 'manual' check (source in ('manual','ai')), created_at timestamptz default now());
create table reminders (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade default auth.uid(), title text not null, remind_at timestamptz not null, repeat text check (repeat in ('none','daily','weekly')), created_at timestamptz default now());
create table focus_sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade default auth.uid(), minutes int not null, started_at timestamptz default now());
create table ai_conversations (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade default auth.uid(), title text, created_at timestamptz default now());
create table ai_messages (id uuid primary key default gen_random_uuid(), conversation_id uuid not null references ai_conversations on delete cascade, user_id uuid not null references profiles on delete cascade default auth.uid(), role text not null check (role in ('user','assistant')), content text not null, sources jsonb, created_at timestamptz default now());
create table private_documents (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade default auth.uid(), title text not null, file_path text not null unique, mime text, size bigint, processing_status text default 'queued' check (processing_status in ('queued','processing','ready','failed')), created_at timestamptz default now());

-- ───────── Quiz centre ─────────
create table quiz_questions (id uuid primary key default gen_random_uuid(), subject_id uuid references subjects, topic text, difficulty smallint default 2 check (difficulty between 1 and 3), type text not null default 'mcq' check (type in ('mcq','short','essay')), stem text not null, options jsonb, daily_on date unique, created_by uuid references profiles default auth.uid(), created_at timestamptz default now());
-- Answers live apart so students can't read them before attempting
create table quiz_keys (question_id uuid primary key references quiz_questions on delete cascade, answer jsonb not null, explanation text);
create table quiz_attempts (id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade, subject_id uuid references subjects, mode text not null, answers jsonb not null, score int, total int, is_public boolean default false, created_at timestamptz default now());

-- Server-side grading (answers format: {"<question_id>": <answer>})
create function submit_quiz(p_subject uuid, p_mode text, p_answers jsonb, p_public boolean default false)
returns quiz_attempts language plpgsql security definer set search_path=public as $$
declare r quiz_attempts; v_score int := 0; v_total int := 0; k record;
begin
  if not is_approved() then raise exception 'Account not approved'; end if;
  for k in select question_id, answer from quiz_keys
           where question_id::text in (select jsonb_object_keys(p_answers)) loop
    v_total := v_total + 1;
    if p_answers -> (k.question_id::text) = k.answer then v_score := v_score + 1; end if;
  end loop;
  insert into quiz_attempts(user_id, subject_id, mode, answers, score, total, is_public)
  values (auth.uid(), p_subject, p_mode, p_answers, v_score, v_total, p_public) returning * into r;
  return r;
end $$;

-- ───────── Row Level Security ─────────
alter table invite_codes enable row level security;
create policy admin_all on invite_codes for all using (is_admin()) with check (is_admin());

alter table profiles enable row level security;
create policy read_class on profiles for select using (id = auth.uid() or is_approved());
create policy update_self on profiles for update using (id = auth.uid() or is_admin());

do $$ declare t text; begin
  -- class-readable, admin-written
  foreach t in array array['countdowns','announcements','events','timetable_entries','subjects'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy class_read on %I for select using (is_approved())', t);
    execute format('create policy admin_write on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
  -- strictly private to the owner
  foreach t in array array['notifications','study_tasks','reminders','focus_sessions','ai_conversations','private_documents'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy owner_all on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid() and is_approved())', t);
  end loop;
end $$;

alter table ai_messages enable row level security;
create policy owner_all on ai_messages for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()));

alter table event_rsvps enable row level security;
create policy class_read on event_rsvps for select using (is_approved());
create policy own_write on event_rsvps for all using (user_id = auth.uid()) with check (user_id = auth.uid() and is_approved());

alter table resources enable row level security;
create policy read_ok on resources for select using ((status = 'approved' and is_approved()) or uploaded_by = auth.uid() or is_staff());
create policy upload on resources for insert with check (uploaded_by = auth.uid() and status = 'pending' and is_approved());
create policy review on resources for update using (is_staff());
create policy remove on resources for delete using (is_staff() or (uploaded_by = auth.uid() and status = 'pending'));

alter table posts enable row level security;
create policy read_posts on posts for select using (is_approved() and (not is_hidden or author_id = auth.uid() or is_staff()));
create policy create_post on posts for insert with check (author_id = auth.uid() and is_approved() and not is_hidden);
create policy edit_post on posts for update using ((author_id = auth.uid() and not is_hidden) or is_staff());
create policy delete_post on posts for delete using (author_id = auth.uid() or is_staff());

alter table comments enable row level security;
create policy read_comments on comments for select using (is_approved());
create policy create_comment on comments for insert with check (author_id = auth.uid() and is_approved());
create policy edit_comment on comments for update using (author_id = auth.uid() or is_staff());
create policy delete_comment on comments for delete using (author_id = auth.uid() or is_staff());

alter table reactions enable row level security;
create policy read_r on reactions for select using (is_approved());
create policy own_r on reactions for all using (user_id = auth.uid()) with check (user_id = auth.uid() and is_approved());

alter table poll_votes enable row level security;
create policy read_v on poll_votes for select using (is_approved());
create policy own_v on poll_votes for all using (user_id = auth.uid()) with check (user_id = auth.uid() and is_approved());

alter table reports enable row level security;
create policy file_report on reports for insert with check (reporter_id = auth.uid() and is_approved());
create policy staff_reports on reports for select using (is_staff());
create policy staff_resolve on reports for update using (is_staff());

alter table quiz_questions enable row level security;
create policy read_q on quiz_questions for select using (is_approved());
create policy staff_q on quiz_questions for all using (is_staff()) with check (is_staff());

alter table quiz_keys enable row level security;
create policy staff_k on quiz_keys for all using (is_staff()) with check (is_staff());
create policy review_k on quiz_keys for select using (exists (select 1 from quiz_attempts a where a.user_id = auth.uid() and a.answers ? question_id::text));

alter table quiz_attempts enable row level security;  -- inserts only through submit_quiz()
create policy read_a on quiz_attempts for select using (user_id = auth.uid() or (is_public and is_approved()));
create policy share_a on quiz_attempts for update using (user_id = auth.uid());
create policy delete_a on quiz_attempts for delete using (user_id = auth.uid());

-- ───────── Storage (path convention: <user_id>/<file>) ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('resources','resources',false,52428800, array['application/pdf','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/png','image/jpeg']),
 ('private-docs','private-docs',false,26214400, array['application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
 ('avatars','avatars',true,2097152, array['image/png','image/jpeg','image/webp']);

create policy res_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'resources' and (storage.foldername(name))[1] = auth.uid()::text and public.is_approved());
create policy res_read on storage.objects for select to authenticated
  using (bucket_id = 'resources' and (public.is_staff() or (storage.foldername(name))[1] = auth.uid()::text
         or (public.is_approved() and exists (select 1 from public.resources r where r.file_path = name and r.status = 'approved'))));
create policy res_staff_delete on storage.objects for delete to authenticated using (bucket_id = 'resources' and public.is_staff());
create policy priv_owner on storage.objects for all to authenticated
  using (bucket_id = 'private-docs' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'private-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatar_owner on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────── Indexes, realtime, seed ─────────
create index on resources (subject_id, status);
create index on posts (created_at desc);
create index on comments (post_id);
create index on notifications (user_id, read_at);
create index on study_tasks (user_id, due_at);
create index on reminders (user_id, remind_at);
create index on ai_messages (conversation_id, created_at);
create index on quiz_questions (subject_id, difficulty);
create index on quiz_attempts (user_id, created_at desc);

alter publication supabase_realtime add table posts, comments, notifications, announcements;

insert into subjects (name, slug) values
 ('Anatomy','anatomy'), ('Physiology','physiology'), ('Biochemistry','biochemistry'),
 ('Pharmacology','pharmacology'), ('Pathology','pathology'), ('Microbiology','microbiology'), ('Community Medicine','community-medicine');
