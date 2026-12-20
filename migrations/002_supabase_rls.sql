alter table app_users enable row level security;
alter table role_policies enable row level security;
alter table team_invitations enable row level security;
alter table permission_audits enable row level security;
alter table posts enable row level security;
alter table courses enable row level security;
alter table course_lessons enable row level security;
alter table course_quizzes enable row level security;
alter table quiz_questions enable row level security;
alter table enrollments enable row level security;
alter table services enable row level security;
alter table service_catalog_settings enable row level security;
alter table mongo_source_documents enable row level security;

create or replace function auth_app_user_id()
returns text language sql stable security definer
set search_path = public, pg_temp as $$
  select coalesce(
    (select mongo_id from app_users where auth_user_id = auth.uid()),
    ''
  );
$$;

create or replace function auth_app_role()
returns app_role language sql stable security definer
set search_path = public, pg_temp as $$
  select role from app_users where auth_user_id = auth.uid();
$$;

create or replace function has_approved_course_enrollment(course_id text)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
  select exists (
    select 1
    from enrollments
    where course_mongo_id = course_id
      and user_mongo_id = auth_app_user_id()
      and status = 'approved'
  );
$$;

do $$ begin
  if not exists (
    select 1 from pg_policy
    where polname = 'Published posts are public'
      and polrelid = 'public.posts'::regclass
  ) then
    execute 'create policy "Published posts are public" on public.posts for select using (is_published = true)';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policy
    where polname = 'Published courses are public'
      and polrelid = 'public.courses'::regclass
  ) then
    execute 'create policy "Published courses are public" on public.courses for select using (is_published = true)';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policy
    where polname = 'Published course lessons require approved enrollment'
      and polrelid = 'public.course_lessons'::regclass
  ) then
    execute 'create policy "Published course lessons require approved enrollment" on public.course_lessons for select using (has_approved_course_enrollment(course_mongo_id))';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policy
    where polname = 'Users can read their own enrollments'
      and polrelid = 'public.enrollments'::regclass
  ) then
    execute 'create policy "Users can read their own enrollments" on public.enrollments for select using (user_mongo_id = auth_app_user_id())';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policy
    where polname = 'Published services are public'
      and polrelid = 'public.services'::regclass
  ) then
    execute 'create policy "Published services are public" on public.services for select using (is_published = true)';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policy
    where polname = 'Service catalog settings are public'
      and polrelid = 'public.service_catalog_settings'::regclass
  ) then
    execute 'create policy "Service catalog settings are public" on public.service_catalog_settings for select using (true)';
  end if;
end $$;

