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
