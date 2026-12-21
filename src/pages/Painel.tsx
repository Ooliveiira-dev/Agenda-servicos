import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'
import Servicos from '../components/Servicos'
import Profissionais from '../components/Profissionais'
import Agenda from '../components/Agenda'

type Negocio = {
  id: string
  nome: string
  slug: string
  tipo: string
}
const TIPOS = [
  { valor: 'barbearia', rotulo: 'Barbearia' },
  { valor: 'salao', rotulo: 'Salão de beleza' },
  { valor: 'estetica', rotulo: 'Estética' },
  { valor: 'estudio', rotulo: 'Estúdio (tatuagem, piercing)' },
  { valor: 'pet_shop', rotulo: 'Pet shop' },
  { valor: 'consultorio', rotulo: 'Consultório' },
  { valor: 'outro', rotulo: 'Outro' },
]

function gerarSlug(texto: string) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export default function Painel() {
  const navigate = useNavigate()
  const [negocio, setNegocio] = useState<Negocio | null>(null)
  const [carregando, setCarregando] = useState(true)

  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState('barbearia')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const slug = gerarSlug(nome)

  useEffect(() => {
    async function carregarNegocio() {
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        const { data, error } = await supabase
          .from('negocios')
          .select('id, nome, slug, tipo')
          .eq('dono_id', user.id)
          .maybeSingle()

        if (error) setErro(error.message)
        setNegocio(data)
      }

      setCarregando(false)
    }

    carregarNegocio()
  }, [])

  async function criarNegocio(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)

    if (!slug) {
      setErro('Digite um nome com pelo menos uma letra ou número.')
      return
    }

    setSalvando(true)

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      setSalvando(false)
      navigate('/login')
      return
    }

    const { data, error } = await supabase
      .from('negocios')
     .insert({ dono_id: user.id, nome, tipo, slug })
      .select('id, nome, slug, tipo')
      .single()

    setSalvando(false)

    if (error) {
      setErro(
        error.code === '23505'
          ? 'Já existe um negócio com esse link. Tente outro nome.'
          : error.message
      )
      return
    }

    setNegocio(data)
  }

  async function sair() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-4">
      <header className="mx-auto max-w-2xl flex items-center justify-between py-4">
        <h1 className="text-2xl font-bold">Painel</h1>
        <button
          onClick={sair}
          className="rounded-lg border border-zinc-700 px-4 py-2 hover:bg-zinc-900"
        >
          Sair
        </button>
      </header>

      <section className="mx-auto max-w-2xl mt-8">
        {carregando && <p className="text-zinc-400">Carregando...</p>}

        {!carregando && negocio && (
          <div className="space-y-10">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 space-y-2">
              <p className="text-sm text-zinc-400">Teu negócio</p>
              <h2 className="text-2xl font-bold">{negocio.nome}</h2>
              <p className="text-zinc-400">
                {TIPOS.find((t) => t.valor === negocio.tipo)?.rotulo}
              </p>
              <p className="text-sm text-zinc-500">
                Link público:{' '}
                <Link to={`/${negocio.slug}`} target="_blank" className="underline hover:text-zinc-300">
                  /{negocio.slug}
                </Link>
              </p>
            </div>

            <Agenda negocioId={negocio.id} />
            <Servicos negocioId={negocio.id} />
            <Profissionais negocioId={negocio.id} />
          </div>
        )}

        {!carregando && !negocio && (
          <form onSubmit={criarNegocio} className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">Crie o teu negócio</h2>
              <p className="text-zinc-400 text-sm">
                É o primeiro passo pra receber agendamentos.
              </p>
            </div>

            <label className="block">
              <span className="text-sm text-zinc-400">Nome do negócio</span>
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Barbearia do Zé"
                className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-500"
              />
            </label>

            <label className="block">
              <span className="text-sm text-zinc-400">Tipo</span>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="mt-1 w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 outline-none focus:border-zinc-500"
              >
                {TIPOS.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.rotulo}
                  </option>
                ))}
              </select>
            </label>

            {slug && (
              <p className="text-sm text-zinc-500">Teu link vai ser: /{slug}</p>
            )}

            {erro && <p className="text-sm text-red-400">{erro}</p>}

            <button
              type="submit"
              disabled={salvando}
              className="w-full rounded-lg bg-zinc-100 text-zinc-950 font-semibold py-2 disabled:opacity-50"
            >
              {salvando ? 'Criando...' : 'Criar negócio'}
            </button>
          </form>
        )}
      </section>
    </main>
  )
}