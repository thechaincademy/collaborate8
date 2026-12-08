-- Additive only. Old rows and the old form payload are unaffected.
alter table public.families_change_pledges
  add column if not exists pack_choice text,
  add column if not exists staff_session_requested boolean not null default false;

alter table public.families_change_pledges
  drop constraint if exists families_change_pledges_pack_choice_check;
alter table public.families_change_pledges
  add constraint families_change_pledges_pack_choice_check
  check (pack_choice is null or pack_choice in ('parent','staff','both'));
