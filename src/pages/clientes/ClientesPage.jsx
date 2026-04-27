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
  const [vendas, setVendas] = useState([])
  const [loading, setLoading] = useState(true)

  useState(() => {
    supabase.from('vendas').select('id, numero, data, valor_total, status')
      .eq('cliente_id', cliente.id).order('id', { ascending: false })
      .then(({ data }) => { setVendas(data ?? []); setLoading(false) })
  })

  const total = vendas.reduce((a, v) => a + (parseFloat(v.valor_total) || 0), 0)

  return (
    <Modal title={`Histórico — ${cliente.nome}`} onClose={onClose}>
      {!loading && vendas.length > 0 && (
        <div className="flex gap-4 mb-4 p-3 bg-[#E9E5E1] rounded-xl">
          <div className="flex-1 text-center">
            <p className="text-xs text-[#9E786B] uppercase tracking-wide">Total de compras</p>
            <p className="text-xl font-bold text-[#423936]">{vendas.length}</p>
          </div>
          <div className="flex-1 text-center border-l border-[#C6AA91]">
            <p className="text-xs text-[#9E786B] uppercase tracking-wide">Total gasto</p>
            <p className="text-xl font-bold text-[#763F21]">{fmt(total)}</p>
          </div>
        </div>
      )}
      {loading ? <p className="text-sm text-[#9E786B]">Carregando...</p>
        : vendas.length === 0 ? <p className="text-sm text-[#9E786B]">Nenhuma compra ainda.</p>
        : (
          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {vendas.map(v => (
              <Link key={v.id} to={`/vendas/${v.id}`} onClick={onClose}
                className="flex items-center justify-between p-3 rounded-xl border border-[#E9E5E1] hover:bg-[#E9E5E1]/50">
                <div>
                  <p className="text-sm font-mono font-medium text-[#763F21]">{v.numero}</p>
                  <p className="text-xs text-[#9E786B]">{fmtData(v.data)}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={v.status} />
                  <p className="text-xs font-medium text-[#423936]">{fmt(v.valor_total)}</p>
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

  const input = 'w-full border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21] bg-white'

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>Clientes</h1>
        <button onClick={() => setModal('novo')}
          className="flex items-center gap-2 bg-[#763F21] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#423936]">
          <Plus size={16} /> Nova Cliente
        </button>
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9E786B]" />
        <input value={busca} onChange={e => setBusca(e.target.value)}
          placeholder="Buscar por nome, telefone, e-mail..."
          className={`${input} pl-9`} />
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        {loading ? <p className="p-6 text-[#9E786B] text-sm">Carregando...</p>
          : filtrados.length === 0 ? <p className="p-6 text-[#9E786B] text-sm">Nenhuma cliente encontrada.</p>
          : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E9E5E1]/50 border-b border-[#E9E5E1] text-left text-[#9E786B] text-xs font-medium">
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">Telefone</th>
                  <th className="px-4 py-3">E-mail</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map(c => (
                  <tr key={c.id} className="border-b border-[#E9E5E1] hover:bg-[#E9E5E1]/30">
                    <td className="px-4 py-3 font-medium text-[#423936]">{c.nome}</td>
                    <td className="px-4 py-3 text-[#9E786B]">{c.telefone || '—'}</td>
                    <td className="px-4 py-3 text-[#9E786B]">{c.email || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button onClick={() => setHistorico(c)} className="p-1.5 text-[#C6AA91] hover:text-[#763F21] hover:bg-[#E9E5E1] rounded" title="Histórico">
                          <ClipboardList size={15} />
                        </button>
                        <button onClick={() => setModal(c)} className="p-1.5 text-[#C6AA91] hover:text-[#763F21] hover:bg-[#E9E5E1] rounded">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => confirmarDelete(c)} className="p-1.5 text-[#C6AA91] hover:text-red-500 hover:bg-red-50 rounded">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
      <p className="mt-3 text-xs text-[#9E786B]">{filtrados.length} cliente(s)</p>

      {modal && (
        <Modal title={modal === 'novo' ? 'Nova Cliente' : 'Editar Cliente'} onClose={() => setModal(null)}>
          <ClienteForm inicial={modal === 'novo' ? null : modal} onSalvar={salvar} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {historico && <HistoricoModal cliente={historico} onClose={() => setHistorico(null)} />}
    </div>
  )
}
