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

const CAMPOS = 'id, nome, duracao_minutos, preco_centavos, ativo'

function formatarPreco(centavos: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(centavos / 100)
}

function ordenarPorNome(a: Servico, b: Servico) {
  return a.nome.localeCompare(b.nome)
}

export default function Servicos({ negocioId }: { negocioId: string }) {
  const [servicos, setServicos] = useState<Servico[]>([])
  const [carregando, setCarregando] = useState(true)

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [duracao, setDuracao] = useState('30')
  const [preco, setPreco] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    async function carregar() {
      const { data, error } = await supabase
        .from('servicos')
        .select(CAMPOS)
        .eq('negocio_id', negocioId)
        .order('nome')

      if (error) setErro(error.message)
      setServicos(data ?? [])
      setCarregando(false)
    }

    carregar()
  }, [negocioId])

  function limparFormulario() {
    setEditandoId(null)
    setNome('')
    setDuracao('30')
    setPreco('')
    setErro(null)
  }

  function editar(servico: Servico) {
    setEditandoId(servico.id)
    setNome(servico.nome)
    setDuracao(String(servico.duracao_minutos))
    setPreco((servico.preco_centavos / 100).toFixed(2))
    setErro(null)
  }

  async function salvar(e: SubmitEvent<HTMLFormElement>) {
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

    const dados = {
      nome: nome.trim(),
      duracao_minutos: duracaoMinutos,
      preco_centavos: precoCentavos,
    }

    setSalvando(true)

    const { data, error } = editandoId
      ? await supabase
          .from('servicos')
          .update(dados)
          .eq('id', editandoId)
          .select(CAMPOS)
          .single()
      : await supabase
          .from('servicos')
          .insert({ ...dados, negocio_id: negocioId })
          .select(CAMPOS)
          .single()

    setSalvando(false)

    if (error) {
      setErro(error.message)
      return
    }

    setServicos((atual) =>
      editandoId
        ? atual.map((s) => (s.id === data.id ? data : s)).sort(ordenarPorNome)
        : [...atual, data].sort(ordenarPorNome)
    )
    limparFormulario()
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
            className={`flex items-center justify-between gap-2 rounded-lg border bg-zinc-900 px-4 py-3 ${
              editandoId === s.id ? 'border-zinc-400' : 'border-zinc-800'
            } ${s.ativo ? '' : 'opacity-50'}`}
          >
            <div>
              <p className="font-semibold">{s.nome}</p>
              <p className="text-sm text-zinc-400">
                {s.duracao_minutos} min · {formatarPreco(s.preco_centavos)}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => editar(s)}
                className="text-sm rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
              >
                Editar
              </button>
              <button
                onClick={() => alternarAtivo(s)}
                className="text-sm rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
              >
                {s.ativo ? 'Desativar' : 'Ativar'}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={salvar} className="space-y-3">
        {editandoId && (
          <p className="text-sm text-zinc-300">
            Editando <span className="font-semibold">{nome || 'serviço'}</span>
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-[1fr_100px_120px_auto] items-end">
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

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={salvando}
              className="rounded-lg bg-zinc-100 text-zinc-950 font-semibold px-4 py-2 disabled:opacity-50"
            >
              {salvando ? 'Salvando...' : editandoId ? 'Salvar' : 'Adicionar'}
            </button>
            {editandoId && (
              <button
                type="button"
                onClick={limparFormulario}
                className="rounded-lg border border-zinc-700 px-4 py-2 hover:bg-zinc-900"
              >
                Cancelar
              </button>
            )}
          </div>
        </div>
      </form>

      {erro && <p className="text-sm text-red-400">{erro}</p>}
    </section>
  )
}