-- Online student identities are independent from the original five demo seats.
create table public.lms_students (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.lms_classes(teacher_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  attendance_no smallint not null check (attendance_no between 1 and 999),
  username text not null unique check (username ~ '^[a-z][a-z0-9]{2,31}$'),
  password_hash text,
  signing_key text,
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  constraint lms_student_login_state check (
    (removed_at is null and password_hash is not null and password_hash like '$argon2id$%'
      and signing_key is not null and signing_key ~ '^[0-9a-f]{64}$')
    or (removed_at is not null and password_hash is null and signing_key is null)
  )
);
create unique index lms_students_absen on public.lms_students(teacher_id, attendance_no) where removed_at is null;
create index lms_students_owner on public.lms_students(teacher_id, created_at);
create table public.lms_student_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  student_id uuid not null references public.lms_students(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '12 hours'
);
create index lms_student_sessions_student on public.lms_student_sessions(student_id);
create index lms_student_sessions_expiry on public.lms_student_sessions(expires_at);
alter table public.lms_students enable row level security;
alter table public.lms_student_sessions enable row level security;
revoke all on table public.lms_students, public.lms_student_sessions from public, anon, authenticated, service_role;
grant select, insert, update on public.lms_students to service_role;
grant select, insert, delete on public.lms_student_sessions to service_role;

-- Keep existing quizzes, answers and messages intact. Each student's attempt
-- limit remains enforced in the API under the quiz revision lock.
alter table public.lms_quizzes
  add constraint lms_quizzes_attempts_array check (jsonb_typeof(data->'attempts') = 'array'),
  drop constraint lms_quizzes_data_check2;
