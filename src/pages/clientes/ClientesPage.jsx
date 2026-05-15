import { useState } from 'react'
import { Plus, Pencil, Trash2, Search, ClipboardList } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useClientes } from '../../hooks/useClientes'
import { supabase } from '../../lib/supabase'
import Modal from '../../components/Modal'
import ClienteForm from './ClienteForm'
import StatusBadge from '../../components/StatusBadge'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

function HistoricoModal({ cliente, onClose }) {
  const { lojaId } = useAuth()
  const [vendas, setVendas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!lojaId) return
    supabase.from('vendas').select('id, numero, data, valor_total, status')
      .eq('cliente_id', cliente.id).eq('loja_id', lojaId).order('id', { ascending: false })
      .then(({ data }) => { setVendas(data ?? []); setLoading(false) })
  }, [cliente.id, lojaId])

  const total = vendas.reduce((a, v) => a + (parseFloat(v.valor_total) || 0), 0)

  return (
    <Modal title={`Histórico — ${cliente.nome}`} onClose={onClose}>
      {!loading && vendas.length > 0 && (
        <div className="flex gap-4 mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div className="flex-1 text-center">
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Total de compras</p>
            <p className="text-2xl font-bold text-slate-800">{vendas.length}</p>
          </div>
          <div className="flex-1 text-center border-l border-slate-200">
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Total gasto</p>
            <p className="text-2xl font-bold text-[var(--brand-primary)]">{fmt(total)}</p>
          </div>
        </div>
      )}
      {loading ? <p className="text-sm text-slate-500 text-center py-4">Carregando...</p>
        : vendas.length === 0 ? <p className="text-sm text-slate-500 text-center py-4">Nenhuma compra registrada.</p>
        : (
          <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
            {vendas.map(v => (
              <Link key={v.id} to={`/vendas/${v.id}`} onClick={onClose}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50 hover:bg-white hover:border-[var(--brand-primary)] hover:shadow-sm transition-all group">
                <div>
                  <p className="text-sm font-medium text-[var(--brand-primary)] group-hover:underline">{v.numero}</p>
                  <p className="text-xs text-slate-500">{fmtData(v.data)}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <StatusBadge status={v.status} />
                  <p className="text-sm font-bold text-slate-800">{fmt(v.valor_total)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
    </Modal>
  )
}

export default function ClientesPage() {
  const { clientes, loading, salvar, deletar } = useClientes()
  const [busca, setBusca] = useState('')
  const [modal, setModal] = useState(null)
  const [historico, setHistorico] = useState(null)

  const filtrados = clientes.filter(c =>
    [c.nome, c.telefone, c.email, c.cpf_cnpj].join(' ').toLowerCase().includes(busca.toLowerCase())
  )

  const confirmarDelete = async (c) => {
    if (!confirm(`Excluir "${c.nome}"?`)) return
    try { await deletar(c.id) } catch (err) { alert(err.message) }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Clientes</h1>
          <p className="text-sm text-slate-500 font-medium">Gerenciamento de base de clientes</p>
        </div>
        <button onClick={() => setModal('novo')}
          className="flex items-center justify-center gap-2 bg-[var(--brand-primary)] text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 min-w-[180px]">
          <Plus size={18} /> Novo Cliente
        </button>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={busca} onChange={e => setBusca(e.target.value)}
          placeholder="Buscar por nome, telefone, e-mail..."
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 transition-all bg-white" />
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Carregando clientes...</p>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Nenhum cliente encontrado.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-slate-500 font-medium border-b border-slate-200">
                  <th className="px-5 py-3">Nome</th>
                  <th className="px-5 py-3">Contato</th>
                  <th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map(c => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors group">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800">{c.nome}</p>
                      <p className="text-xs text-slate-400">{c.cpf_cnpj || 'Sem CPF/CNPJ'}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-slate-600">{c.telefone || '—'}</p>
                      <p className="text-xs text-slate-400">{c.email || '—'}</p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setHistorico(c)} className="p-1.5 text-slate-400 hover:text-[var(--brand-primary)] transition-colors" title="Histórico">
                          <ClipboardList size={18} />
                        </button>
                        <button onClick={() => setModal(c)} className="p-1.5 text-slate-400 hover:text-[var(--brand-primary)] transition-colors">
                          <Pencil size={18} />
                        </button>
                        <button onClick={() => confirmarDelete(c)} className="p-1.5 text-slate-400 hover:text-red-600 transition-colors">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-400 font-medium px-2">{filtrados.length} cliente(s) listado(s)</p>

      {modal && (
        <Modal title={modal === 'novo' ? 'Novo Cliente' : 'Editar Cliente'} onClose={() => setModal(null)}>
          <ClienteForm inicial={modal === 'novo' ? null : modal} onSalvar={salvar} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {historico && <HistoricoModal cliente={historico} onClose={() => setHistorico(null)} />}
    </div>
  )
}
