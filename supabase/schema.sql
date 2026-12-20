-- Roomsetu MVP. Run once in a new Supabase Postgres project.
-- Application user IDs correspond to Supabase Auth user IDs.
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  consent_at timestamptz,
  verified_at timestamptz,
  verification_type text check (verification_type in ('college_email', 'id')),
  created_at timestamptz not null default now()
);

-- One current role per person. Roommate finders can publish a vacancy.
create table public.profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  role text not null check (role in ('host', 'seeker', 'find_flat_together', 'roommate_finder')),
  name text not null,
  age integer not null check (age >= 18),
  gender text not null check (gender in ('woman', 'man', 'non_binary', 'other')),
  gender_preference text not null default 'any' check (gender_preference in ('any', 'women', 'men', 'non_binary')),
  occupation text,
  photo_url text,
  bio text,
  city text not null default 'Kanpur',
  visible boolean not null default true,
  quiz_step integer not null default 0 check (quiz_step between 0 and 10),
  updated_at timestamptz not null default now()
);

-- Store skipped questions with a null answer. A missing row means unanswered.
create table public.quiz_answers (
  user_id uuid not null references public.users(id) on delete cascade,
  question text not null check (question in ('sleep', 'food', 'nonveg_kitchen', 'cleanliness', 'guests', 'smoking', 'drinking', 'work_hours', 'social_mood', 'noise', 'budget')),
  answer jsonb,
  dealbreaker boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, question),
  check (answer is not null or not dealbreaker)
);

-- Seekers and people searching together can save multiple preferred areas.
create table public.preferences (
  user_id uuid primary key references public.users(id) on delete cascade,
  budget_min_inr integer not null check (budget_min_inr >= 0),
  budget_max_inr integer not null,
  areas text[] not null default '{}',
  move_in_date date not null,
  check (budget_max_inr >= budget_min_inr)
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  city text not null default 'Kanpur',
  area text not null,
  rent_inr integer not null check (rent_inr > 0),
  deposit_inr integer not null default 0 check (deposit_inr >= 0),
  furnishing text not null check (furnishing in ('unfurnished', 'semi_furnished', 'furnished')),
  available_from date not null,
  description text,
  photo_urls text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'flagged', 'closed')),
  created_at timestamptz not null default now()
);

-- A swipe targets a person and optionally the listing they saw.
create table public.swipes (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.users(id) on delete cascade,
  to_user uuid not null references public.users(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete cascade,
  decision text not null check (decision in ('like', 'pass')),
  created_at timestamptz not null default now(),
  unique (from_user, to_user),
  check (from_user <> to_user)
);

-- Store each pair in UUID order so a pair can have only one match.
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.users(id) on delete cascade,
  user_b uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  safety_tips_seen_a boolean not null default false,
  safety_tips_seen_b boolean not null default false,
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.users(id) on delete cascade,
  reported_user_id uuid references public.users(id) on delete set null,
  listing_id uuid references public.listings(id) on delete set null,
  message_id uuid references public.messages(id) on delete set null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid not null references public.users(id) on delete cascade,
  blocked_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- Index common feed, inbox and moderation lookups.
create index profiles_discovery_idx on public.profiles (city, role) where visible;
create index listings_discovery_idx on public.listings (city, area, rent_inr, available_from) where status = 'active';
create index listings_owner_idx on public.listings (owner_id);
create index swipes_recipient_idx on public.swipes (to_user, decision);
create index matches_user_b_idx on public.matches (user_b, created_at desc);
create index messages_thread_idx on public.messages (match_id, created_at, id);
create index reports_status_idx on public.reports (status, created_at);
create index blocks_blocked_idx on public.blocks (blocked_id);
