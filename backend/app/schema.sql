-- Idempotent schema for VoiceSaathi AI. Safe to run on every startup.
create extension if not exists pgcrypto;

create table if not exists app_settings (
    key text primary key,
    value text not null
);

create table if not exists shops (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    language text not null default 'hinglish',
    created_at timestamptz not null default now()
);

create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    phone text unique not null,
    pin_hash text not null,
    created_at timestamptz not null default now()
);

create table if not exists products (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    name text not null,
    unit text not null default 'pcs',
    stock_qty numeric(12,3) not null default 0,
    cost_price numeric(12,2),
    sell_price numeric(12,2),
    low_stock_at numeric(12,3) not null default 5,
    created_at timestamptz not null default now()
);
create unique index if not exists products_shop_name_uq on products (shop_id, lower(name));

create table if not exists customers (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    name text not null,
    phone text,
    created_at timestamptz not null default now()
);
create unique index if not exists customers_shop_name_uq on customers (shop_id, lower(name));

create table if not exists sales (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    product_id uuid references products(id),
    item_name text not null,
    qty numeric(12,3) not null default 1,
    unit text,
    unit_price numeric(12,2),
    total numeric(12,2) not null,
    payment_mode text not null check (payment_mode in ('cash', 'upi', 'udhaar')),
    customer_id uuid references customers(id),
    source text not null default 'manual',
    created_at timestamptz not null default now()
);
create index if not exists sales_shop_created_idx on sales (shop_id, created_at);

create table if not exists expenses (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    category text not null,
    amount numeric(12,2) not null check (amount > 0),
    note text,
    source text not null default 'manual',
    created_at timestamptz not null default now()
);
create index if not exists expenses_shop_created_idx on expenses (shop_id, created_at);

create table if not exists udhaar_entries (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    customer_id uuid not null references customers(id),
    kind text not null check (kind in ('given', 'received')),
    amount numeric(12,2) not null check (amount > 0),
    sale_id uuid references sales(id) on delete cascade,
    note text,
    source text not null default 'manual',
    created_at timestamptz not null default now()
);
create index if not exists udhaar_shop_created_idx on udhaar_entries (shop_id, created_at);

-- Learned spelling/transliteration variants ("sharma ji" -> the customer
-- actually named "Sharma"), so a name resolve.py once had to ask about gets
-- recognized immediately next time. Looked up today; nothing writes to these
-- yet - a "teach this spelling" step is a deliberately deferred follow-up.
create table if not exists product_aliases (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    product_id uuid not null references products(id) on delete cascade,
    alias text not null,
    created_at timestamptz not null default now()
);
create unique index if not exists product_aliases_shop_alias_uq on product_aliases (shop_id, lower(alias));

create table if not exists customer_aliases (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    customer_id uuid not null references customers(id) on delete cascade,
    alias text not null,
    created_at timestamptz not null default now()
);
create unique index if not exists customer_aliases_shop_alias_uq on customer_aliases (shop_id, lower(alias));

-- Uniform ledger-level trail for every mutation regardless of origin (voice
-- or manual REST call); voice_logs stays the voice-command-specific trail
-- (raw text, parsed fields, confidence) and is unaffected by this table.
create table if not exists audit_logs (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    action text not null,
    table_name text not null,
    record_id uuid,
    source text not null default 'manual',
    payload jsonb,
    created_at timestamptz not null default now()
);
create index if not exists audit_logs_shop_created_idx on audit_logs (shop_id, created_at);

create table if not exists voice_logs (
    id uuid primary key default gen_random_uuid(),
    shop_id uuid not null references shops(id) on delete cascade,
    raw_text text not null,
    normalized_text text,
    parsed_json jsonb,
    intent text,
    confidence real,
    status text check (status in ('saved', 'needs_confirmation', 'query', 'failed', 'undone')),
    created_ref jsonb,
    created_at timestamptz not null default now()
);
create index if not exists voice_logs_shop_created_idx on voice_logs (shop_id, created_at);
