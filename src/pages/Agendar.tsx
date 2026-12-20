import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { useParams } from 'react-router'
import { supabase } from '../lib/supabase'

type Negocio = { id: string; nome: string }
type Servico = { id: string; nome: string; duracao_minutos: number; preco_centavos: number }
type Profissional = { id: string; nome: string }

const PASSO_MINUTOS = 15
const FUSO = '-03:00' // São Paulo (o Brasil não tem mais horário de verão)

function hojeEmSaoPaulo() {
  // 'en-CA' formata a data como AAAA-MM-DD, o formato do <input type="date">
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

function paraMinutos(hora: string) {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

function paraHora(minutos: number) {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0')
  const m = String(minutos % 60).padStart(2, '0')
  return `${h}:${m}`
}

function formatarPreco(centavos: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    centavos / 100
  )
}

export default function Agendar() {
  const { slug } = useParams()

  const [negocio, setNegocio] = useState<Negocio | null>(null)
  const [servicos, setServicos] = useState<Servico[]>([])
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [carregando, setCarregando] = useState(true)

  const [servicoId, setServicoId] = useState('')
  const [profissionalId, setProfissionalId] = useState('')
  const [dia, setDia] = useState(hojeEmSaoPaulo())
  const [horarios, setHorarios] = useState<string[]>([])
  const [carregandoHorarios, setCarregandoHorarios] = useState(false)
  const [horario, setHorario] = useState('')
  const [recarregar, setRecarregar] = useState(0)

  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [confirmado, setConfirmado] = useState(false)

  const servico = servicos.find((s) => s.id === servicoId)
  const profissional = profissionais.find((p) => p.id === profissionalId)

  // 1. Carrega o negócio, os serviços e os profissionais
  useEffect(() => {
    async function carregar() {
      const { data: negocioEncontrado } = await supabase
        .from('negocios')
        .select('id, nome')
        .eq('slug', slug ?? '')
        .maybeSingle()

      if (!negocioEncontrado) {
        setCarregando(false)
        return
      }

      const [respostaServicos, respostaProfissionais] = await Promise.all([
        supabase
          .from('servicos')
          .select('id, nome, duracao_minutos, preco_centavos')
          .eq('negocio_id', negocioEncontrado.id)
          .eq('ativo', true)
          .order('nome'),
        supabase
          .from('profissionais')
          .select('id, nome')
          .eq('negocio_id', negocioEncontrado.id)
          .eq('ativo', true)
          .order('nome'),
      ])

      setNegocio(negocioEncontrado)
      setServicos(respostaServicos.data ?? [])
      setProfissionais(respostaProfissionais.data ?? [])
      setCarregando(false)
    }

    carregar()
  }, [slug])

  // 2. Calcula os horários livres sempre que serviço, profissional ou dia mudam
  useEffect(() => {
    if (!servico || !profissionalId || !dia) return

    const duracao = servico.duracao_minutos

    async function calcularHorariosLivres() {
      setHorarios([])
      setCarregandoHorarios(true)

      const diaSemana = new Date(`${dia}T00:00:00Z`).getUTCDay()

      const [respostaTrabalho, respostaOcupados] = await Promise.all([
        supabase
          .from('horarios_trabalho')
          .select('inicio, fim')
          .eq('profissional_id', profissionalId)
          .eq('dia_semana', diaSemana),
        supabase.rpc('horarios_ocupados', {
          p_profissional_id: profissionalId,
          p_dia: dia,
        }),
      ])

      const meiaNoite = Date.parse(`${dia}T00:00:00${FUSO}`)
      const agora = Date.now()

      const ocupados: { inicio: number; fim: number }[] = (respostaOcupados.data ?? []).map(
        (a: { inicio: string; fim: string }) => ({
          inicio: (Date.parse(a.inicio) - meiaNoite) / 60000,
          fim: (Date.parse(a.fim) - meiaNoite) / 60000,
        })
      )

      const livres: string[] = []

      for (const turno of respostaTrabalho.data ?? []) {
        const inicioTurno = paraMinutos(turno.inicio)
        const fimTurno = paraMinutos(turno.fim)

        for (let m = inicioTurno; m + duracao <= fimTurno; m += PASSO_MINUTOS) {
          const jaPassou = meiaNoite + m * 60000 <= agora
          const conflita = ocupados.some((o) => m < o.fim && m + duracao > o.inicio)

          if (!jaPassou && !conflita) livres.push(paraHora(m))
        }
      }

      setHorarios(livres.sort())
      setCarregandoHorarios(false)
    }

    calcularHorariosLivres()
  }, [servico, profissionalId, dia, recarregar])

  // 3. Envia o agendamento
  async function agendar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)

    if (!servicoId || !profissionalId || !horario) {
      setErro('Escolha o serviço, o profissional e o horário.')
      return
    }

    setEnviando(true)

    const { error } = await supabase.rpc('criar_agendamento', {
      p_servico_id: servicoId,
      p_profissional_id: profissionalId,
      p_inicio: `${dia}T${horario}:00${FUSO}`,
      p_cliente_nome: nome,
      p_cliente_telefone: telefone,
    })

    setEnviando(false)

    if (error) {
      if (error.code === '23P01') {
        setErro('Esse horário acabou de ser ocupado. Escolha outro.')
        setHorario('')
        setRecarregar((n) => n + 1)
      } else if (error.code === 'P0001') {
        setErro(error.message)
      } else {
        setErro('Não foi possível agendar. Tente de novo.')
      }
      return
    }

    setConfirmado(true)
  }

  const estiloCampo =
    'mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-500'

  if (carregando) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center">
        Carregando...
      </main>
    )
  }

  if (!negocio) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
        <p className="text-zinc-400">Negócio não encontrado.</p>
      </main>
    )
  }

  if (confirmado) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full rounded-xl border border-zinc-800 bg-zinc-900 p-6 space-y-2 text-center">
          <p className="text-3xl">✅</p>
          <h1 className="text-2xl font-bold">Agendado!</h1>
          <p className="text-zinc-400">
            {servico?.nome} com {profissional?.nome}
          </p>
          <p className="text-lg font-semibold">
            {dia.split('-').reverse().join('/')} às {horario}
          </p>
          <p className="text-sm text-zinc-500">{negocio.nome}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-4">
      <form onSubmit={agendar} className="mx-auto max-w-md space-y-6 py-8">
        <header>
          <p className="text-sm text-zinc-400">Agende seu horário</p>
          <h1 className="text-3xl font-bold">{negocio.nome}</h1>
        </header>

        <label className="block">
          <span className="text-sm text-zinc-400">Serviço</span>
          <select
            value={servicoId}
            onChange={(e) => {
              setServicoId(e.target.value)
              setHorario('')
            }}
            className={estiloCampo}
          >
            <option value="">Escolha um serviço</option>
            {servicos.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome} · {s.duracao_minutos} min · {formatarPreco(s.preco_centavos)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">Profissional</span>
          <select
            value={profissionalId}
            onChange={(e) => {
              setProfissionalId(e.target.value)
              setHorario('')
            }}
            className={estiloCampo}
          >
            <option value="">Escolha um profissional</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">Dia</span>
          <input
            type="date"
            value={dia}
            min={hojeEmSaoPaulo()}
            onChange={(e) => {
              setDia(e.target.value)
              setHorario('')
            }}
            className={estiloCampo}
          />
        </label>

        {servico && profissionalId && (
          <div>
            <p className="text-sm text-zinc-400 mb-2">Horário</p>

            {carregandoHorarios && <p className="text-zinc-500 text-sm">Buscando horários...</p>}

            {!carregandoHorarios && horarios.length === 0 && (
              <p className="text-zinc-500 text-sm">Nenhum horário livre nesse dia.</p>
            )}

            <div className="grid grid-cols-4 gap-2">
              {horarios.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorario(h)}
                  className={`rounded-lg border px-2 py-2 text-sm ${
                    horario === h
                      ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
                      : 'border-zinc-700 hover:bg-zinc-900'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>
        )}

        {horario && (
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm text-zinc-400">Seu nome</span>
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className={estiloCampo}
              />
            </label>

            <label className="block">
              <span className="text-sm text-zinc-400">WhatsApp</span>
              <input
                required
                type="tel"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(53) 99999-9999"
                className={estiloCampo}
              />
            </label>
          </div>
        )}

        {erro && <p className="text-sm text-red-400">{erro}</p>}

        <button
          type="submit"
          disabled={enviando || !horario}
          className="w-full rounded-lg bg-zinc-100 text-zinc-950 font-semibold py-3 disabled:opacity-40"
        >
          {enviando ? 'Agendando...' : 'Confirmar agendamento'}
        </button>
      </form>
    </main>
  )
}