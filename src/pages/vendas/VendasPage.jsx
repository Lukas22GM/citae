import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { useVendas, STATUS_VENDA } from '../../hooks/useVendas'
import StatusBadge from '../../components/StatusBadge'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function VendasPage() {
  const [filtroStatus, setFiltroStatus] = useState('')
  const [busca, setBusca] = useState('')

  const { vendas, loading } = useVendas({ status: filtroStatus || undefined })

  const filtradas = vendas.filter(v => {
    const texto = [v.numero, v.clientes?.nome].join(' ').toLowerCase()
    return texto.includes(busca.toLowerCase())
  })

  const input = 'border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21] bg-white'

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>Vendas</h1>
        <Link to="/vendas/nova"
          className="flex items-center gap-2 bg-[#763F21] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#423936]">
          <Plus size={16} /> Nova Venda
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9E786B]" />
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por número ou cliente..."
            className={`${input} w-full pl-9`} />
        </div>
        <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} className={input}>
          <option value="">Todos os status</option>
          {STATUS_VENDA.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        {loading ? <p className="p-6 text-[#9E786B] text-sm">Carregando...</p>
          : filtradas.length === 0 ? <p className="p-6 text-[#9E786B] text-sm">Nenhuma venda encontrada.</p>
          : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E9E5E1]/50 border-b border-[#E9E5E1] text-left text-[#9E786B] text-xs font-medium">
                  <th className="px-4 py-3">Número</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map(v => (
                  <tr key={v.id} className="border-b border-[#E9E5E1] hover:bg-[#E9E5E1]/30">
                    <td className="px-4 py-3">
                      <Link to={`/vendas/${v.id}`} className="font-mono font-medium text-[#763F21] hover:underline">{v.numero}</Link>
                    </td>
                    <td className="px-4 py-3 text-[#423936]">{v.clientes?.nome ?? 'Consumidor Final'}</td>
                    <td className="px-4 py-3 text-[#9E786B]">{fmtData(v.data)}</td>
                    <td className="px-4 py-3 text-right font-medium text-[#423936]">{fmt(v.valor_total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
      <p className="mt-3 text-xs text-[#9E786B]">{filtradas.length} venda(s)</p>
    </div>
  )
}
