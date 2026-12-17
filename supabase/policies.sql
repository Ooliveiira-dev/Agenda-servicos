-- =========================================
-- NEGÓCIOS
-- =========================================
create policy "dono gerencia o próprio negócio"
on negocios for all
to authenticated
using (dono_id = (select auth.uid()))
with check (dono_id = (select auth.uid()));

create policy "público vê os negócios"
on negocios for select
to anon, authenticated
using (true);

-- =========================================
-- SERVIÇOS
-- =========================================
create policy "dono gerencia os serviços"
on servicos for all
to authenticated
using (exists (
  select 1 from negocios n
  where n.id = servicos.negocio_id
    and n.dono_id = (select auth.uid())
))
with check (exists (
  select 1 from negocios n
  where n.id = servicos.negocio_id
    and n.dono_id = (select auth.uid())
));

create policy "público vê serviços ativos"
on servicos for select
to anon, authenticated
using (ativo = true);

-- =========================================
-- PROFISSIONAIS
-- =========================================
create policy "dono gerencia os profissionais"
on profissionais for all
to authenticated
using (exists (
  select 1 from negocios n
  where n.id = profissionais.negocio_id
    and n.dono_id = (select auth.uid())
))
with check (exists (
  select 1 from negocios n
  where n.id = profissionais.negocio_id
    and n.dono_id = (select auth.uid())
));

create policy "público vê profissionais ativos"
on profissionais for select
to anon, authenticated
using (ativo = true);

-- =========================================
-- HORÁRIOS DE TRABALHO
-- =========================================
create policy "dono gerencia os horários"
on horarios_trabalho for all
to authenticated
using (exists (
  select 1 from profissionais p
  join negocios n on n.id = p.negocio_id
  where p.id = horarios_trabalho.profissional_id
    and n.dono_id = (select auth.uid())
))
with check (exists (
  select 1 from profissionais p
  join negocios n on n.id = p.negocio_id
  where p.id = horarios_trabalho.profissional_id
    and n.dono_id = (select auth.uid())
));

create policy "público vê os horários"
on horarios_trabalho for select
to anon, authenticated
using (true);

-- =========================================
-- AGENDAMENTOS (por enquanto, só o dono)
-- =========================================
create policy "dono gerencia os agendamentos"
on agendamentos for all
to authenticated
using (exists (
  select 1 from negocios n
  where n.id = agendamentos.negocio_id
    and n.dono_id = (select auth.uid())
))
with check (exists (
  select 1 from negocios n
  where n.id = agendamentos.negocio_id
    and n.dono_id = (select auth.uid())
));