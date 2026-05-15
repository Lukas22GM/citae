import { useState } from 'react'
import { Plus, Search, ShoppingCart, Calendar, Truck, Trash2, X, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react'
import { useCompras } from '../../hooks/useCompras'
import { useFornecedores } from '../../hooks/useFornecedores'
import { useProdutos } from '../../hooks/useProdutos'
import { useContas } from '../../hooks/useContas'
import Modal from '../../components/Modal'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function ComprasPage() {
  const { compras, loading, salvar, cancelar } = useCompras()
  const { fornecedores } = useFornecedores()
  const { produtos } = useProdutos()
  const { contas } = useContas()
  
  const [busca, setBusca] = useState('')
  const [modal, setModal] = useState(null)
  const [expandidos, setExpandidos] = useState({})

  // Estado para nova compra
  const [novaCompra, setNovaCompra] = useState({ fornecedor_id: '', data: new Date().toISOString().slice(0, 10), conta_id: '' })
  const [itensCompra, setItensCompra] = useState([])
  const [buscaProduto, setBuscaProduto] = useState('')

  const toggleExpand = (id) => setExpandidos(e => ({ ...e, [id]: !e[id] }))

  // Filtra variações disponíveis para compra
  const todasVariacoes = produtos.flatMap(p => 
    (p.produto_variacoes || []).map(v => ({ ...v, produto_nome: p.nome }))
  )

  const variacoesFiltradas = todasVariacoes.filter(v => 
    v.produto_nome.toLowerCase().includes(buscaProduto.toLowerCase()) ||
    v.tamanho.toLowerCase().includes(buscaProduto.toLowerCase())
  ).slice(0, 6)

  const adicionarItem = (v) => {
    if (itensCompra.find(i => i.variacao_id === v.id)) return
    setItensCompra([...itensCompra, { 
      variacao_id: v.id, 
      nome: `${v.produto_nome} (${v.tamanho}${v.cor ? ` · ${v.cor}` : ''})`,
      quantidade: 1, 
      preco_custo: 0 
    }])
    setBuscaProduto('')
  }

  const handleSalvarCompra = async () => {
    if (!novaCompra.fornecedor_id || itensCompra.length === 0) return alert('Preencha o fornecedor e adicione itens.')
    
    const total = itensCompra.reduce((acc, i) => acc + (i.quantidade * i.preco_custo), 0)
    const fornecedor = fornecedores.find(f => f.id === novaCompra.fornecedor_id)

    await salvar(
      { ...novaCompra, valor_total: total, fornecedor_nome: fornecedor?.nome }, 
      itensCompra,
      novaCompra.conta_id ? { conta_id: novaCompra.conta_id } : null
    )
    setModal(null)
    setItensCompra([])
    setNovaCompra({ fornecedor_id: '', data: new Date().toISOString().slice(0, 10), conta_id: '' })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Compras & Entradas</h1>
          <p className="text-sm text-slate-500 font-medium">Registre a chegada de mercadorias e alimente seu estoque</p>
        </div>
        <button onClick={() => setModal(true)} className="bg-[var(--brand-primary)] text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 flex items-center justify-center gap-2 min-w-[180px]">
          <Plus size={18} /> Nova Compra
        </button>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por número ou fornecedor..."
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 transition-all bg-white" />
      </div>

      {loading ? <p className="text-slate-400 animate-pulse text-center py-10">Carregando histórico de compras...</p> : (
        <div className="grid gap-3">
          {compras.filter(c => c.numero.includes(busca) || c.fornecedores?.nome.toLowerCase().includes(busca.toLowerCase())).map(c => (
            <div key={c.id} className="bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all overflow-hidden shadow-sm">
              <div className="p-4 flex items-center gap-4">
                <button onClick={() => toggleExpand(c.id)} className="text-slate-400 hover:text-blue-600 transition-colors">
                  {expandidos[c.id] ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                <div className="flex-1">
                   <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-600">{c.numero}</span>
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest px-2 py-0.5 bg-slate-50 rounded border border-slate-100">{c.fornecedores?.nome}</span>
                   </div>
                   <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Calendar size={12} /> {fmtData(c.data)}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-slate-900">{fmt(c.valor_total)}</p>
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${c.status === 'CANCELADO' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>{c.status}</span>
                </div>
                {c.status !== 'CANCELADO' && (
                  <button onClick={() => confirm('Cancelar compra e estornar estoque?') && cancelar(c.id)} className="p-2 text-slate-300 hover:text-rose-600 transition-colors" title="Cancelar Compra">
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
              
              {expandidos[c.id] && (
                <div className="bg-slate-50/50 border-t border-slate-100 px-12 py-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Itens desta entrada:</p>
                  {c.compra_itens?.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                      <span className="font-bold text-slate-700">{item.variacoes?.produtos?.nome} ({item.variacoes?.tamanho})</span>
                      <span className="font-black text-slate-900">{item.quantidade} un x {fmt(item.preco_custo)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal title="Registrar Nova Compra" onClose={() => setModal(null)} wide>
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Fornecedor</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={novaCompra.fornecedor_id} onChange={e => setNovaCompra({...novaCompra, fornecedor_id: e.target.value})}
                >
                  <option value="">Selecione o fornecedor...</option>
                  {fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Conta para Pagamento (Opcional)</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={novaCompra.conta_id} onChange={e => setNovaCompra({...novaCompra, conta_id: e.target.value})}
                >
                  <option value="">Apenas entrada de estoque (não pago)</option>
                  {contas.map(c => <option key={c.id} value={c.id}>{c.nome} (Saldo: {fmt(c.saldo)})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Data de Entrada</label>
                <input type="date" value={novaCompra.data} onChange={e => setNovaCompra({...novaCompra, data: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div className="relative">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Adicionar Peças ao Estoque</label>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  value={buscaProduto} onChange={e => setBuscaProduto(e.target.value)}
                  placeholder="Pesquisar produto ou tamanho para dar entrada..."
                  className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              {buscaProduto && variacoesFiltradas.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-slate-100 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
                  {variacoesFiltradas.map(v => (
                    <button key={v.id} onClick={() => adicionarItem(v)} className="w-full px-4 py-3 text-left hover:bg-emerald-50 flex items-center justify-between border-b border-slate-50 last:border-0 group">
                      <div>
                        <p className="text-sm font-black text-slate-900 group-hover:text-emerald-700">{v.produto_nome}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{v.tamanho} · Estoque atual: {v.quantidade} un</p>
                      </div>
                      <Plus size={16} className="text-slate-300 group-hover:text-emerald-600" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              {itensCompra.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 animate-in fade-in slide-in-from-top-2">
                  <div className="flex-1">
                    <p className="text-xs font-black text-slate-900">{item.nome}</p>
                  </div>
                  <div className="w-24">
                    <label className="block text-[8px] font-black uppercase text-slate-400 mb-0.5">Qtd</label>
                    <input type="number" value={item.quantidade} onChange={e => {
                      const n = [...itensCompra]; n[idx].quantidade = parseInt(e.target.value) || 0; setItensCompra(n)
                    }} className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-black" />
                  </div>
                  <div className="w-32">
                    <label className="block text-[8px] font-black uppercase text-slate-400 mb-0.5">Preço Custo (un)</label>
                    <input type="number" step="0.01" value={item.preco_custo} onChange={e => {
                      const n = [...itensCompra]; n[idx].preco_custo = parseFloat(e.target.value) || 0; setItensCompra(n)
                    }} className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-black" />
                  </div>
                  <button onClick={() => setItensCompra(itensCompra.filter((_, i) => i !== idx))} className="mt-4 p-1.5 text-slate-300 hover:text-rose-500 transition-colors"><X size={16} /></button>
                </div>
              ))}
            </div>

            {itensCompra.length > 0 && (
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
                 <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Total da Nota de Entrada</p>
                 <p className="text-2xl font-black text-emerald-700">{fmt(itensCompra.reduce((acc, i) => acc + (i.quantidade * i.preco_custo), 0))}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 px-4 py-4 border border-slate-200 text-slate-500 rounded-2xl text-xs font-black uppercase tracking-widest">Descartar</button>
              <button onClick={handleSalvarCompra} className="flex-1 px-4 py-4 bg-emerald-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2">
                <CheckCircle2 size={18} /> Confirmar Entrada no Estoque
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
