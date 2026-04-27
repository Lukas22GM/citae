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
    <div className="min-h-screen flex items-center justify-center bg-[#E9E5E1] p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <p className="text-[#9E786B] text-xs tracking-widest uppercase mb-2">seu novo conceito de estilo</p>
          <h1 className="text-5xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>Citaê</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8">
          <h2 className="text-lg font-semibold text-[#423936] mb-6">Entrar no sistema</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#9E786B] mb-1">E-mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full border border-[#C6AA91] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21] focus:border-transparent"
                placeholder="seu@email.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#9E786B] mb-1">Senha</label>
              <input type="password" value={senha} onChange={e => setSenha(e.target.value)} required
                className="w-full border border-[#C6AA91] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21] focus:border-transparent"
                placeholder="••••••••" />
            </div>
            {erro && <p className="text-sm text-red-500">{erro}</p>}
            <button type="submit" disabled={loading}
              className="w-full py-2.5 bg-[#763F21] text-white rounded-lg text-sm font-medium hover:bg-[#423936] transition-colors disabled:opacity-50">
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
