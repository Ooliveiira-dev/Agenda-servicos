# Agenda Serviços

Sistema de agendamento online para negócios de serviço — barbearias, salões, estúdios, pet shops e consultórios. O dono cadastra serviços, profissionais e horários; o cliente escolhe o horário livre e agenda sem precisar criar conta.

> 🚧 **Em desenvolvimento.** Acompanhe o progresso pelos commits.

## O problema que ele resolve

A maioria dos pequenos negócios ainda agenda pelo WhatsApp, na mão. Isso gera horário marcado duas vezes, cliente esperando resposta e dono perdendo tempo. O Agenda Serviços automatiza esse processo e garante que **um profissional nunca tenha dois atendimentos no mesmo horário**.

## Destaque técnico: conflito de horário resolvido no banco

A regra mais importante do sistema não fica no front-end. Se dois clientes tentarem marcar o mesmo horário no mesmo segundo, as duas telas mostram o horário como livre — só o banco consegue decidir quem chegou primeiro (*race condition*).

Por isso a regra é uma restrição do PostgreSQL:

```sql
exclude using gist (
  profissional_id with =,
  tstzrange(inicio, fim) with &&
) where (status = 'confirmado')
```

Em português: o banco recusa qualquer agendamento confirmado em que o profissional seja o mesmo **e** os horários se sobreponham. Agendamentos cancelados não bloqueiam o horário.

## Funcionalidades

**Pronto**

- [x] Modelagem do banco com chaves, restrições (`check`) e regra de conflito
- [x] Row Level Security (RLS) ativado em todas as tabelas
- [x] Cadastro e login com Supabase Auth
- [x] Rota protegida para o painel e logout

**Próximos passos**

- [ ] Regras de acesso (RLS) por dono do negócio
- [ ] Cadastro de negócio, serviços, profissionais e horários de trabalho
- [ ] Página pública de agendamento para o cliente
- [ ] Painel com os agendamentos do dia
- [ ] Testes, responsividade e deploy
- [ ] Assistente de IA que agenda pelo chat

## Tecnologias

- **React 19 + TypeScript** — interface
- **Vite** — build e servidor de desenvolvimento
- **Tailwind CSS 4** — estilização
- **React Router** — rotas
- **Supabase** — PostgreSQL, autenticação e RLS

## Modelo de dados

| Tabela | Guarda |
|---|---|
| `negocios` | O estabelecimento e seu dono |
| `profissionais` | Quem atende |
| `servicos` | O que é oferecido, duração e preço (em centavos) |
| `horarios_trabalho` | Os dias e horários de cada profissional |
| `agendamentos` | Cliente, serviço, profissional, início, fim e status |

O esquema completo está em [`supabase/schema.sql`](./supabase/schema.sql).

## Como rodar localmente

```bash
git clone https://github.com/Ooliveiira-dev/agenda-servicos.git
cd agenda-servicos
npm install
```

Crie um projeto no [Supabase](https://supabase.com), rode o `supabase/schema.sql` no SQL Editor e crie um arquivo `.env` na raiz, seguindo o `.env.example`:

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sua-publishable-key
```

```bash
npm run dev
```

## Autor

Luciano — estudante de Análise e Desenvolvimento de Sistemas
[GitHub](https://github.com/Ooliveiira-dev)