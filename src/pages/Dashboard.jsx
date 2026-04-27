import { useEffect, useState } from 'react'
import { ShoppingBag, Users, Package, TrendingUp, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import StatusBadge from '../components/StatusBadge'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function Dashboard() {
  const [stats, setStats] = useState({ vendas: 0, clientes: 0, receitaMes: 0, estoqueMin: 0 })
  const [ultimas, setUltimas] = useState([])
  const [estoqueBaixo, setEstoqueBaixo] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)
      const [
        { count: vendas },
        { count: clientes },
        { data: lancMes },
        { data: ultimasVendas },
        { data: variacoes },
      ] = await Promise.all([
        supabase.from('vendas').select('*', { count: 'exact', head: true }).not('status', 'eq', 'Cancelada'),
        supabase.from('clientes').select('*', { count: 'exact', head: true }),
        supabase.from('lancamentos').select('valor').eq('tipo', 'entrada').gte('data', inicioMes),
        supabase.from('vendas').select('*, clientes(nome)').order('id', { ascending: false }).limit(6),
        supabase.from('produto_variacoes').select('*, produtos(nome, categoria)'),
      ])

      const receitaMes = (lancMes ?? []).reduce((a, l) => a + Number(l.valor), 0)
      const baixo = (variacoes ?? []).filter(v => v.quantidade <= v.estoque_minimo)

      setStats({ vendas: vendas ?? 0, clientes: clientes ?? 0, receitaMes, estoqueMin: baixo.length })
      setUltimas(ultimasVendas ?? [])
      setEstoqueBaixo(baixo.slice(0, 5))
      setLoading(false)
    }
    load()
  }, [])

  const cards = [
    { label: 'Vendas Realizadas', value: stats.vendas, icon: ShoppingBag, color: 'bg-[#763F21] text-white' },
    { label: 'Clientes', value: stats.clientes, icon: Users, color: 'bg-[#9E786B] text-white' },
    { label: 'Receita do Mês', value: fmt(stats.receitaMes), icon: TrendingUp, color: 'bg-[#423936] text-white', isText: true },
    { label: 'Estoque Crítico', value: stats.estoqueMin, icon: Package, color: stats.estoqueMin > 0 ? 'bg-amber-500 text-white' : 'bg-[#C6AA91] text-white' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[#9E786B] text-xs tracking-widest uppercase">bem-vinda,</p>
        <h1 className="text-2xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>Dashboard</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color, isText }) => (
          <div key={label} className="bg-white rounded-2xl shadow-sm p-5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
              <Icon size={18} />
            </div>
            <p className="text-xs text-[#9E786B] mb-1">{label}</p>
            <p className={`font-bold text-[#423936] ${isText ? 'text-base' : 'text-2xl'}`}>
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </div>

      {estoqueBaixo.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle size={16} className="text-amber-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-amber-700">Itens com estoque crítico:</p>
            <p className="text-sm text-amber-600 mt-1">
              {estoqueBaixo.map(v => `${v.produtos?.nome} ${v.tamanho} (${v.quantidade}un)`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E9E5E1] flex items-center justify-between">
          <h2 className="font-semibold text-[#423936]">Últimas Vendas</h2>
          <Link to="/vendas" className="text-xs text-[#763F21] hover:underline">Ver todas</Link>
        </div>
        {loading ? <p className="p-5 text-sm text-[#9E786B]">Carregando...</p>
          : ultimas.length === 0 ? <p className="p-5 text-sm text-[#9E786B]">Nenhuma venda ainda.</p>
          : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E9E5E1]/50 text-left text-[#9E786B] text-xs font-medium border-b border-[#E9E5E1]">
                  <th className="px-5 py-3">Número</th>
                  <th className="px-5 py-3">Cliente</th>
                  <th className="px-5 py-3">Data</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {ultimas.map(v => (
                  <tr key={v.id} className="border-b border-[#E9E5E1] hover:bg-[#E9E5E1]/30">
                    <td className="px-5 py-3">
                      <Link to={`/vendas/${v.id}`} className="font-mono font-medium text-[#763F21] hover:underline">{v.numero}</Link>
                    </td>
                    <td className="px-5 py-3 text-[#423936]">{v.clientes?.nome ?? 'Sem cliente'}</td>
                    <td className="px-5 py-3 text-[#9E786B]">{fmtData(v.data)}</td>
                    <td className="px-5 py-3 text-right font-medium text-[#423936]">{fmt(v.valor_total)}</td>
                    <td className="px-5 py-3"><StatusBadge status={v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
    </div>
  )
}
