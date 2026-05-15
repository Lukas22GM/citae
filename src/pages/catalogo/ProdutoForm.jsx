import { useState, useRef } from 'react'
import { Plus, Trash2, ImagePlus, X } from 'lucide-react'
import { CATEGORIAS, TAMANHOS } from '../../hooks/useProdutos'

export default function ProdutoForm({ inicial, onSalvar, onCancelar }) {
  const [form, setForm] = useState(inicial ?? { nome: '', categoria: '', descricao: '', preco_custo: '', preco_venda: '', imagem_url: '' })
  const [variacoes, setVariacoes] = useState(inicial?.produto_variacoes ?? [])
  const [novoTamanho, setNovoTamanho] = useState('')
  const [novaCor, setNovaCor] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)
  const [imagemFile, setImagemFile] = useState(null)
  const [preview, setPreview] = useState(inicial?.imagem_url ?? null)
  const fileInputRef = useRef(null)

  const set = (campo) => (e) => setForm(f => ({ ...f, [campo]: e.target.value }))

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setImagemFile(file)
      setPreview(URL.createObjectURL(file))
    }
  }

  const removerImagem = () => {
    setImagemFile(null)
    setPreview(null)
    setForm(f => ({ ...f, imagem_url: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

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
    try { await onSalvar({ ...form, variacoes }, imagemFile); onCancelar() }
    catch (err) { setErro(err.message); setSalvando(false) }
  }

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
  const label = 'block text-sm font-medium text-slate-500 mb-1'

  const margem = form.preco_custo && form.preco_venda
    ? (((parseFloat(form.preco_venda) - parseFloat(form.preco_custo)) / parseFloat(form.preco_venda)) * 100).toFixed(1)
    : null

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
      <div className="flex gap-4 items-start">
        <div className="shrink-0">
          <label className={label}>Foto</label>
          <div className="relative group">
            {preview ? (
              <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-slate-200">
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                <button type="button" onClick={removerImagem} className="absolute top-1 right-1 bg-white/80 p-1 rounded-full text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()} className="w-24 h-24 rounded-lg border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors">
                <ImagePlus size={20} />
                <span className="text-[10px] mt-1">Upload</span>
              </button>
            )}
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
          </div>
        </div>
        <div className="flex-1">
          <label className={label}>Nome do Produto *</label>
          <input value={form.nome} onChange={set('nome')} className={input} placeholder="Ex: Blusa Linho Ombro a Ombro" />
        </div>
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
        <p className="text-xs text-slate-500">Margem: <span className="font-semibold text-emerald-600">{margem}%</span></p>
      )}

      {/* Variações */}
      <div className="border-t border-slate-100 pt-4">
        <p className="text-sm font-medium text-slate-900 mb-3">Grade de Tamanhos</p>

        {variacoes.length > 0 && (
          <div className="space-y-2 mb-3">
            <div className="grid grid-cols-5 gap-2 text-xs text-slate-500 font-medium px-1">
              <span>Tamanho</span><span>Cor</span><span className="text-center">Qtd</span><span className="text-center">Mín.</span><span></span>
            </div>
            {variacoes.map((v, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 items-center bg-slate-50 rounded-lg px-2 py-1.5">
                <span className="text-sm font-medium text-slate-900">{v.tamanho}</span>
                <span className="text-sm text-slate-500">{v.cor || '—'}</span>
                <input type="number" min="0" value={v.quantidade}
                  onChange={e => updateVariacao(i, 'quantidade', e.target.value)}
                  className="border border-slate-200 rounded px-2 py-1 text-sm text-center w-full focus:outline-none focus:ring-1 focus:ring-blue-500" />
                <input type="number" min="0" value={v.estoque_minimo}
                  onChange={e => updateVariacao(i, 'estoque_minimo', e.target.value)}
                  className="border border-slate-200 rounded px-2 py-1 text-sm text-center w-full focus:outline-none focus:ring-1 focus:ring-blue-500" />
                <button type="button" onClick={() => removerVariacao(i)} className="text-slate-400 hover:text-red-500 flex justify-center">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <p className="text-xs text-slate-500 mb-1">Tamanho</p>
            <select value={novoTamanho} onChange={e => setNovoTamanho(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">— Selecione —</option>
              {TAMANHOS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <p className="text-xs text-slate-500 mb-1">Cor (opcional)</p>
            <input value={novaCor} onChange={e => setNovaCor(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: Rosa, Branco..." />
          </div>
          <button type="button" onClick={adicionarVariacao}
            className="flex items-center gap-1 px-3 py-2 bg-slate-500 text-white rounded-lg text-sm hover:bg-slate-600">
            <Plus size={14} /> Adicionar
          </button>
        </div>
      </div>

      {erro && <p className="text-sm text-red-500">{erro}</p>}
      <div className="flex gap-3 pt-4 sticky bottom-0 bg-white py-3 border-t border-slate-100">
        <button type="button" onClick={onCancelar} className="flex-1 px-4 py-3 border border-slate-200 text-slate-500 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all">Cancelar</button>
        <button type="submit" disabled={salvando} className="flex-1 px-4 py-3 bg-[var(--brand-primary)] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 disabled:opacity-50">
          {salvando ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>

  )
}
