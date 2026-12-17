-- Extensão necessária pra regra de "sem horário duplicado"
create extension if not exists btree_gist;

-- 1. NEGÓCIOS
create table negocios (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  slug text not null unique,          -- usado na URL pública, não pode repetir
  tipo text not null default 'barbearia',
  criado_em timestamptz not null default now()
);

-- 2. PROFISSIONAIS
create table profissionais (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id) on delete cascade,
  nome text not null,
  ativo boolean not null default true
);

-- 3. SERVIÇOS
create table servicos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id) on delete cascade,
  nome text not null,
  duracao_minutos integer not null check (duracao_minutos > 0),
  preco_centavos integer not null check (preco_centavos >= 0),
  ativo boolean not null default true
);

-- 4. HORÁRIOS DE TRABALHO
create table horarios_trabalho (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid not null references profissionais(id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  inicio time not null,
  fim time not null,
  check (fim > inicio)
);

-- 5. AGENDAMENTOS
create table agendamentos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id) on delete cascade,
  profissional_id uuid not null references profissionais(id),
  servico_id uuid not null references servicos(id),
  cliente_nome text not null,
  cliente_telefone text not null,
  inicio timestamptz not null,
  fim timestamptz not null,
  status text not null default 'confirmado'
    check (status in ('confirmado', 'cancelado')),
  criado_em timestamptz not null default now(),
  check (fim > inicio),
  -- A REGRA DE OURO: o mesmo profissional não pode ter
  -- dois agendamentos confirmados com horários sobrepostos
  exclude using gist (
    profissional_id with =,
    tstzrange(inicio, fim) with &&
  ) where (status = 'confirmado')
);
alter table negocios
  add constraint negocios_dono_unico unique (dono_id);