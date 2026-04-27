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

  if (loading) return <p className="text-[#9E786B] text-sm py-4">Carregando...</p>

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm p-5">
        <p className="text-sm font-medium text-[#423936] mb-4">Últimos 6 meses</p>
        <div className="flex items-end justify-around gap-2 h-40">
          {dadosMes.map(m => (
            <div key={m.label} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex gap-1 items-end justify-center" style={{ height: 120 }}>
                <div className="w-4 rounded-t bg-emerald-400"
                  style={{ height: `${Math.max(4, (m.entradas / maxVal) * 100)}%` }}
                  title={`Entradas: ${fmt(m.entradas)}`} />
                <div className="w-4 rounded-t bg-red-400"
                  style={{ height: `${Math.max(4, (m.saidas / maxVal) * 100)}%` }}
                  title={`Saídas: ${fmt(m.saidas)}`} />
              </div>
              <p className="text-[10px] text-[#9E786B] text-center leading-tight">{m.label}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-3 justify-center">
          <div className="flex items-center gap-1.5 text-xs text-[#9E786B]">
            <div className="w-3 h-3 rounded-sm bg-emerald-400" /> Entradas
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#9E786B]">
            <div className="w-3 h-3 rounded-sm bg-red-400" /> Saídas
          </div>
        </div>
      </div>

      {catList.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-sm font-medium text-[#423936] mb-4">Despesas por categoria</p>
          <div className="space-y-3">
            {catList.map(([cat, val]) => (
              <div key={cat}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#423936]">{cat}</span>
                  <span className="text-[#9E786B]">{fmt(val)} · {((val / totalSaidas) * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-[#E9E5E1] rounded-full overflow-hidden">
                  <div className="h-full bg-[#763F21] rounded-full" style={{ width: `${(val / totalSaidas) * 100}%` }} />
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

  const input = 'border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21] bg-white'

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>Financeiro</h1>
        {aba === 'Lançamentos' && (
          <button onClick={() => setModal({})}
            className="flex items-center gap-2 bg-[#763F21] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#423936]">
            <Plus size={16} /> Novo Lançamento
          </button>
        )}
        {aba === 'Contas' && (
          <button onClick={() => setModalConta({})}
            className="flex items-center gap-2 bg-[#763F21] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#423936]">
            <Plus size={16} /> Nova Conta
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-[#E9E5E1] p-1 rounded-xl w-fit">
        {ABAS.map(a => (
          <button key={a} onClick={() => setAba(a)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${aba === a ? 'bg-white text-[#423936] shadow-sm' : 'text-[#9E786B] hover:text-[#423936]'}`}>
            {a}
          </button>
        ))}
      </div>

      {aba === 'Lançamentos' && (
        <>
          {/* Resumo */}
          <div className="grid grid-cols-3 gap-4 mb-5">
            {[
              { label: 'Entradas (mês)', value: totais.entradas, cls: 'text-emerald-600' },
              { label: 'Saídas (mês)', value: totais.saidas, cls: 'text-red-500' },
              { label: 'Saldo', value: totais.entradas - totais.saidas, cls: totais.entradas - totais.saidas >= 0 ? 'text-emerald-600' : 'text-red-500' },
            ].map(({ label, value, cls }) => (
              <div key={label} className="bg-white rounded-2xl shadow-sm p-4 text-center">
                <p className="text-xs text-[#9E786B] mb-1">{label}</p>
                <p className={`font-bold text-lg ${cls}`}>{fmt(value)}</p>
              </div>
            ))}
          </div>

          {/* Filtros */}
          <div className="flex gap-3 mb-4">
            <input value={filtroBusca} onChange={e => setFiltroBusca(e.target.value)} placeholder="Buscar..."
              className={`${input} flex-1`} />
            <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} className={input}>
              <option value="">Todos</option>
              <option value="entrada">Entradas</option>
              <option value="saida">Saídas</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            {loading ? <p className="p-6 text-[#9E786B] text-sm">Carregando...</p>
              : filtrados.length === 0 ? <p className="p-6 text-[#9E786B] text-sm">Nenhum lançamento encontrado.</p>
              : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#E9E5E1]/50 border-b border-[#E9E5E1] text-left text-[#9E786B] text-xs font-medium">
                      <th className="px-4 py-3">Data</th>
                      <th className="px-4 py-3">Descrição</th>
                      <th className="px-4 py-3">Categoria</th>
                      <th className="px-4 py-3 text-right">Valor</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map(l => (
                      <tr key={l.id} className="border-b border-[#E9E5E1] hover:bg-[#E9E5E1]/30">
                        <td className="px-4 py-3 text-[#9E786B]">{fmtData(l.data)}</td>
                        <td className="px-4 py-3 text-[#423936]">{l.descricao}</td>
                        <td className="px-4 py-3 text-[#9E786B] text-xs">{l.categoria || '—'}</td>
                        <td className={`px-4 py-3 text-right font-semibold ${l.tipo === 'entrada' ? 'text-emerald-600' : 'text-red-500'}`}>
                          {l.tipo === 'entrada' ? '+' : '-'} {fmt(l.valor)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => confirmarDeletar(l)} className="p-1.5 text-[#C6AA91] hover:text-red-500 hover:bg-red-50 rounded">
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
          </div>
        </>
      )}

      {aba === 'Contas' && (
        <div className="space-y-3">
          {contas.length === 0
            ? <p className="text-[#9E786B] text-sm">Nenhuma conta cadastrada.</p>
            : contas.map(c => (
              <div key={c.id} className="bg-white rounded-2xl shadow-sm px-5 py-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#E9E5E1] flex items-center justify-center">
                  <Wallet size={18} className="text-[#763F21]" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#423936]">{c.nome}</p>
                  <p className="text-xs text-[#9E786B]">{c.tipo}</p>
                </div>
                <button onClick={() => { if (confirm(`Arquivar "${c.nome}"?`)) arquivar(c.id) }}
                  className="text-xs text-[#C6AA91] hover:text-red-500 border border-[#C6AA91] px-2 py-1 rounded">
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
