import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type Agendamento = {
  id: string
  inicio: string
  fim: string
  status: 'confirmado' | 'cancelado'
  cliente_nome: string
  cliente_telefone: string
  servicos: { nome: string } | null
  profissionais: { nome: string } | null
}

const FUSO = '-03:00'

function hojeEmSaoPaulo() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

function somarDias(dia: string, quantidade: number) {
  const data = new Date(`${dia}T00:00:00Z`)
  data.setUTCDate(data.getUTCDate() + quantidade)
  return data.toISOString().slice(0, 10)
}

function formatarHora(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  })
}

function linkWhatsApp(telefone: string) {
  const numeros = telefone.replace(/\D/g, '')
  const comPais = numeros.length <= 11 ? `55${numeros}` : numeros
  return `https://wa.me/${comPais}`
}

export default function Agenda({ negocioId }: { negocioId: string }) {
  const [dia, setDia] = useState(hojeEmSaoPaulo())
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    async function carregar() {
      setCarregando(true)
      setErro(null)

      const { data, error } = await supabase
        .from('agendamentos')
        .select(
          'id, inicio, fim, status, cliente_nome, cliente_telefone, servicos(nome), profissionais(nome)'
        )
        .eq('negocio_id', negocioId)
        .gte('inicio', `${dia}T00:00:00${FUSO}`)
        .lt('inicio', `${somarDias(dia, 1)}T00:00:00${FUSO}`)
        .order('inicio')

      if (error) setErro(error.message)
      setAgendamentos((data ?? []) as unknown as Agendamento[])
      setCarregando(false)
    }

    carregar()
  }, [negocioId, dia])

  async function cancelar(agendamento: Agendamento) {
    const confirmou = window.confirm(
      `Cancelar o horário das ${formatarHora(agendamento.inicio)} de ${agendamento.cliente_nome}?`
    )
    if (!confirmou) return

    const { error } = await supabase
      .from('agendamentos')
      .update({ status: 'cancelado' })
      .eq('id', agendamento.id)

    if (error) {
      setErro(error.message)
      return
    }

    setAgendamentos((atual) =>
      atual.map((a) => (a.id === agendamento.id ? { ...a, status: 'cancelado' } : a))
    )
  }

  const confirmados = agendamentos.filter((a) => a.status === 'confirmado').length

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Agenda</h2>
          <p className="text-sm text-zinc-400">
            {confirmados} {confirmados === 1 ? 'agendamento' : 'agendamentos'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setDia(somarDias(dia, -1))}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:bg-zinc-900"
            aria-label="Dia anterior"
          >
            ←
          </button>
          <input
            type="date"
            value={dia}
            onChange={(e) => e.target.value && setDia(e.target.value)}
            className="rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-sm"
          />
          <button
            onClick={() => setDia(somarDias(dia, 1))}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:bg-zinc-900"
            aria-label="Próximo dia"
          >
            →
          </button>
        </div>
      </div>

      {dia !== hojeEmSaoPaulo() && (
        <button
          onClick={() => setDia(hojeEmSaoPaulo())}
          className="text-sm text-zinc-400 underline"
        >
          Voltar para hoje
        </button>
      )}

      {carregando && <p className="text-zinc-400">Carregando...</p>}

      {!carregando && agendamentos.length === 0 && (
        <p className="text-sm text-zinc-400">Nenhum agendamento nesse dia.</p>
      )}

      <ul className="space-y-2">
        {agendamentos.map((a) => {
          const cancelado = a.status === 'cancelado'

          return (
            <li
              key={a.id}
              className={`flex items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 ${
                cancelado ? 'opacity-50' : ''
              }`}
            >
              <div className="flex gap-4">
                <p className="font-mono text-lg font-semibold">{formatarHora(a.inicio)}</p>
                <div>
                  <p className={`font-semibold ${cancelado ? 'line-through' : ''}`}>
                    {a.cliente_nome}
                  </p>
                  <p className="text-sm text-zinc-400">
                    {a.servicos?.nome} · {a.profissionais?.nome} · até {formatarHora(a.fim)}
                  </p>
                  {cancelado && <p className="text-sm text-red-400">Cancelado</p>}
                </div>
              </div>

              {!cancelado && (
                <div className="flex shrink-0 gap-2">
                  <a
                    href={linkWhatsApp(a.cliente_telefone)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
                  >
                    WhatsApp
                  </a>
                  <button
                    onClick={() => cancelar(a)}
                    className="text-sm rounded-lg border border-red-900 text-red-400 px-3 py-1 hover:bg-red-950"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {erro && <p className="text-sm text-red-400">{erro}</p>}
    </section>
  )
}