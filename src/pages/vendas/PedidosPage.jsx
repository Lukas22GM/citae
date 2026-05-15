import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, ClipboardList, ShoppingCart, Globe } from 'lucide-react'
import { useVendas } from '../../hooks/useVendas'
import StatusBadge from '../../components/StatusBadge'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function PedidosPage() {
  const [busca, setBusca] = useState('')
  const { vendas, loading } = useVendas({ status: 'AGUARDANDO' })

  const filtradas = vendas.filter(v => {
    const texto = [v.numero, v.clientes?.nome, v.observacoes].join(' ').toLowerCase()
    return texto.includes(busca.toLowerCase())
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Novos Pedidos do Site</h1>
          <p className="text-sm text-slate-500 font-medium">Aguardando confirmação e registro de venda</p>
        </div>
        <Link to="/vendas/nova"
          className="flex items-center justify-center gap-2 bg-[var(--brand-primary)] text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 min-w-[180px]">
          <Plus size={18} /> Novo Pedido
        </Link>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar pedido, cliente ou observação..."
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 transition-all bg-white" />
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Carregando pedidos...</p>
          </div>
        ) : filtradas.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <ClipboardList size={48} strokeWidth={1} className="mx-auto mb-4 opacity-20" />
            <p className="text-sm">Nenhum pedido pendente encontrado.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-slate-500 font-medium border-b border-slate-200">
                  <th className="px-5 py-3">Número</th>
                  <th className="px-5 py-3">Origem</th>
                  <th className="px-5 py-3">Cliente / Info</th>
                  <th className="px-5 py-3">Data</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map(v => {
                  const isSite = v.observacoes?.includes('[SITE]')
                  return (
                    <tr key={v.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3">
                        <Link to={`/vendas/${v.id}`} className="font-mono font-medium text-[var(--brand-primary)] hover:underline">{v.numero}</Link>
                      </td>
                      <td className="px-5 py-3">
                        {isSite ? (
                          <span className="flex items-center gap-1.5 text-blue-600 font-bold text-[10px] uppercase tracking-wider">
                            <Globe size={12} /> Kyrus Market
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-slate-400 font-bold text-[10px] uppercase tracking-wider">
                            <Plus size={12} /> Interno
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-800">{v.clientes?.nome ?? 'Consumidor Final'}</p>
                        {isSite && (
                          <p className="text-[10px] text-slate-500 truncate max-w-[200px]" title={v.observacoes}>
                            {v.observacoes.replace('[SITE] ', '')}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3 text-slate-500">{fmtData(v.data)}</td>
                      <td className="px-5 py-3 text-right font-bold text-slate-800">{fmt(v.valor_total)}</td>
                      <td className="px-5 py-3 text-center">
                        <StatusBadge status={v.status} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-400 font-medium px-2">{filtradas.length} pedido(s) pendente(s)</p>
    </div>
  )
}
