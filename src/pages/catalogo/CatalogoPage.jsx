import { useState } from 'react'
import { Plus, Pencil, ChevronDown, ChevronUp, AlertTriangle, Search } from 'lucide-react'
import { useProdutos, CATEGORIAS } from '../../hooks/useProdutos'
import Modal from '../../components/Modal'
import ProdutoForm from './ProdutoForm'

const fmt = (v) => v != null ? Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'

function GradeVariacoes({ variacoes }) {
  if (!variacoes?.length) return <p className="text-xs text-[#9E786B] italic px-4 pb-3">Sem variações cadastradas.</p>
  return (
    <div className="px-4 pb-3 flex flex-wrap gap-2">
      {variacoes.map(v => {
        const baixo = v.quantidade <= v.estoque_minimo
        return (
          <div key={v.id} className={`flex flex-col items-center px-3 py-2 rounded-xl border text-xs ${baixo ? 'border-amber-300 bg-amber-50' : 'border-[#E9E5E1] bg-[#E9E5E1]/40'}`}>
            <span className="font-bold text-[#423936]">{v.tamanho}{v.cor ? ` · ${v.cor}` : ''}</span>
            <span className={`font-semibold mt-0.5 ${baixo ? 'text-amber-600' : 'text-[#9E786B]'}`}>{v.quantidade} un</span>
            {baixo && <AlertTriangle size={10} className="text-amber-500 mt-0.5" />}
          </div>
        )
      })}
    </div>
  )
}

export default function CatalogoPage() {
  const { produtos, loading, salvar, arquivar } = useProdutos()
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

  const confirmarArquivar = async (p) => {
    if (!confirm(`Arquivar "${p.nome}"?`)) return
    try { await arquivar(p.id) } catch (err) { alert(err.message) }
  }

  const input = 'border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21] bg-white'

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>Catálogo</h1>
        <button onClick={() => setModal({})}
          className="flex items-center gap-2 bg-[#763F21] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#423936]">
          <Plus size={16} /> Novo Produto
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9E786B]" />
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar produto..."
            className={`${input} w-full pl-9`} />
        </div>
        <select value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)} className={input}>
          <option value="Todas">Todas as categorias</option>
          {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {loading ? <p className="text-[#9E786B] text-sm">Carregando...</p>
        : filtrados.length === 0 ? <p className="text-[#9E786B] text-sm">Nenhum produto encontrado.</p>
        : (
          <div className="space-y-3">
            {filtrados.map(p => (
              <div key={p.id} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="flex items-center gap-4 px-4 py-3">
                  <button onClick={() => toggleExpand(p.id)} className="text-[#C6AA91] hover:text-[#763F21]">
                    {expandidos[p.id] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-[#423936]">{p.nome}</p>
                      {p.categoria && <span className="text-xs bg-[#E9E5E1] text-[#9E786B] px-2 py-0.5 rounded-full">{p.categoria}</span>}
                    </div>
                    {p.descricao && <p className="text-xs text-[#9E786B] mt-0.5">{p.descricao}</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[#763F21]">{fmt(p.preco_venda)}</p>
                    {p.preco_custo && <p className="text-xs text-[#9E786B]">custo {fmt(p.preco_custo)}</p>}
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => setModal(p)} className="p-1.5 text-[#C6AA91] hover:text-[#763F21] hover:bg-[#E9E5E1] rounded">
                      <Pencil size={14} />
                    </button>
                  </div>
                </div>
                {expandidos[p.id] && <GradeVariacoes variacoes={p.produto_variacoes} />}
              </div>
            ))}
          </div>
        )}

      <p className="mt-3 text-xs text-[#9E786B]">{filtrados.length} produto(s)</p>

      {modal !== null && (
        <Modal title={modal.id ? 'Editar Produto' : 'Novo Produto'} onClose={() => setModal(null)} wide>
          <ProdutoForm inicial={modal.id ? modal : null} onSalvar={salvar} onCancelar={() => setModal(null)} />
        </Modal>
      )}
    </div>
  )
}
