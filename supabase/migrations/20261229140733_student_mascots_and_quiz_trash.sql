-- Keep the balanced first draw independent of the child's later choice.
-- The tables retain RLS and API-only access.
alter table public.lms_students
  add column initial_mascot smallint check (initial_mascot between 0 and 4),
  add column mascot smallint check (mascot between 0 and 4);

create function public.lms_draw_mascot()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
declare
  choices integer[];
  draw bigint;
begin
  -- Serialize simultaneous registrations in one classroom only.
  perform pg_advisory_xact_lock(hashtextextended(new.teacher_id::text, 0));
  with counts as (
    select animal, count(s.id) as total
    from generate_series(0,4) as choices(animal)
    left join public.lms_students s
      on s.teacher_id = new.teacher_id and s.removed_at is null
      and s.initial_mascot = animal
    group by animal
  )
  select array_agg(animal order by animal) into choices
  from counts where total = (select min(total) from counts);

  -- Same draw as the original cards, from the first 32 bits of the random UUID.
  draw := ('x' || left(new.id::text, 8))::bit(32)::bigint;
  new.initial_mascot := choices[1 + (draw * cardinality(choices) / 4294967296)::integer];
  return new;
end;
$$;
revoke all on function public.lms_draw_mascot() from public, anon, authenticated, service_role;

create trigger lms_student_first_mascot
before insert or update of initial_mascot on public.lms_students
for each row when (new.initial_mascot is null and new.removed_at is null)
execute function public.lms_draw_mascot();

-- Match the old enrolment order when assigning the existing cards.
do $$
declare
  pupil uuid;
begin
  for pupil in
    select id from public.lms_students where removed_at is null
    order by teacher_id, created_at, id
  loop
    update public.lms_students set initial_mascot = null where id = pupil;
  end loop;
end;
$$;

alter table public.lms_students add constraint lms_current_student_has_mascot
  check (removed_at is not null or initial_mascot is not null);

-- New installations also need deletion through the authenticated server route.
grant delete on public.lms_quizzes to service_role;
