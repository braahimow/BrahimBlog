create extension if not exists pgcrypto;

do $$ begin
  create type app_role as enum ('owner', 'editor', 'viewer');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type course_level as enum ('Beginner', 'Intermediate', 'Advanced');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type enrollment_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type payment_provider as enum ('free', 'manual', 'stripe');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type invitation_status as enum ('pending', 'accepted', 'revoked', 'expired');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type catalog_image_fit as enum ('cover', 'contain');
exception when duplicate_object then null;
end $$;

create table if not exists app_users (
  mongo_id text primary key,
  auth_user_id uuid unique,
  username text not null unique,
  full_name text not null,
  email text not null unique,
  profile_image text not null default '',
  role app_role not null default 'viewer',
  permission_overrides jsonb not null default '[]'::jsonb,
  firebase_uid text unique,
  firebase_custom_claims jsonb not null default '[]'::jsonb,
  password_hash text not null default '',
  is_active boolean not null default true,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists role_policies (
  role app_role primary key,
  permissions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists team_invitations (
  mongo_id text primary key,
  email text not null,
  token_hash text not null unique,
  role app_role not null,
  permission_overrides jsonb not null default '[]'::jsonb,
  status invitation_status not null default 'pending',
  created_by_mongo_id text not null references app_users(mongo_id),
  accepted_by_mongo_id text references app_users(mongo_id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists team_invitations_one_pending_email
  on team_invitations(email)
  where status = 'pending';
create index if not exists team_invitations_status_expires_idx
  on team_invitations(status, expires_at);

create table if not exists permission_audits (
  mongo_id text primary key,
  actor_mongo_id text not null references app_users(mongo_id),
  target_user_mongo_id text references app_users(mongo_id),
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists permission_audits_created_idx
  on permission_audits(created_at desc);
create index if not exists permission_audits_target_created_idx
  on permission_audits(target_user_mongo_id, created_at desc);

create table if not exists posts (
  mongo_id text primary key,
  author_mongo_id text not null references app_users(mongo_id) on delete cascade,
  title text not null,
  category text not null default 'Un=categorized',
  content text,
  image text,
  link text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_published_created_idx
  on posts(is_published, created_at desc);
create index if not exists posts_author_created_idx
  on posts(author_mongo_id, created_at desc);

create table if not exists courses (
  mongo_id text primary key,
  title text not null,
  slug text not null unique,
  description text not null,
  category text not null,
  category_slug text not null default '',
  level course_level not null,
  duration text not null,
  price_usd double precision not null default 0,
  thumbnail_url text not null default '',
  payment_instructions text not null default '',
  pricing_confirmed boolean not null default false,
  featured boolean not null default false,
  is_published boolean not null default false,
  enrollment_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists courses_published_created_idx
  on courses(is_published, created_at desc);
create index if not exists courses_category_idx
  on courses(category_slug);

create table if not exists course_lessons (
  mongo_id text primary key,
  course_mongo_id text not null references courses(mongo_id) on delete cascade,
  title text not null,
  content text not null,
  video_url text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists course_lessons_course_order_idx
  on course_lessons(course_mongo_id, sort_order);

create table if not exists course_quizzes (
  mongo_id text primary key,
  course_mongo_id text not null references courses(mongo_id) on delete cascade,
  title text not null
);

create table if not exists quiz_questions (
  mongo_id text primary key,
  quiz_mongo_id text not null references course_quizzes(mongo_id) on delete cascade,
  prompt text not null,
  options jsonb not null,
  correct_option_index integer not null,
  sort_order integer not null default 0
);

create table if not exists enrollments (
  mongo_id text primary key,
  user_mongo_id text not null references app_users(mongo_id) on delete cascade,
  course_mongo_id text not null references courses(mongo_id) on delete cascade,
  status enrollment_status not null default 'pending',
  payment_provider payment_provider not null default 'manual',
  payment_reference text not null default '',
  payment_note text not null default '',
  stripe_checkout_session_id text not null default '',
  stripe_payment_intent_id text not null default '',
  amount_paid_usd double precision,
  currency text not null default 'USD',
  completed_lesson_mongo_ids jsonb not null default '[]'::jsonb,
  quiz_attempts jsonb not null default '[]'::jsonb,
  quiz_results jsonb not null default '[]'::jsonb,
  certificate_id text unique,
  certificate_issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_mongo_id, course_mongo_id)
);

create index if not exists enrollments_status_created_idx
  on enrollments(status, created_at desc);
create index if not exists enrollments_course_status_idx
  on enrollments(course_mongo_id, status);

create table if not exists services (
  mongo_id text primary key,
  title text not null,
  slug text not null unique,
  category text not null,
  description text not null,
  introduction text not null,
  deliverables jsonb not null default '[]'::jsonb,
  outcome text not null,
  image text not null default '',
  image_alt text not null default '',
  image_fit catalog_image_fit not null default 'cover',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_published_order_idx
  on services(is_published, sort_order, created_at);

create table if not exists service_catalog_settings (
  mongo_id text primary key,
  is_managed boolean not null default false
);

create table if not exists mongo_source_documents (
  collection_name text not null,
  mongo_id text not null,
  source_document jsonb not null,
  migrated_at timestamptz not null default now(),
  primary key (collection_name, mongo_id)
);

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_app_users_updated_at on app_users;
create trigger set_app_users_updated_at before update on app_users
  for each row execute function set_updated_at();

drop trigger if exists set_posts_updated_at on posts;
create trigger set_posts_updated_at before update on posts
  for each row execute function set_updated_at();

