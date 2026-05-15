import { useState } from 'react'
import { CATEGORIAS_ENTRADA, CATEGORIAS_SAIDA } from '../../hooks/useLancamentos'

const FORMAS = ['Dinheiro', 'Pix', 'Cartão de Débito', 'Cartão de Crédito', 'Transferência', 'Outros']

export default function LancamentoForm({ inicial, contas, onSalvar, onCancelar }) {
  const [form, setForm] = useState(inicial ?? {
    tipo: 'entrada', descricao: '', valor: '', data: new Date().toISOString().slice(0, 10),
    categoria: '', forma_pagamento: '', conta_id: '',
  })
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)

  const set = (campo) => (e) => setForm(f => ({ ...f, [campo]: e.target.value }))
  const categorias = form.tipo === 'entrada' ? CATEGORIAS_ENTRADA : CATEGORIAS_SAIDA

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.descricao.trim()) { setErro('Descrição é obrigatória.'); return }
    if (!form.valor || parseFloat(form.valor) <= 0) { setErro('Valor inválido.'); return }
    if (!form.data) { setErro('Data é obrigatória.'); return }
    setSalvando(true); setErro(null)
    try { await onSalvar(form); onCancelar() }
    catch (err) { setErro(err.message); setSalvando(false) }
  }

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
  const label = 'block text-sm font-medium text-slate-500 mb-1'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!inicial?.id && (
        <div className="flex rounded-lg border border-slate-200 overflow-hidden">
          {['entrada', 'saida'].map(t => (
            <button key={t} type="button" onClick={() => setForm(f => ({ ...f, tipo: t, categoria: '' }))}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${form.tipo === t ? (t === 'entrada' ? 'bg-emerald-600 text-white' : 'bg-red-500 text-white') : 'text-slate-500 hover:bg-slate-50'}`}>
              {t === 'entrada' ? 'Entrada' : 'Saída'}
            </button>
          ))}
        </div>
      )}
      <div>
        <label className={label}>Descrição *</label>
        <input value={form.descricao} onChange={set('descricao')} className={input} placeholder="Ex: Venda à vista, Compra tecido..." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label}>Valor (R$) *</label>
          <input type="number" min="0.01" step="0.01" value={form.valor} onChange={set('valor')} className={input} placeholder="0,00" />
        </div>
        <div>
          <label className={label}>Data *</label>
          <input type="date" value={form.data} onChange={set('data')} className={input} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label}>Categoria</label>
          <select value={form.categoria} onChange={set('categoria')} className={input}>
            <option value="">— Selecione —</option>
            {categorias.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Forma de Pagamento</label>
          <select value={form.forma_pagamento} onChange={set('forma_pagamento')} className={input}>
            <option value="">— Selecione —</option>
            {FORMAS.map(f => <option key={f}>{f}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className={label}>Conta</label>
        <select value={form.conta_id} onChange={set('conta_id')} className={input}>
          <option value="">— Selecione —</option>
          {contas.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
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
