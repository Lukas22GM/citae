import { useState } from 'react'

export default function ClienteForm({ inicial, onSalvar, onCancelar }) {
  const [form, setForm] = useState(inicial ?? { nome: '', telefone: '', email: '', cpf_cnpj: '' })
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)

  const set = (campo) => (e) => setForm(f => ({ ...f, [campo]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.nome.trim()) { setErro('Nome é obrigatório.'); return }
    setSalvando(true); setErro(null)
    try { await onSalvar(form); onCancelar() }
    catch (err) { setErro(err.message); setSalvando(false) }
  }

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
  const label = 'block text-sm font-medium text-slate-500 mb-1'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className={label}>Nome *</label>
        <input value={form.nome} onChange={set('nome')} className={input} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label}>Telefone / WhatsApp</label>
          <input value={form.telefone ?? ''} onChange={set('telefone')} className={input} placeholder="(00) 90000-0000" />
        </div>
        <div>
          <label className={label}>CPF / CNPJ</label>
          <input value={form.cpf_cnpj ?? ''} onChange={set('cpf_cnpj')} className={input} />
        </div>
      </div>
      <div>
        <label className={label}>E-mail</label>
        <input type="email" value={form.email ?? ''} onChange={set('email')} className={input} />
      </div>
      {erro && <p className="text-sm text-red-500">{erro}</p>}
      <div className="flex gap-3 pt-4 border-t border-slate-100">
        <button type="button" onClick={onCancelar} className="flex-1 px-4 py-3 border border-slate-200 text-slate-500 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all">Cancelar</button>
        <button type="submit" disabled={salvando} className="flex-1 px-4 py-3 bg-[var(--brand-primary)] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 disabled:opacity-50">
          {salvando ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
