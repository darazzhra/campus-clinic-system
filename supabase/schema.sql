-- Campus Clinic initial schema for Supabase PostgreSQL
-- Run this in Supabase Dashboard > SQL Editor.

create extension if not exists pgcrypto;

create type public.app_role as enum ('student', 'clinic_staff');
create type public.appointment_status as enum ('pending', 'confirmed', 'rescheduled', 'rejected', 'completed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  campus_email text not null unique,
  student_id text unique,
  role public.app_role not null default 'student',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint profile_role_student_id check (
    (role = 'student' and student_id is not null) or
    (role = 'clinic_staff' and student_id is null)
  )
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  duration_minutes integer not null default 30 check (duration_minutes > 0),
  daily_capacity integer not null default 20 check (daily_capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id),
  service_id uuid not null references public.services(id),
  preferred_date date not null,
  preferred_time time not null,
  confirmed_date date,
  confirmed_time time,
  status public.appointment_status not null default 'pending',
  queue_number integer,
  student_note text,
  admin_note text,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint queue_number_positive check (queue_number is null or queue_number > 0)
);

create unique index appointments_queue_unique
  on public.appointments (confirmed_date, queue_number)
  where queue_number is not null and status in ('confirmed', 'completed');

create table public.appointment_history (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  changed_by uuid references public.profiles(id),
  old_status public.appointment_status,
  new_status public.appointment_status not null,
  note text,
  created_at timestamptz not null default now()
);

create table public.clinic_staff (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  position text not null default 'Clinic Staff',
  created_at timestamptz not null default now()
);

create or replace function public.is_clinic_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'clinic_staff' and is_active = true
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger appointments_set_updated_at
before update on public.appointments
for each row execute function public.set_updated_at();

create or replace function public.log_appointment_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status then
    insert into public.appointment_history (appointment_id, changed_by, old_status, new_status, note)
    values (new.id, auth.uid(), old.status, new.status, new.admin_note);
  end if;
  return new;
end;
$$;

create trigger appointments_log_status
 after update on public.appointments
 for each row execute function public.log_appointment_status_change();

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_history enable row level security;
alter table public.clinic_staff enable row level security;

-- Profiles: users can read their own profile; authorized staff can read all profiles.
create policy "profiles_read_self_or_staff" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_clinic_staff());

-- Profiles are provisioned by an administrator through the Supabase dashboard/server.
-- No client-side insert/update/delete policies are intentionally provided.

create policy "services_read_authenticated" on public.services
for select to authenticated
using (is_active = true or public.is_clinic_staff());

create policy "services_staff_manage" on public.services
for all to authenticated
using (public.is_clinic_staff())
with check (public.is_clinic_staff());

create policy "appointments_student_read_own_or_staff" on public.appointments
for select to authenticated
using (student_id = auth.uid() or public.is_clinic_staff());

create policy "appointments_student_create_own" on public.appointments
for insert to authenticated
with check (
  student_id = auth.uid()
  and status = 'pending'
  and queue_number is null
  and reviewed_by is null
);

create policy "appointments_staff_update" on public.appointments
for update to authenticated
using (public.is_clinic_staff())
with check (public.is_clinic_staff());

create policy "appointment_history_read_own_or_staff" on public.appointment_history
for select to authenticated
using (
  public.is_clinic_staff() or exists (
    select 1 from public.appointments a
    where a.id = appointment_id and a.student_id = auth.uid()
  )
);

create policy "clinic_staff_read_staff" on public.clinic_staff
for select to authenticated
using (profile_id = auth.uid() or public.is_clinic_staff());

-- Initial service catalog. Adjust names/capacity to match the real clinic.
insert into public.services (name, description, duration_minutes, daily_capacity)
values
  ('General Consultation', 'General health consultation', 30, 20),
  ('Dental Care', 'Dental examination and treatment', 45, 10),
  ('Health Check-up', 'Basic health examination', 30, 15)
on conflict (name) do nothing;
