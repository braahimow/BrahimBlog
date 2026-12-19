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

create or replace function auth_app_user_id()
returns text language sql stable as $$
  select coalesce(
    (select mongo_id from app_users where auth_user_id = auth.uid()),
    ''
  );
$$;

create or replace function auth_app_role()
returns app_role language sql stable as $$
  select role from app_users where auth_user_id = auth.uid();
$$;

create policy "Published posts are public"
  on posts for select
  using (is_published = true);

create policy "Published courses are public"
  on courses for select
  using (is_published = true);

create policy "Published course lessons require approved enrollment"
  on course_lessons for select
  using (
    exists (
      select 1 from enrollments e
      where e.course_mongo_id = course_lessons.course_mongo_id
        and e.user_mongo_id = auth_app_user_id()
        and e.status = 'approved'
    )
  );

create policy "Users can read their own enrollments"
  on enrollments for select
  using (user_mongo_id = auth_app_user_id());

create policy "Users can read their own profile"
  on app_users for select
  using (mongo_id = auth_app_user_id());

create policy "Owners can manage team records"
  on app_users for all
  using (auth_app_role() = 'owner')
  with check (auth_app_role() = 'owner');

