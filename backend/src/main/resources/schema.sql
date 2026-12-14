create table if not exists learners (
  id uuid primary key,
  username varchar(32) unique not null,
  password_hash varchar(255) not null,
  display_name varchar(60) not null,
  goal varchar(160) not null default ''
);
create table if not exists learning_progress (
  learner uuid not null references learners(id) on delete cascade,
  slot varchar(100) not null,
  payload text not null,
  revision uuid not null,
  primary key (learner, slot)
);
alter table learners add column if not exists recovery_hash varchar(255);
alter table learners add column if not exists session_version integer not null default 0;
alter table learners add column if not exists ranked boolean not null default false;
alter table learners add column if not exists tutor_allowed boolean not null default false;
alter table learners add column if not exists tutor_day date;
alter table learners add column if not exists tutor_count integer not null default 0;
create table if not exists study_notes (
  id uuid primary key,
  title varchar(100) not null,
  body text not null,
  updated_at timestamp not null default current_timestamp
);
create table if not exists course_editions (
  slug varchar(60) primary key,
  draft text not null,
  published text,
  revision uuid not null
);
create table if not exists attempts (
 learner uuid references learners(id), challenge date, correct boolean not null,
 primary key(learner,challenge)
);
create index if not exists attempts_day on attempts(challenge,correct);
create table if not exists discussion (
 id uuid primary key, learner uuid not null references learners(id),
 body varchar(800) not null, posted timestamp default current_timestamp not null
);
create index if not exists recent_posts on discussion(posted);
create table if not exists awards (
 id uuid primary key, learner uuid not null references learners(id),
 course varchar(60) not null, recipient varchar(60) not null,
 issued date default current_date not null, unique(learner,course)
);
alter table learners add column if not exists google_subject varchar(255);
create unique index if not exists google_identity on learners(google_subject);
alter table learners add column if not exists verified_email varchar(254);
create table if not exists solved_tasks (
 learner uuid references learners(id), task varchar(32), solved_on date not null,
 primary key(learner,task)
);
alter table learners add column if not exists instructor boolean not null default false;
alter table learners add column if not exists premium_until date;
create table if not exists listings (
 id uuid primary key, author uuid not null references learners(id),
 category varchar(24) not null, title varchar(120) not null,
 summary varchar(1500) not null, link varchar(1024) not null,
 event_time bigint, premium boolean not null,
 created timestamp not null default current_timestamp
);
create table if not exists saved_listings (
 learner uuid references learners(id) on delete cascade,
 listing uuid references listings(id) on delete cascade,
 primary key(learner,listing)
);
create table if not exists practice_results (
 learner uuid not null references learners(id) on delete cascade,
 task varchar(32) not null, lang varchar(16) not null,
 submissions integer not null, accepted integer not null,
 best integer not null, last_score integer not null,
 practiced_on date not null,
 primary key(learner,task,lang)
);
create table if not exists classroom_questions (
 id uuid primary key,
 listing uuid not null references listings(id) on delete cascade,
 student uuid not null references learners(id) on delete cascade,
 question varchar(600) not null,
 answer varchar(1800),
 created timestamp not null default current_timestamp
);
create index if not exists classroom_recent on classroom_questions(listing,created);
create table if not exists sandbox_payments (
 learner uuid primary key references learners(id) on delete cascade,
 reference_id varchar(40) not null unique,
 link_id varchar(80) not null unique,
 checkout_url varchar(512) not null,
 amount_paise integer not null,
 state varchar(16) not null,
 verified_on date
);

create table if not exists course_audit (
  event_id bigint generated always as identity primary key,
  actor uuid not null,
  slug varchar(60) not null,
  operation varchar(16) not null,
  previous_revision uuid,
  new_revision uuid,
  occurred_at timestamp with time zone not null default current_timestamp
);

create table if not exists course_versions (
  version_id bigint generated always as identity primary key,
  slug varchar(60) not null references course_editions(slug) on delete cascade,
  document text not null,
  archived_at timestamp with time zone not null default current_timestamp
);
create index if not exists course_versions_by_slug on course_versions(slug,version_id);

create table if not exists judge_history (
 attempt_id bigint generated always as identity primary key,
 learner uuid not null references learners(id) on delete cascade,
 task varchar(32) not null, lang varchar(16) not null,
 passed integer not null, total integer not null, elapsed_ms bigint,
 verified boolean not null, source_text text,
 submitted_at timestamp with time zone not null default current_timestamp
);
create index if not exists judge_history_lookup on judge_history(learner,task,lang,attempt_id);
alter table learners add column if not exists analyst boolean not null default false;
