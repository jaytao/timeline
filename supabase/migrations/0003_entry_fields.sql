-- Additional entry fields for the richer "add event" form.
alter table entries
  add column location text,
  add column category text,
  add column tags text[] not null default '{}',
  add column is_important boolean not null default false;
