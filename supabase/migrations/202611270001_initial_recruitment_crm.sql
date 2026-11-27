-- HumanLink Talent Solutions: initial recruitment CRM schema.
-- Run only in a NEW, dedicated Supabase project after reviewing this migration.
create extension if not exists pgcrypto;

do $$ begin
  create type public.staff_role as enum ('owner','admin','recruiter','finance','viewer');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.job_status as enum ('draft','open','on_hold','closed','cancelled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.candidate_status as enum ('new','screening','qualified','not_qualified','withdrawn','placed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.submission_status as enum ('permission_pending','approved_to_share','submitted','interview','offered','joined','rejected','withdrawn');
exception when duplicate_object then null; end $$;

create table if not exists public.staff_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.staff_role not null default 'viewer',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.employers (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  industry text,
  website text,
  country text not null default 'India',
  city text,
  billing_email text,
  phone text,
  status text not null default 'prospect' check (status in ('prospect','active','paused','inactive')),
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.employer_contacts (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  job_title text,
  created_at timestamptz not null default now()
);

create table if not exists public.vacancies (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers(id) on delete restrict,
  title text not null,
  department text,
  industry text,
  description text,
  skills text[] not null default '{}',
  experience_min numeric(4,1),
  experience_max numeric(4,1),
  salary_min numeric(14,2),
  salary_max numeric(14,2),
  currency text not null default 'INR',
  location text,
  employment_type text,
  openings integer not null default 1 check (openings > 0),
  status public.job_status not null default 'draft',
  target_date date,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text,
  phone text,
  current_city text,
  preferred_locations text[] not null default '{}',
  qualification text,
  current_role text,
  experience_years numeric(4,1),
  skills text[] not null default '{}',
  expected_salary numeric(14,2),
  salary_currency text not null default 'INR',
  notice_period text,
  resume_object_path text,
  status public.candidate_status not null default 'new',
  source text not null default 'website_application',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

create table if not exists public.candidate_consents (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  purpose text not null,
  recipient_employer_id uuid references public.employers(id) on delete restrict,
  notice_version text not null,
  granted boolean not null,
  granted_at timestamptz,
  withdrawn_at timestamptz,
  evidence text,
  created_at timestamptz not null default now(),
  check ((granted = false) or granted_at is not null)
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete restrict,
  vacancy_id uuid not null references public.vacancies(id) on delete restrict,
  consent_id uuid not null references public.candidate_consents(id) on delete restrict,
  status public.submission_status not null default 'permission_pending',
  submitted_at timestamptz,
  client_feedback text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique(candidate_id, vacancy_id)
);

create table if not exists public.interviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  scheduled_at timestamptz,
  mode text,
  meeting_details text,
  interviewer text,
  outcome text,
  feedback text,
  created_at timestamptz not null default now()
);

create table if not exists public.placements (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.submissions(id) on delete restrict,
  offered_salary numeric(14,2),
  currency text not null default 'INR',
  offer_date date,
  joining_date date,
  guarantee_until date,
  status text not null default 'offer_pending' check (status in ('offer_pending','accepted','joined','replaced','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers(id) on delete restrict,
  placement_id uuid references public.placements(id) on delete set null,
  invoice_number text not null unique,
  issue_date date not null default current_date,
  due_date date,
  currency text not null default 'INR',
  subtotal numeric(14,2) not null default 0,
  tax_amount numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  status text not null default 'draft' check (status in ('draft','sent','part_paid','paid','overdue','cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  channel text not null default 'in_app' check (channel in ('in_app','email')),
  status text not null default 'queued' check (status in ('queued','sent','failed','read')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.staff_profiles p where p.user_id = auth.uid() and p.active = true); $$;

create or replace function public.has_staff_role(allowed public.staff_role[])
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.staff_profiles p where p.user_id = auth.uid() and p.active = true and p.role = any(allowed)); $$;

alter table public.staff_profiles enable row level security;
alter table public.employers enable row level security;
alter table public.employer_contacts enable row level security;
alter table public.vacancies enable row level security;
alter table public.candidates enable row level security;
alter table public.candidate_consents enable row level security;
alter table public.submissions enable row level security;
alter table public.interviews enable row level security;
alter table public.placements enable row level security;
alter table public.invoices enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;

create policy "staff can read own profile" on public.staff_profiles for select to authenticated using (user_id = auth.uid() or public.has_staff_role(array['owner','admin']::public.staff_role[]));
create policy "owner and admin manage staff" on public.staff_profiles for all to authenticated using (public.has_staff_role(array['owner','admin']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin']::public.staff_role[]));

create policy "staff read employers" on public.employers for select to authenticated using (public.is_staff());
create policy "staff manage employers" on public.employers for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "staff read employer contacts" on public.employer_contacts for select to authenticated using (public.is_staff());
create policy "staff manage employer contacts" on public.employer_contacts for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "staff read vacancies" on public.vacancies for select to authenticated using (public.is_staff());
create policy "staff manage vacancies" on public.vacancies for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "staff read candidates" on public.candidates for select to authenticated using (public.is_staff());
create policy "staff manage candidates" on public.candidates for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "staff read consents" on public.candidate_consents for select to authenticated using (public.is_staff());
create policy "staff manage consents" on public.candidate_consents for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "staff read submissions" on public.submissions for select to authenticated using (public.is_staff());
create policy "staff manage submissions" on public.submissions for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "staff read interviews" on public.interviews for select to authenticated using (public.is_staff());
create policy "staff manage interviews" on public.interviews for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "finance roles read placements" on public.placements for select to authenticated using (public.has_staff_role(array['owner','admin','recruiter','finance','viewer']::public.staff_role[]));
create policy "authorised roles manage placements" on public.placements for all to authenticated using (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "finance roles read invoices" on public.invoices for select to authenticated using (public.has_staff_role(array['owner','admin','finance','viewer']::public.staff_role[]));
create policy "finance roles manage invoices" on public.invoices for all to authenticated using (public.has_staff_role(array['owner','admin','finance']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin','finance']::public.staff_role[]));
create policy "admins read audit logs" on public.audit_logs for select to authenticated using (public.has_staff_role(array['owner','admin']::public.staff_role[]));
create policy "staff create audit logs" on public.audit_logs for insert to authenticated with check (actor_id = auth.uid() and public.is_staff());
create policy "users read own notifications" on public.notifications for select to authenticated using (user_id = auth.uid() or public.has_staff_role(array['owner','admin']::public.staff_role[]));
create policy "admins manage notifications" on public.notifications for all to authenticated using (public.has_staff_role(array['owner','admin']::public.staff_role[])) with check (public.has_staff_role(array['owner','admin']::public.staff_role[]));

-- Private bucket. Do not make CV files public or expose service-role credentials in browser code.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('candidate-resumes','candidate-resumes',false,10485760,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy "staff can view candidate resumes" on storage.objects for select to authenticated
using (bucket_id = 'candidate-resumes' and public.is_staff());
create policy "recruitment staff can upload candidate resumes" on storage.objects for insert to authenticated
with check (bucket_id = 'candidate-resumes' and public.has_staff_role(array['owner','admin','recruiter']::public.staff_role[]));
create policy "admins can delete candidate resumes" on storage.objects for delete to authenticated
using (bucket_id = 'candidate-resumes' and public.has_staff_role(array['owner','admin']::public.staff_role[]));

-- No public candidate-table policies are created. Public candidate applications must go
-- through a server-side endpoint that validates the notice/consent and records the source.
