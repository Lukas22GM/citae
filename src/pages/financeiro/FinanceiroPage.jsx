import { useState } from 'react'
import { Plus, Trash2, Wallet } from 'lucide-react'
import { useLancamentos } from '../../hooks/useLancamentos'
import { useContas } from '../../hooks/useContas'
import Modal from '../../components/Modal'
import LancamentoForm from './LancamentoForm'
import ContaForm from './ContaForm'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

const ABAS = ['Lançamentos', 'Contas', 'Relatório']

// ─── Relatório ────────────────────────────────────────────────────────────────
function Relatorio() {
  const hoje = new Date()
  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - (5 - i), 1)
    return { label: d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }), ano: d.getFullYear(), mes: d.getMonth() + 1 }
  })
  const inicio = `${meses[0].ano}-${String(meses[0].mes).padStart(2, '0')}-01`
  const fim = hoje.toISOString().slice(0, 10)

  const { lancamentos, loading } = useLancamentos({ dataInicio: inicio, dataFim: fim })

  const dadosMes = meses.map(m => {
    const lst = lancamentos.filter(l => {
      const [y, mo] = l.data.split('-').map(Number)
      return y === m.ano && mo === m.mes
    })
    return {
      ...m,
      entradas: lst.filter(l => l.tipo === 'entrada').reduce((a, l) => a + Number(l.valor), 0),
      saidas: lst.filter(l => l.tipo === 'saida').reduce((a, l) => a + Number(l.valor), 0),
    }
  })

  const maxVal = Math.max(...dadosMes.flatMap(m => [m.entradas, m.saidas]), 1)

  const categorias = {}
  lancamentos.filter(l => l.tipo === 'saida' && l.categoria).forEach(l => {
    categorias[l.categoria] = (categorias[l.categoria] || 0) + Number(l.valor)
  })
  const catList = Object.entries(categorias).sort((a, b) => b[1] - a[1])
  const totalSaidas = catList.reduce((a, [, v]) => a + v, 0)

  if (loading) return <p className="text-slate-500 text-sm py-4">Carregando...</p>

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-5">
        <p className="text-sm font-semibold text-slate-700 mb-4">Últimos 6 meses</p>
        <div className="flex items-end justify-around gap-2 h-40">
          {dadosMes.map(m => (
            <div key={m.label} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex gap-1 items-end justify-center" style={{ height: 120 }}>
                <div className="w-4 rounded-t bg-emerald-500"
                  style={{ height: `${Math.max(4, (m.entradas / maxVal) * 100)}%` }}
                  title={`Entradas: ${fmt(m.entradas)}`} />
                <div className="w-4 rounded-t bg-rose-500"
                  style={{ height: `${Math.max(4, (m.saidas / maxVal) * 100)}%` }}
                  title={`Saídas: ${fmt(m.saidas)}`} />
              </div>
              <p className="text-[10px] text-slate-500 text-center leading-tight">{m.label}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-3 justify-center">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <div className="w-3 h-3 rounded-sm bg-emerald-500" /> Entradas
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <div className="w-3 h-3 rounded-sm bg-rose-500" /> Saídas
          </div>
        </div>
      </div>

      {catList.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-sm font-semibold text-slate-700 mb-4">Despesas por categoria</p>
          <div className="space-y-3">
            {catList.map(([cat, val]) => (
              <div key={cat}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">{cat}</span>
                  <span className="text-slate-500">{fmt(val)} · {((val / totalSaidas) * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[var(--brand-primary)] rounded-full" style={{ width: `${(val / totalSaidas) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function FinanceiroPage() {
  const [aba, setAba] = useState('Lançamentos')
  const [modal, setModal] = useState(null)
  const [modalConta, setModalConta] = useState(null)
  const [filtroBusca, setFiltroBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')

  const hoje = new Date()
  const inicioMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-01`
  const { lancamentos, loading, totais, salvar: salvarLanc, deletar } = useLancamentos({
    dataInicio: inicioMes,
  })
  const { contas, salvar: salvarConta, arquivar } = useContas()

  const filtrados = lancamentos.filter(l => {
    const matchTipo = !filtroTipo || l.tipo === filtroTipo
    const matchBusca = !filtroBusca || l.descricao.toLowerCase().includes(filtroBusca.toLowerCase())
    return matchTipo && matchBusca
  })

  const confirmarDeletar = async (l) => {
    if (!confirm(`Excluir lançamento "${l.descricao}"?`)) return
    try { await deletar(l.id) } catch (err) { alert(err.message) }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Financeiro</h1>
          <p className="text-sm text-slate-500 font-medium">Gestão de caixa, contas e relatórios</p>
        </div>
        {aba === 'Lançamentos' && (
          <button onClick={() => setModal({})}
            className="flex items-center justify-center gap-2 bg-[var(--brand-primary)] text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 min-w-[180px]">
            <Plus size={18} /> Novo Lançamento
          </button>
        )}
        {aba === 'Contas' && (
          <button onClick={() => setModalConta({})}
            className="flex items-center justify-center gap-2 bg-[var(--brand-primary)] text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 min-w-[180px]">
            <Plus size={18} /> Nova Conta
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
        {ABAS.map(a => (
          <button key={a} onClick={() => setAba(a)}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all uppercase tracking-widest text-[10px] ${aba === a ? 'bg-white text-[var(--brand-primary)] shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>
            {a}
          </button>
        ))}
      </div>

      {aba === 'Lançamentos' && (
        <>
          {/* Resumo */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Entradas (mês)', value: totais.entradas, cls: 'text-emerald-600' },
              { label: 'Saídas (mês)', value: totais.saidas, cls: 'text-rose-600' },
              { label: 'Saldo', value: totais.entradas - totais.saidas, cls: totais.entradas - totais.saidas >= 0 ? 'text-emerald-600' : 'text-rose-600' },
            ].map(({ label, value, cls }) => (
              <div key={label} className="bg-white rounded-2xl shadow-sm p-4 text-center border border-transparent hover:border-slate-100 transition-all">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">{label}</p>
                <p className={`font-black text-xl tracking-tighter ${cls}`}>{fmt(value)}</p>
              </div>
            ))}
          </div>

          {/* Filtros */}
          <div className="flex gap-3">
            <input value={filtroBusca} onChange={e => setFiltroBusca(e.target.value)} placeholder="Buscar descrição..."
              className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 transition-all bg-white" />
            <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} 
              className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 bg-white min-w-[150px] cursor-pointer">
              <option value="">Todos os tipos</option>
              <option value="entrada">Entradas</option>
              <option value="saida">Saídas</option>
            </select>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            {loading ? <p className="p-6 text-slate-400 text-sm">Carregando...</p>
              : filtrados.length === 0 ? <p className="p-6 text-slate-400 text-sm">Nenhum lançamento encontrado.</p>
              : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-500 font-medium">
                        <th className="px-5 py-3">Data</th>
                        <th className="px-5 py-3">Descrição</th>
                        <th className="px-5 py-3">Categoria</th>
                        <th className="px-5 py-3 text-right">Valor</th>
                        <th className="px-5 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtrados.map(l => (
                        <tr key={l.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-3 text-slate-500">{fmtData(l.data)}</td>
                          <td className="px-5 py-3 text-slate-800 font-medium">{l.descricao}</td>
                          <td className="px-5 py-3">
                            <span className="text-[10px] font-bold uppercase tracking-wide bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">{l.categoria || '—'}</span>
                          </td>
                          <td className={`px-5 py-3 text-right font-bold ${l.tipo === 'entrada' ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {l.tipo === 'entrada' ? '+' : '-'} {fmt(l.valor)}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button onClick={() => confirmarDeletar(l)} className="p-1.5 text-slate-400 hover:text-red-600 transition-colors">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </div>
        </>
      )}

      {aba === 'Contas' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {contas.length === 0
            ? <p className="text-slate-400 text-sm">Nenhuma conta cadastrada.</p>
            : contas.map(c => (
              <div key={c.id} className="bg-white rounded-xl shadow-sm px-5 py-4 flex items-center gap-4 border border-transparent hover:border-[var(--brand-primary)] transition-colors">
                <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-[var(--brand-primary)] border border-slate-100">
                  <Wallet size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 truncate">{c.nome}</p>
                  <p className="text-xs text-slate-500">{c.tipo}</p>
                </div>
                <button onClick={() => { if (confirm(`Arquivar "${c.nome}"?`)) arquivar(c.id) }}
                  className="text-xs font-semibold text-slate-400 hover:text-red-600 border border-slate-200 px-3 py-1.5 rounded-lg hover:border-red-200 transition-colors">
                  Arquivar
                </button>
              </div>
            ))
          }
        </div>
      )}

      {aba === 'Relatório' && <Relatorio />}

      {modal !== null && (
        <Modal title="Novo Lançamento" onClose={() => setModal(null)}>
          <LancamentoForm inicial={null} contas={contas} onSalvar={salvarLanc} onCancelar={() => setModal(null)} />
        </Modal>
      )}
      {modalConta !== null && (
        <Modal title="Nova Conta" onClose={() => setModalConta(null)}>
          <ContaForm inicial={null} onSalvar={salvarConta} onCancelar={() => setModalConta(null)} />
        </Modal>
      )}
    </div>
  )
}
