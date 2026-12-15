import { useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'

export default function Painel() {
  const navigate = useNavigate()

  async function sair() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-bold">Painel</h1>
      <button
        onClick={sair}
        className="rounded-lg border border-zinc-700 px-4 py-2 hover:bg-zinc-900"
      >
        Sair
      </button>
    </main>
  )
}