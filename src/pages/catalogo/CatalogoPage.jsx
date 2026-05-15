import { useState } from 'react'
import { Plus, Pencil, ChevronDown, ChevronUp, AlertTriangle, Search, Tag, Package, ShoppingCart } from 'lucide-react'
import { useProdutos, CATEGORIAS } from '../../hooks/useProdutos'
import Modal from '../../components/Modal'
import ProdutoForm from './ProdutoForm'
import { downloadEtiquetas } from '../../components/EtiquetaPdf'

const fmt = (v) => v != null ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'

function GradeEstoque({ variacoes }) {
  if (!variacoes?.length) return <p className="text-xs text-slate-400 italic px-5 py-4 bg-slate-50/50">Sem variações cadastradas.</p>
  
  return (
    <div className="bg-slate-50/50 border-t border-slate-100">
      <div className="px-5 py-3">
        <table className="w-full text-left">
          <thead>
            <tr className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="pb-2">Tamanho / Cor</th>
              <th className="pb-2 text-center">Qtd Atual</th>
              <th className="pb-2 text-center">Estoque Mín</th>
              <th className="pb-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {variacoes.map(v => {
              const baixo = v.quantidade <= v.estoque_minimo
              const zerado = v.quantidade <= 0
              return (
                <tr key={v.id} className="border-t border-slate-100/50">
                  <td className="py-2 font-bold text-slate-700">
                    {v.tamanho}{v.cor ? ` · ${v.cor}` : ''}
                  </td>
                  <td className={`py-2 text-center font-black ${zerado ? 'text-rose-600' : baixo ? 'text-amber-600' : 'text-slate-900'}`}>
                    {v.quantidade} un
                  </td>
                  <td className="py-2 text-center text-slate-400 font-medium">
                    {v.estoque_minimo} un
                  </td>
                  <td className="py-2 text-right">
                    {zerado ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[9px] uppercase">Esgotado</span>
                    ) : baixo ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-700 font-bold text-[9px] uppercase">Baixo</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[9px] uppercase">OK</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function CatalogoPage() {
  const { produtos, loading, salvar } = useProdutos()
  const [busca, setBusca] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('Todas')
  const [modal, setModal] = useState(null)
  const [expandidos, setExpandidos] = useState({})

  const toggleExpand = (id) => setExpandidos(e => ({ ...e, [id]: !e[id] }))

  const filtrados = produtos.filter(p => {
    const matchBusca = p.nome.toLowerCase().includes(busca.toLowerCase())
    const matchCat = filtroCategoria === 'Todas' || p.categoria === filtroCategoria
    return matchBusca && matchCat
  })

  // Calcula total de peças em estoque
  const totalPecas = produtos.reduce((acc, p) => 
    acc + (p.produto_variacoes?.reduce((sum, v) => sum + (v.quantidade || 0), 0) || 0), 0
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Catálogo & Estoque</h1>
          <p className="text-sm text-slate-500 font-medium">Gerencie seus produtos e monitore os níveis de estoque</p>
        </div>
        <button onClick={() => setModal({})}
          className="flex items-center justify-center gap-2 bg-[var(--brand-primary)] text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 min-w-[180px]">
          <Plus size={18} /> Novo Produto
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por nome do produto..."
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 transition-all bg-white" />
        </div>
        <select value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)} 
          className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 bg-white min-w-[180px] cursor-pointer">
          <option value="Todas">Todas categorias</option>
          {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 animate-pulse">Carregando catálogo...</div>
      ) : filtrados.length === 0 ? (
        <div className="p-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-100 text-slate-400">
           <Tag size={40} className="mx-auto mb-4 opacity-20" />
           <p className="font-medium text-sm">Nenhum produto encontrado.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtrados.map(p => {
            const estoqueTotal = p.produto_variacoes?.reduce((acc, v) => acc + (v.quantidade || 0), 0) || 0
            const temBaixoEstoque = p.produto_variacoes?.some(v => v.quantidade <= v.estoque_minimo)
            const isExpanded = expandidos[p.id]

            return (
              <div key={p.id} className={`bg-white rounded-2xl shadow-sm border transition-all overflow-hidden ${isExpanded ? 'ring-2 ring-blue-500/10 border-blue-200' : 'border-transparent hover:border-slate-200'}`}>
                <div className="flex items-center gap-4 px-5 py-4">
                  <button onClick={() => toggleExpand(p.id)} className={`p-1 rounded-lg transition-colors ${isExpanded ? 'bg-blue-50 text-blue-600' : 'text-slate-400 hover:bg-slate-50'}`}>
                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </button>
                  
                  {p.imagem_url ? (
                    <img src={p.imagem_url} alt={p.nome} className="w-14 h-14 rounded-xl object-cover bg-slate-100 border border-slate-100" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-slate-50 flex items-center justify-center text-slate-300 border border-slate-100">
                      <Package size={24} />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="font-black text-slate-900 truncate leading-tight">{p.nome}</h3>
                      {p.categoria && <span className="text-[9px] font-black uppercase tracking-widest bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md border border-slate-200/50">{p.categoria}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                       <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${temBaixoEstoque ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'bg-slate-50 text-slate-500 border border-slate-100'}`}>
                          {estoqueTotal} peças no estoque
                       </span>
                    </div>
                  </div>

                  <div className="text-right flex flex-col items-end gap-1">
                    <p className="font-black text-[var(--brand-primary)] text-lg leading-none">{fmt(p.preco_venda)}</p>
                    {p.preco_custo && <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">custo {fmt(p.preco_custo)}</p>}
                  </div>

                  <div className="flex gap-1 ml-4 border-l border-slate-100 pl-4">
                    <button onClick={() => downloadEtiquetas(p, p.produto_variacoes)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="Imprimir Etiquetas">
                      <Tag size={18} />
                    </button>
                    <button onClick={() => setModal(p)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                      <Pencil size={18} />
                    </button>
                  </div>
                </div>
                
                {isExpanded && <GradeEstoque variacoes={p.produto_variacoes} />}
              </div>
            )
          })}
        </div>
      )}

      <div className="flex items-center justify-between px-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
        <span>{filtrados.length} modelos listados</span>
        <span>Kyrus Ops v2.0</span>
      </div>

      {modal !== null && (
        <Modal title={modal.id ? 'Editar Produto' : 'Novo Produto'} onClose={() => setModal(null)} wide>
          <ProdutoForm inicial={modal.id ? modal : null} onSalvar={salvar} onCancelar={() => setModal(null)} />
        </Modal>
      )}
    </div>
  )
}
