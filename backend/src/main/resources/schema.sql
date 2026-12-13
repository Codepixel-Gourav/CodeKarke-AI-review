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
