import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { supabase } from '../lib/supabase'

type Servico = {
  id: string
  nome: string
  duracao_minutos: number
  preco_centavos: number
  ativo: boolean
}

function formatarPreco(centavos: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(centavos / 100)
}

export default function Servicos({ negocioId }: { negocioId: string }) {
  const [servicos, setServicos] = useState<Servico[]>([])
  const [carregando, setCarregando] = useState(true)

  const [nome, setNome] = useState('')
  const [duracao, setDuracao] = useState('30')
  const [preco, setPreco] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    async function carregar() {
      const { data, error } = await supabase
        .from('servicos')
        .select('id, nome, duracao_minutos, preco_centavos, ativo')
        .eq('negocio_id', negocioId)
        .order('nome')

      if (error) setErro(error.message)
      setServicos(data ?? [])
      setCarregando(false)
    }

    carregar()
  }, [negocioId])

  async function adicionar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)

    const duracaoMinutos = Number(duracao)
    const precoCentavos = Math.round(Number(preco) * 100)

    if (!Number.isInteger(duracaoMinutos) || duracaoMinutos <= 0) {
      setErro('A duração precisa ser um número inteiro de minutos.')
      return
    }

    if (!Number.isFinite(precoCentavos) || precoCentavos < 0) {
      setErro('Preço inválido.')
      return
    }

    setSalvando(true)

    const { data, error } = await supabase
      .from('servicos')
      .insert({
        negocio_id: negocioId,
        nome,
        duracao_minutos: duracaoMinutos,
        preco_centavos: precoCentavos,
      })
      .select('id, nome, duracao_minutos, preco_centavos, ativo')
      .single()

    setSalvando(false)

    if (error) {
      setErro(error.message)
      return
    }

    setServicos((atual) =>
      [...atual, data].sort((a, b) => a.nome.localeCompare(b.nome))
    )
    setNome('')
    setPreco('')
  }

  async function alternarAtivo(servico: Servico) {
    const { error } = await supabase
      .from('servicos')
      .update({ ativo: !servico.ativo })
      .eq('id', servico.id)

    if (error) {
      setErro(error.message)
      return
    }

    setServicos((atual) =>
      atual.map((s) => (s.id === servico.id ? { ...s, ativo: !s.ativo } : s))
    )
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Serviços</h2>

      {carregando && <p className="text-zinc-400">Carregando...</p>}

      {!carregando && servicos.length === 0 && (
        <p className="text-zinc-400 text-sm">Nenhum serviço cadastrado ainda.</p>
      )}

      <ul className="space-y-2">
        {servicos.map((s) => (
          <li
            key={s.id}
            className={`flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 ${
              s.ativo ? '' : 'opacity-50'
            }`}
          >
            <div>
              <p className="font-semibold">{s.nome}</p>
              <p className="text-sm text-zinc-400">
                {s.duracao_minutos} min · {formatarPreco(s.preco_centavos)}
              </p>
            </div>
            <button
              onClick={() => alternarAtivo(s)}
              className="text-sm rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
            >
              {s.ativo ? 'Desativar' : 'Ativar'}
            </button>
          </li>
        ))}
      </ul>

      <form
        onSubmit={adicionar}
        className="grid gap-3 sm:grid-cols-[1fr_100px_120px_auto] items-end"
      >
        <label className="block">
          <span className="text-sm text-zinc-400">Serviço</span>
          <input
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Corte"
            className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-500"
          />
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">Minutos</span>
          <input
            required
            type="number"
            min={5}
            step={5}
            value={duracao}
            onChange={(e) => setDuracao(e.target.value)}
            className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-500"
          />
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">Preço (R$)</span>
          <input
            required
            type="number"
            min={0}
            step="0.01"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
            placeholder="35.00"
            className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-500"
          />
        </label>

        <button
          type="submit"
          disabled={salvando}
          className="rounded-lg bg-zinc-100 text-zinc-950 font-semibold px-4 py-2 disabled:opacity-50"
        >
          {salvando ? 'Salvando...' : 'Adicionar'}
        </button>
      </form>

      {erro && <p className="text-sm text-red-400">{erro}</p>}
    </section>
  )
}