import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { supabase } from '../lib/supabase'
import HorariosTrabalho from './HorariosTrabalho'

type Profissional = {
  id: string
  nome: string
  ativo: boolean
}

export default function Profissionais({ negocioId }: { negocioId: string }) {
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [carregando, setCarregando] = useState(true)
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [abertoId, setAbertoId] = useState<string | null>(null)
  const [editandoId, setEditandoId] = useState<string | null>(null)

  useEffect(() => {
    async function carregar() {
      const { data, error } = await supabase
        .from('profissionais')
        .select('id, nome, ativo')
        .eq('negocio_id', negocioId)
        .order('nome')

      if (error) setErro(error.message)
      setProfissionais(data ?? [])
      setCarregando(false)
    }

    carregar()
  }, [negocioId])

  function editar(p: Profissional) {
    setEditandoId(p.id)
    setNome(p.nome)
    setErro(null)
  }

  function limparFormulario() {
    setEditandoId(null)
    setNome('')
    setErro(null)
  }

  async function adicionar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    setSalvando(true)

    const { data, error } = editandoId
      ? await supabase
          .from('profissionais')
          .update({ nome: nome.trim() })
          .eq('id', editandoId)
          .select('id, nome, ativo')
          .single()
      : await supabase
          .from('profissionais')
          .insert({ negocio_id: negocioId, nome: nome.trim() })
          .select('id, nome, ativo')
          .single()

    setSalvando(false)

    if (error) {
      setErro(error.message)
      return
    }

    setProfissionais((atual) =>
      (editandoId
        ? atual.map((x) => (x.id === data.id ? data : x))
        : [...atual, data]
      ).sort((a, b) => a.nome.localeCompare(b.nome))
    )
    limparFormulario()
  }

  async function alternarAtivo(p: Profissional) {
    const { error } = await supabase
      .from('profissionais')
      .update({ ativo: !p.ativo })
      .eq('id', p.id)

    if (error) {
      setErro(error.message)
      return
    }

    setProfissionais((atual) =>
      atual.map((x) => (x.id === p.id ? { ...x, ativo: !x.ativo } : x))
    )
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Profissionais</h2>

      {carregando && <p className="text-zinc-400">Carregando...</p>}

      {!carregando && profissionais.length === 0 && (
        <p className="text-zinc-400 text-sm">Nenhum profissional cadastrado ainda.</p>
      )}

      <ul className="space-y-2">
        {profissionais.map((p) => (
          <li
            key={p.id}
            className={`rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 ${
              p.ativo ? '' : 'opacity-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">{p.nome}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => editar(p)}
                  className="text-sm rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
                >
                  Editar
                </button>
                <button
                  onClick={() => setAbertoId(abertoId === p.id ? null : p.id)}
                  className="text-sm rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
                >
                  {abertoId === p.id ? 'Fechar' : 'Horários'}
                </button>
                <button
                  onClick={() => alternarAtivo(p)}
                  className="text-sm rounded-lg border border-zinc-700 px-3 py-1 hover:bg-zinc-800"
                >
                  {p.ativo ? 'Desativar' : 'Ativar'}
                </button>
              </div>
            </div>

            {abertoId === p.id && <HorariosTrabalho profissionalId={p.id} />}
          </li>
        ))}
      </ul>

      <form onSubmit={adicionar} className="flex gap-3 items-end">
        <label className="block flex-1">
          <span className="text-sm text-zinc-400">Nome do profissional</span>
          <input
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: João"
            className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-500"
          />
        </label>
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
      </form>

      {erro && <p className="text-sm text-red-400">{erro}</p>}
    </section>
  )
}