-- =========================================
-- 1. HORÁRIOS OCUPADOS (só início e fim)
-- =========================================
create or replace function public.horarios_ocupados(
  p_profissional_id uuid,
  p_dia date
)
returns table (inicio timestamptz, fim timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.inicio, a.fim
  from public.agendamentos a
  where a.profissional_id = p_profissional_id
    and a.status = 'confirmado'
    and a.inicio < ((p_dia + 1)::timestamp at time zone 'America/Sao_Paulo')
    and a.fim > (p_dia::timestamp at time zone 'America/Sao_Paulo');
$$;

-- =========================================
-- 2. CRIAR AGENDAMENTO (com todas as validações)
-- =========================================
create or replace function public.criar_agendamento(
  p_servico_id uuid,
  p_profissional_id uuid,
  p_inicio timestamptz,
  p_cliente_nome text,
  p_cliente_telefone text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_servico record;
  v_negocio_profissional uuid;
  v_fim timestamptz;
  v_inicio_local timestamp;
  v_fim_local timestamp;
  v_id uuid;
begin
  -- O serviço existe e está ativo?
  select negocio_id, duracao_minutos into v_servico
  from public.servicos
  where id = p_servico_id and ativo = true;

  if not found then
    raise exception 'Serviço indisponível';
  end if;

  -- O profissional existe, está ativo e é do mesmo negócio?
  select negocio_id into v_negocio_profissional
  from public.profissionais
  where id = p_profissional_id and ativo = true;

  if v_negocio_profissional is null
     or v_negocio_profissional <> v_servico.negocio_id then
    raise exception 'Profissional indisponível';
  end if;

  -- O horário é no futuro?
  if p_inicio <= now() then
    raise exception 'Escolha um horário no futuro';
  end if;

  -- Nome e telefone foram preenchidos?
  if coalesce(trim(p_cliente_nome), '') = ''
     or coalesce(trim(p_cliente_telefone), '') = '' then
    raise exception 'Informe nome e telefone';
  end if;

  -- O FIM É CALCULADO AQUI, nunca vem do cliente
  v_fim := p_inicio + make_interval(mins => v_servico.duracao_minutos);
  v_inicio_local := p_inicio at time zone 'America/Sao_Paulo';
  v_fim_local := v_fim at time zone 'America/Sao_Paulo';

  -- Cabe inteiro dentro de um horário de trabalho do profissional?
  if not exists (
    select 1
    from public.horarios_trabalho h
    where h.profissional_id = p_profissional_id
      and h.dia_semana = extract(dow from v_inicio_local)
      and v_inicio_local::date = v_fim_local::date
      and h.inicio <= v_inicio_local::time
      and h.fim >= v_fim_local::time
  ) then
    raise exception 'Fora do horário de atendimento';
  end if;

  -- Grava. Se o horário estiver ocupado, a regra de ouro recusa aqui.
  insert into public.agendamentos
    (negocio_id, profissional_id, servico_id,
     cliente_nome, cliente_telefone, inicio, fim)
  values
    (v_servico.negocio_id, p_profissional_id, p_servico_id,
     trim(p_cliente_nome), trim(p_cliente_telefone), p_inicio, v_fim)
  returning id into v_id;

  return v_id;
end;
$$;

-- =========================================
-- 3. QUEM PODE CHAMAR AS FUNÇÕES
-- =========================================
revoke execute on function public.horarios_ocupados(uuid, date) from public;
grant execute on function public.horarios_ocupados(uuid, date) to anon, authenticated;

revoke execute on function public.criar_agendamento(uuid, uuid, timestamptz, text, text) from public;
grant execute on function public.criar_agendamento(uuid, uuid, timestamptz, text, text) to anon, authenticated;