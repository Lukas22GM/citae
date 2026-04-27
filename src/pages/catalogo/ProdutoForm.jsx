import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { CATEGORIAS, TAMANHOS } from '../../hooks/useProdutos'

export default function ProdutoForm({ inicial, onSalvar, onCancelar }) {
  const [form, setForm] = useState(inicial ?? { nome: '', categoria: '', descricao: '', preco_custo: '', preco_venda: '' })
  const [variacoes, setVariacoes] = useState(inicial?.produto_variacoes ?? [])
  const [novoTamanho, setNovoTamanho] = useState('')
  const [novaCor, setNovaCor] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)

  const set = (campo) => (e) => setForm(f => ({ ...f, [campo]: e.target.value }))

  const adicionarVariacao = () => {
    if (!novoTamanho) return
    const jaExiste = variacoes.some(v => v.tamanho === novoTamanho && (v.cor || '') === novaCor)
    if (jaExiste) { setErro('Essa combinação tamanho/cor já existe.'); return }
    setVariacoes(v => [...v, { tamanho: novoTamanho, cor: novaCor, quantidade: 0, estoque_minimo: 2 }])
    setNovoTamanho(''); setNovaCor(''); setErro(null)
  }

  const updateVariacao = (i, campo, val) => {
    setVariacoes(vs => vs.map((v, idx) => idx === i ? { ...v, [campo]: val } : v))
  }

  const removerVariacao = (i) => setVariacoes(vs => vs.filter((_, idx) => idx !== i))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.nome.trim()) { setErro('Nome é obrigatório.'); return }
    if (!form.preco_venda) { setErro('Preço de venda é obrigatório.'); return }
    setSalvando(true); setErro(null)
    try { await onSalvar({ ...form, variacoes }); onCancelar() }
    catch (err) { setErro(err.message); setSalvando(false) }
  }

  const input = 'w-full border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21]'
  const label = 'block text-sm font-medium text-[#9E786B] mb-1'

  const margem = form.preco_custo && form.preco_venda
    ? (((parseFloat(form.preco_venda) - parseFloat(form.preco_custo)) / parseFloat(form.preco_venda)) * 100).toFixed(1)
    : null

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
      <div>
        <label className={label}>Nome do Produto *</label>
        <input value={form.nome} onChange={set('nome')} className={input} placeholder="Ex: Blusa Linho Ombro a Ombro" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label}>Categoria</label>
          <select value={form.categoria ?? ''} onChange={set('categoria')} className={input}>
            <option value="">— Selecione —</option>
            {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={label}>Descrição</label>
          <input value={form.descricao ?? ''} onChange={set('descricao')} className={input} placeholder="Tecido, modelo..." />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label}>Preço de Custo (R$)</label>
          <input type="number" min="0" step="0.01" value={form.preco_custo ?? ''} onChange={set('preco_custo')} className={input} placeholder="0,00" />
        </div>
        <div>
          <label className={label}>Preço de Venda (R$) *</label>
          <input type="number" min="0" step="0.01" value={form.preco_venda ?? ''} onChange={set('preco_venda')} className={input} placeholder="0,00" />
        </div>
      </div>
      {margem && (
        <p className="text-xs text-[#9E786B]">Margem: <span className="font-semibold text-emerald-600">{margem}%</span></p>
      )}

      {/* Variações */}
      <div className="border-t border-[#E9E5E1] pt-4">
        <p className="text-sm font-medium text-[#423936] mb-3">Grade de Tamanhos</p>

        {variacoes.length > 0 && (
          <div className="space-y-2 mb-3">
            <div className="grid grid-cols-5 gap-2 text-xs text-[#9E786B] font-medium px-1">
              <span>Tamanho</span><span>Cor</span><span className="text-center">Qtd</span><span className="text-center">Mín.</span><span></span>
            </div>
            {variacoes.map((v, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 items-center bg-[#E9E5E1]/50 rounded-lg px-2 py-1.5">
                <span className="text-sm font-medium text-[#423936]">{v.tamanho}</span>
                <span className="text-sm text-[#9E786B]">{v.cor || '—'}</span>
                <input type="number" min="0" value={v.quantidade}
                  onChange={e => updateVariacao(i, 'quantidade', e.target.value)}
                  className="border border-[#C6AA91] rounded px-2 py-1 text-sm text-center w-full focus:outline-none focus:ring-1 focus:ring-[#763F21]" />
                <input type="number" min="0" value={v.estoque_minimo}
                  onChange={e => updateVariacao(i, 'estoque_minimo', e.target.value)}
                  className="border border-[#C6AA91] rounded px-2 py-1 text-sm text-center w-full focus:outline-none focus:ring-1 focus:ring-[#763F21]" />
                <button type="button" onClick={() => removerVariacao(i)} className="text-[#C6AA91] hover:text-red-500 flex justify-center">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <p className="text-xs text-[#9E786B] mb-1">Tamanho</p>
            <select value={novoTamanho} onChange={e => setNovoTamanho(e.target.value)}
              className="w-full border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21]">
              <option value="">— Selecione —</option>
              {TAMANHOS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <p className="text-xs text-[#9E786B] mb-1">Cor (opcional)</p>
            <input value={novaCor} onChange={e => setNovaCor(e.target.value)}
              className="w-full border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21]"
              placeholder="Ex: Rosa, Branco..." />
          </div>
          <button type="button" onClick={adicionarVariacao}
            className="flex items-center gap-1 px-3 py-2 bg-[#9E786B] text-white rounded-lg text-sm hover:bg-[#763F21]">
            <Plus size={14} /> Adicionar
          </button>
        </div>
      </div>

      {erro && <p className="text-sm text-red-500">{erro}</p>}
      <div className="flex justify-end gap-3 pt-2 sticky bottom-0 bg-white py-3">
        <button type="button" onClick={onCancelar} className="px-4 py-2 text-sm rounded-lg border border-[#C6AA91] text-[#9E786B] hover:bg-[#E9E5E1]">Cancelar</button>
        <button type="submit" disabled={salvando} className="px-4 py-2 text-sm rounded-lg bg-[#763F21] text-white hover:bg-[#423936] disabled:opacity-50">
          {salvando ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
