-- One private prototype class per authenticated teacher.
-- All access goes through the role checks in the Elysia API.
create table public.lms_classes (
  teacher_id uuid primary key references auth.users(id) on delete cascade,
  join_code text not null unique default upper(left(replace(gen_random_uuid()::text, '-', ''),12)),
  created_at timestamptz not null default now()
);
create table public.lms_quizzes (
  id uuid primary key,
  teacher_id uuid not null references public.lms_classes(teacher_id) on delete cascade,
  revision integer not null default 0 check (revision >= 0),
  created_at timestamptz not null default now(),
  -- A quiz has at most 5 prototype students x 2 attempts x 25 items.
  -- The version predicate makes each action a single atomic replacement.
  data jsonb not null,
  check (jsonb_typeof(data) = 'object' and data ?& array['id','status','attempts','limit','size','packs']),
  check (data->>'id' = id::text and data->>'status' in ('draft','active','closed')),
  check ((data->>'limit')::int in (1,2) and (data->>'size')::int between 10 and 25),
  check (jsonb_array_length(data->'attempts') <= 5 * (data->>'limit')::int)
);
create index lms_quizzes_by_teacher on public.lms_quizzes(teacher_id, created_at desc);
create table public.lms_sessions (
  token_hash text primary key,
  teacher_id uuid not null references public.lms_classes(teacher_id) on delete cascade,
  student text not null check (student in ('Estesti','Dumpreez','Masp','Fizh','dinda')),
  expires_at timestamptz not null default now() + interval '12 hours'
);
create index lms_sessions_teacher_idx on public.lms_sessions(teacher_id);
create index lms_sessions_expiry_idx on public.lms_sessions(expires_at);
alter table public.lms_classes enable row level security;
alter table public.lms_quizzes enable row level security;
alter table public.lms_sessions enable row level security;
revoke all on table public.lms_classes, public.lms_quizzes, public.lms_sessions from public, anon, authenticated;
grant select, insert on public.lms_classes to service_role;
grant select, insert, update on public.lms_quizzes to service_role;
grant select, insert, delete on public.lms_sessions to service_role;

-- The existing verified teacher can share the prototype class on first login.
insert into public.lms_classes (teacher_id)
select id from auth.users
where email_confirmed_at is not null and deleted_at is null and is_anonymous = false
on conflict (teacher_id) do nothing;
