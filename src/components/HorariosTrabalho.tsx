import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { supabase } from '../lib/supabase'

type Horario = {
  id: string
  dia_semana: number
  inicio: string
  fim: string
}

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

function ordenar(a: Horario, b: Horario) {
  return a.dia_semana - b.dia_semana || a.inicio.localeCompare(b.inicio)
}

export default function HorariosTrabalho({ profissionalId }: { profissionalId: string }) {
  const [horarios, setHorarios] = useState<Horario[]>([])
  const [dia, setDia] = useState('1')
  const [inicio, setInicio] = useState('09:00')
  const [fim, setFim] = useState('18:00')
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    async function carregar() {
      const { data, error } = await supabase
        .from('horarios_trabalho')
        .select('id, dia_semana, inicio, fim')
        .eq('profissional_id', profissionalId)

      if (error) setErro(error.message)
      setHorarios((data ?? []).sort(ordenar))
    }

    carregar()
  }, [profissionalId])

  async function adicionar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)

    if (fim <= inicio) {
      setErro('O fim precisa ser depois do início.')
      return
    }

    const { data, error } = await supabase
      .from('horarios_trabalho')
      .insert({ profissional_id: profissionalId, dia_semana: Number(dia), inicio, fim })
      .select('id, dia_semana, inicio, fim')
      .single()

    if (error) {
      setErro(error.message)
      return
    }

    setHorarios((atual) => [...atual, data].sort(ordenar))
  }

  async function remover(id: string) {
    const { error } = await supabase.from('horarios_trabalho').delete().eq('id', id)

    if (error) {
      setErro(error.message)
      return
    }

    setHorarios((atual) => atual.filter((h) => h.id !== id))
  }

  return (
    <div className="mt-3 space-y-3 border-t border-zinc-800 pt-3">
      {horarios.length === 0 && (
        <p className="text-sm text-zinc-400">Nenhum horário cadastrado.</p>
      )}

      <ul className="space-y-1">
        {horarios.map((h) => (
          <li key={h.id} className="flex items-center justify-between text-sm">
            <span>
              <span className="inline-block w-20 text-zinc-400">{DIAS[h.dia_semana]}</span>
              {h.inicio.slice(0, 5)} – {h.fim.slice(0, 5)}
            </span>
            <button onClick={() => remover(h.id)} className="text-red-400 hover:underline">
              Remover
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={adicionar} className="flex flex-wrap items-end gap-2">
        <select
          value={dia}
          onChange={(e) => setDia(e.target.value)}
          className="rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-sm"
        >
          {DIAS.map((nomeDia, indice) => (
            <option key={indice} value={indice}>
              {nomeDia}
            </option>
          ))}
        </select>
        <input
          type="time"
          required
          value={inicio}
          onChange={(e) => setInicio(e.target.value)}
          className="rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1 text-sm"
        />
        <input
          type="time"
          required
          value={fim}
          onChange={(e) => setFim(e.target.value)}
          className="rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg bg-zinc-100 text-zinc-950 text-sm font-semibold px-3 py-1.5"
        >
          Adicionar
        </button>
      </form>

      {erro && <p className="text-sm text-red-400">{erro}</p>}
    </div>
  )
}