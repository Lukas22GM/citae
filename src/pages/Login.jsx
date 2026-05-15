import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setErro(null)
    const { error } = await signIn(email, senha)
    if (error) { setErro('E-mail ou senha incorretos.'); setLoading(false) }
    else navigate('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f1f5f9] p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="flex flex-col items-center gap-3">
            <img src="/logo.png" alt="Kyrus" className="h-16 w-16 object-contain rounded-xl shadow-sm bg-white p-2" />
            <h1 className="text-3xl font-bold text-[var(--brand-secondary)] tracking-tight">Kyrus Ops</h1>
            <p className="text-slate-500 text-sm">Sistema de Gestão de Vendas</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-8">
          <h2 className="text-lg font-semibold text-slate-700 mb-6 text-center">Acesse sua conta</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">E-mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)] bg-white"
                placeholder="seu@email.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">Senha</label>
              <input type="password" value={senha} onChange={e => setSenha(e.target.value)} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)] bg-white"
                placeholder="••••••••" />
            </div>
            {erro && <p className="text-sm text-red-500 text-center">{erro}</p>}
            <button type="submit" disabled={loading}
              className="w-full py-2.5 bg-[var(--brand-primary)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-secondary)] transition-colors shadow-sm disabled:opacity-50">
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>
        <p className="mt-8 text-center text-xs text-slate-400">
          Kyrus © {new Date().getFullYear()}
        </p>
      </div>
    </div>
  )
}
