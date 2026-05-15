import { useEffect, useState } from 'react'
import { ShoppingBag, Users, Package, TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import StatusBadge from '../components/StatusBadge'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function Dashboard() {
  const { lojaId } = useAuth()
  const [stats, setStats] = useState({ 
    vendasCont: 0, 
    receitaMes: 0, 
    despesaMes: 0, 
    saldoGeral: 0,
    estoqueMin: 0, 
    ticketMedio: 0 
  })
  const [topProdutos, setTopProdutos] = useState([])
  const [vendasCategoria, setVendasCategoria] = useState([])
  const [ultimas, setUltimas] = useState([])
  const [estoqueBaixo, setEstoqueBaixo] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (!lojaId) return
      setLoading(true)
      const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)
      
      const [
        { count: vendasCount },
        { data: lancamentos },
        { data: contas },
        { data: ultimasVendas },
        { data: variacoes },
        { data: itensVenda },
      ] = await Promise.all([
        supabase.from('vendas').select('*', { count: 'exact', head: true }).eq('loja_id', lojaId).not('status', 'in', '("CANCELADO", "AGUARDANDO")'),
        supabase.from('lancamentos').select('valor, tipo').eq('loja_id', lojaId).gte('data', inicioMes),
        supabase.from('contas').select('saldo').eq('loja_id', lojaId),
        supabase.from('vendas').select('*, clientes(nome)').eq('loja_id', lojaId).order('id', { ascending: false }).limit(6),
        supabase.from('produto_variacoes').select('*, produtos(nome, categoria)').eq('loja_id', lojaId),
        supabase.from('venda_itens').select('*, variacoes:produto_variacoes(produtos(nome, categoria)), vendas!inner(status, data, loja_id)')
          .eq('loja_id', lojaId)
          .eq('vendas.loja_id', lojaId)
          .gte('vendas.data', inicioMes)
          .not('vendas.status', 'eq', 'CANCELADO'),
      ])

      // Financeiro
      const receitaMes = (lancamentos ?? []).filter(l => l.tipo === 'receita').reduce((a, l) => a + Number(l.valor), 0)
      const despesaMes = (lancamentos ?? []).filter(l => l.tipo === 'despesa').reduce((a, l) => a + Number(l.valor), 0)
      const saldoGeral = (contas ?? []).reduce((a, c) => a + Number(c.saldo), 0)
      
      // Estoque
      const baixo = (variacoes ?? []).filter(v => v.quantidade <= v.estoque_minimo)
      const ticketMedio = (vendasCount ?? 0) > 0 ? receitaMes / (vendasCount ?? 1) : 0

      // Processar Top Produtos e Categorias (Baseado no mês atual)
      const mapaProd = {}
      const mapaCat = {}
      ;(itensVenda ?? []).forEach(item => {
        const nome = item.variacoes?.produtos?.nome || item.nome_produto
        const cat = item.variacoes?.produtos?.categoria || 'Outros'
        mapaProd[nome] = (mapaProd[nome] || 0) + item.quantidade
        mapaCat[cat] = (mapaCat[cat] || 0) + (item.quantidade * item.preco_unitario)
      })

      const top = Object.entries(mapaProd)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([nome, qtd]) => ({ nome, qtd }))

      const porCat = Object.entries(mapaCat)
        .sort((a, b) => b[1] - a[1])
        .map(([cat, total]) => ({ cat, total }))

      setStats({ 
        vendasCont: vendasCount ?? 0, 
        receitaMes, 
        despesaMes, 
        saldoGeral,
        estoqueMin: baixo.length, 
        ticketMedio 
      })
      setTopProdutos(top)
      setVendasCategoria(porCat)
      setUltimas(ultimasVendas ?? [])
      setEstoqueBaixo(baixo.slice(0, 8))
      setLoading(false)
    }
    load()
  }, [lojaId])

  const cards = [
    { label: 'Saldo em Contas', value: fmt(stats.saldoGeral), icon: Wallet, color: 'bg-indigo-50 text-indigo-600', isText: true },
    { label: 'Receitas (Mês)', value: fmt(stats.receitaMes), icon: ArrowUpRight, color: 'bg-emerald-50 text-emerald-600', isText: true },
    { label: 'Despesas (Mês)', value: fmt(stats.despesaMes), icon: ArrowDownRight, color: 'bg-rose-50 text-rose-600', isText: true },
    { label: 'Vendas (Consolidadas)', value: stats.vendasCont, icon: ShoppingBag, color: 'bg-blue-50 text-blue-600' },
  ]

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Dashboard Operacional</h1>
          <p className="text-sm text-slate-500 font-medium">Visão geral do desempenho e estoque</p>
        </div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-white px-4 py-2.5 rounded-xl border border-slate-100 shadow-sm shadow-slate-900/5">
          Sincronizado em Tempo Real
        </p>
      </div>

      {/* Cards Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color, isText }) => (
          <div key={label} className="bg-white rounded-2xl shadow-sm p-6 border border-transparent hover:border-slate-200 transition-all">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${color}`}>
                <Icon size={24} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400 mb-0.5">{label}</p>
                <p className={`font-black text-slate-900 ${isText ? 'text-xl' : 'text-3xl'}`}>
                  {loading ? '—' : value}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Alerta de Estoque Crítico */}
      {estoqueBaixo.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden border-2 border-amber-100">
          <div className="px-6 py-4 border-b border-amber-100 bg-amber-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" />
              <h2 className="font-black text-amber-800 text-xs uppercase tracking-widest">Atenção: Estoque Crítico</h2>
            </div>
            <Link to="/catalogo" className="text-[10px] font-black text-amber-600 hover:underline uppercase">Gerenciar Estoque</Link>
          </div>
          <div className="p-6">
            <div className="flex flex-wrap gap-2">
              {estoqueBaixo.map(v => (
                <span key={v.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100/50 text-amber-700 text-[10px] font-black uppercase border border-amber-200">
                  {v.produtos?.nome} ({v.tamanho}) · {v.quantidade} un
                </span>
              ))}
              {stats.estoqueMin > 8 && <span className="text-[10px] font-bold text-slate-400 py-1.5 ml-2">+ {stats.estoqueMin - 8} itens...</span>}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Barras Customizado - Volume */}
        <div className="bg-white rounded-2xl shadow-sm border border-transparent overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-50 flex items-center justify-between">
            <h2 className="font-black text-slate-900 text-xs uppercase tracking-widest">Top 5 Mais Vendidos (Mês)</h2>
            <TrendingUp size={16} className="text-slate-300" />
          </div>
          <div className="p-6">
            {loading ? <div className="h-40 flex items-center justify-center text-slate-400">Carregando...</div>
              : topProdutos.length === 0 ? <p className="text-sm text-slate-500 text-center py-10">Nenhuma venda este mês.</p>
              : (
                <div className="space-y-6">
                  {topProdutos.map((p, i) => (
                    <div key={p.nome}>
                      <div className="flex justify-between items-end mb-2">
                        <span className="text-xs font-black text-slate-700 uppercase tracking-tight truncate max-w-[200px]">{p.nome}</span>
                        <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg">{p.qtd} un</span>
                      </div>
                      <div className="w-full bg-slate-50 rounded-full h-2.5 overflow-hidden">
                        <div className="bg-blue-600 h-full rounded-full transition-all duration-700 ease-out" style={{ width: `${(p.qtd / topProdutos[0].qtd) * 100}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>

        {/* Faturamento por Categoria */}
        <div className="bg-white rounded-2xl shadow-sm border border-transparent overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-50">
            <h2 className="font-black text-slate-900 text-xs uppercase tracking-widest">Faturamento por Categoria</h2>
          </div>
          <div className="p-6">
            {loading ? <div className="h-40 flex items-center justify-center text-slate-400">Carregando...</div>
              : vendasCategoria.length === 0 ? <p className="text-sm text-slate-500 text-center py-10">Sem dados financeiros por categoria.</p>
              : (
                <div className="grid gap-3">
                  {vendasCategoria.map(c => (
                    <div key={c.cat} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition-all group">
                      <span className="text-xs font-black text-slate-500 uppercase tracking-widest group-hover:text-slate-900">{c.cat}</span>
                      <span className="font-black text-slate-900">{fmt(c.total)}</span>
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>
      </div>

      {/* Tabela de Últimas Vendas */}
      <div className="bg-white rounded-2xl shadow-sm border border-transparent overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-50 flex items-center justify-between">
          <h2 className="font-black text-slate-900 text-xs uppercase tracking-widest">Atividade Recente</h2>
          <Link to="/vendas" className="text-[10px] font-black text-blue-600 hover:underline uppercase tracking-widest">Ver Histórico</Link>
        </div>
        {loading ? <p className="p-10 text-center text-sm text-slate-400 italic">Processando...</p>
          : ultimas.length === 0 ? <p className="p-10 text-center text-sm text-slate-400 italic">Aguardando primeira venda.</p>
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50/50 text-left text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100">
                    <th className="px-6 py-4">Ref.</th>
                    <th className="px-6 py-4">Cliente</th>
                    <th className="px-6 py-4">Data</th>
                    <th className="px-6 py-4 text-right">Total</th>
                    <th className="px-6 py-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ultimas.map(v => (
                    <tr key={v.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <Link to={`/vendas/${v.id}`} className="font-mono font-bold text-blue-600 hover:underline">{v.numero}</Link>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-700">{v.clientes?.nome ?? 'Consumidor'}</td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-tighter">{fmtData(v.data)}</td>
                      <td className="px-6 py-4 text-right font-black text-slate-900">{fmt(v.valor_total)}</td>
                      <td className="px-6 py-4 text-center"><StatusBadge status={v.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  )
}
