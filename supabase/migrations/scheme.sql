-- ============================================================
-- BidBuilder AI — Full Schema
-- ============================================================

-- 1. Enable pgvector
create extension if not exists vector;

-- ============================================================
-- 2. profiles (extends auth.users)
-- ============================================================
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  company_name    text,
  subscription_tier  text default 'none'
    check (subscription_tier in ('none', 'starter', 'team')),
  subscription_status text default 'inactive',
  stripe_customer_id  text,
  created_at      timestamptz default now()
);

-- 3. knowledge_base_docs
-- ============================================================
create table public.knowledge_base_docs (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  filename              text not null,
  cloudinary_public_id  text not null,
  cloudinary_url        text not null,
  doc_type              text,  -- 'proposal' | 'case_study' | 'pricing' | 'team_bio' | 'other'
  status                text default 'processing'
    check (status in ('processing', 'completed', 'failed')),
  extracted_text_length int,
  created_at            timestamptz default now()
);

-- 4. document_chunks
-- ============================================================
create table public.document_chunks (
  id          uuid primary key default gen_random_uuid(),
  doc_id      uuid not null references knowledge_base_docs(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  content     text not null,
  embedding   vector(1024),  -- jina-embeddings-v3 outputs 1024 dims
  created_at  timestamptz default now()
);

-- 5. proposals
-- ============================================================
create table public.proposals (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  client_name       text,
  rfp_filename      text,
  rfp_cloudinary_url text,
  status            text default 'draft'
    check (status in ('extracting', 'drafting', 'draft', 'exported')),
  final_content     jsonb,  -- array of {question, section, answer}
  created_at        timestamptz default now()
);

-- 6. red_flags
-- ============================================================
create table public.red_flags (
  id          uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  clause      text not null,
  risk_level  text check (risk_level in ('low', 'medium', 'high')),
  reason      text not null
);

-- ============================================================
-- 7. Function: match_document_chunks
-- ============================================================
create or replace function public.match_document_chunks(
  query_embedding vector(1024),
  match_user_id  uuid,
  match_count    int default 10
)
returns table (
  id         uuid,
  content    text,
  doc_id     uuid,
  similarity float
)
language sql
stable
as $$
  select
    dc.id,
    dc.content,
    dc.doc_id,
    1 - (dc.embedding <=> query_embedding) as similarity
  from public.document_chunks dc
  where dc.user_id = match_user_id
    and dc.embedding is not null
  order by dc.embedding <=> query_embedding
  limit match_count;
$$;

-- ============================================================
-- 8. Row Level Security
-- ============================================================

-- profiles
alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- knowledge_base_docs
alter table public.knowledge_base_docs enable row level security;

create policy "Users can view own docs"
  on public.knowledge_base_docs for select
  using (auth.uid() = user_id);

create policy "Users can insert own docs"
  on public.knowledge_base_docs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own docs"
  on public.knowledge_base_docs for update
  using (auth.uid() = user_id);

create policy "Users can delete own docs"
  on public.knowledge_base_docs for delete
  using (auth.uid() = user_id);

-- document_chunks
alter table public.document_chunks enable row level security;

create policy "Users can view own chunks"
  on public.document_chunks for select
  using (auth.uid() = user_id);

create policy "Users can insert own chunks"
  on public.document_chunks for insert
  with check (auth.uid() = user_id);

create policy "Users can update own chunks"
  on public.document_chunks for update
  using (auth.uid() = user_id);

create policy "Users can delete own chunks"
  on public.document_chunks for delete
  using (auth.uid() = user_id);

-- proposals
alter table public.proposals enable row level security;

create policy "Users can view own proposals"
  on public.proposals for select
  using (auth.uid() = user_id);

create policy "Users can insert own proposals"
  on public.proposals for insert
  with check (auth.uid() = user_id);

create policy "Users can update own proposals"
  on public.proposals for update
  using (auth.uid() = user_id);

create policy "Users can delete own proposals"
  on public.proposals for delete
  using (auth.uid() = user_id);

-- red_flags (ownership checked through proposal -> user)
alter table public.red_flags enable row level security;

create policy "Users can view own red flags"
  on public.red_flags for select
  using (
    exists (
      select 1 from public.proposals p
      where p.id = red_flags.proposal_id
        and p.user_id = auth.uid()
    )
  );

create policy "Users can insert own red flags"
  on public.red_flags for insert
  with check (
    exists (
      select 1 from public.proposals p
      where p.id = red_flags.proposal_id
        and p.user_id = auth.uid()
    )
  );

create policy "Users can update own red flags"
  on public.red_flags for update
  using (
    exists (
      select 1 from public.proposals p
      where p.id = red_flags.proposal_id
        and p.user_id = auth.uid()
    )
  );

create policy "Users can delete own red flags"
  on public.red_flags for delete
  using (
    exists (
      select 1 from public.proposals p
      where p.id = red_flags.proposal_id
        and p.user_id = auth.uid()
    )
  );

-- ============================================================
-- 9. Trigger: auto-create profile on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================
-- Indexes for common query patterns
-- ============================================================
create index idx_knowledge_base_docs_user_id
  on public.knowledge_base_docs (user_id);

create index idx_document_chunks_user_id
  on public.document_chunks (user_id);

create index idx_document_chunks_doc_id
  on public.document_chunks (doc_id);

create index idx_proposals_user_id
  on public.proposals (user_id);

create index idx_red_flags_proposal_id
  on public.red_flags (proposal_id);

-- ============================================================
-- 10. verification_tokens (email verification flow)
-- ============================================================
create table public.verification_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  token      text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

alter table public.verification_tokens enable row level security;

-- Service-role client bypasses RLS,
-- but allow the server client to manage tokens for verification.
create policy "Anyone can manage verification tokens"
  on public.verification_tokens for all
  using (true)
  with check (true);

create index idx_verification_tokens_token
  on public.verification_tokens (token);

create index idx_verification_tokens_user_id
  on public.verification_tokens (user_id);
