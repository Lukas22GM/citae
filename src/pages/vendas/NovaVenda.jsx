import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Search, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/AuthContext'
import { useVendas } from '../../hooks/useVendas'
import { useClientes } from '../../hooks/useClientes'
import { downloadRecibo } from '../../components/ReciboPdf'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const FORMAS = ['Dinheiro', 'Pix', 'Cartão de Débito', 'Cartão de Crédito', 'Transferência']

export default function NovaVenda() {
  const navigate = useNavigate()
  const { lojaId } = useAuth()
  const { novaVenda, salvar } = useVendas()
  const { clientes } = useClientes()

  const [numero, setNumero] = useState('')
  const [clienteId, setClienteId] = useState('')
  const [buscaCliente, setBuscaCliente] = useState('')
  const [buscaProduto, setBuscaProduto] = useState('')
  const [produtos, setProdutos] = useState([])
  const [carrinho, setCarrinho] = useState([])
  const [desconto, setDesconto] = useState('')
  const [forma, setForma] = useState('')
  const [status, setStatus] = useState('Paga')
  const [observacoes, setObservacoes] = useState('')
  const [data, setData] = useState(new Date().toISOString().slice(0, 10))
  const [valorPago, setValorPago] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)

  const adicionarAoCarrinho = (produto, variacao) => {
    const key = variacao ? `v${variacao.id}` : `p${produto.id}`
    const existing = carrinho.find(i => i.key === key)
    if (existing) {
      setCarrinho(c => c.map(i => i.key === key ? { ...i, quantidade: i.quantidade + 1 } : i))
    } else {
      setCarrinho(c => [...c, {
        key,
        variacao_id: variacao?.id ?? null,
        nome_produto: produto.nome,
        tamanho: variacao?.tamanho ?? null,
        cor: variacao?.cor ?? null,
        preco_unitario: parseFloat(produto.preco_venda),
        quantidade: 1,
        estoque_max: variacao?.quantidade ?? 999,
        imagem_url: produto.imagem_url
      }])
    }
    setBuscaProduto('')
    setProdutos([])
  }

  const alterarQtd = (key, delta) => {
    setCarrinho(c => c.map(i => i.key === key
      ? { ...i, quantidade: Math.max(1, Math.min(i.estoque_max, i.quantidade + delta)) }
      : i
    ))
  }

  const removerItem = (key) => setCarrinho(c => c.filter(i => i.key !== key))

  useEffect(() => {
    novaVenda().then(v => setNumero(v.numero))
  }, [])

  useEffect(() => {
    if (!buscaProduto.trim() || !lojaId) { setProdutos([]); return }
    const timer = setTimeout(async () => {
      const isId = /^\d+$/.test(buscaProduto)
      
      let q = supabase
        .from('produtos')
        .select('*, produto_variacoes(*)')
        .eq('loja_id', lojaId)
        .eq('ativo', true)

      if (isId) {
        const { data: vData } = await supabase.from('produto_variacoes').select('produto_id').eq('id', buscaProduto).eq('loja_id', lojaId).single()
        if (vData) {
          q = q.eq('id', vData.produto_id)
        } else {
          q = q.ilike('nome', `%${buscaProduto}%`)
        }
      } else {
        q = q.ilike('nome', `%${buscaProduto}%`)
      }

      const { data } = await q.limit(10)
      setProdutos(data ?? [])

      if (isId && data?.length === 1) {
        const vMatch = data[0].produto_variacoes?.find(v => String(v.id) === buscaProduto)
        if (vMatch && vMatch.quantidade > 0) {
          adicionarAoCarrinho(data[0], vMatch)
        }
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [buscaProduto, lojaId])

  const clientesFiltrados = clientes.filter(c =>
    c.nome.toLowerCase().includes(buscaCliente.toLowerCase()) ||
    (c.telefone || '').includes(buscaCliente)
  ).slice(0, 6)

  const clienteSelecionado = clientes.find(c => c.id === clienteId)

  const subtotal = carrinho.reduce((a, i) => a + i.preco_unitario * i.quantidade, 0)
  const descontoVal = parseFloat(desconto) || 0
  const total = Math.max(0, subtotal - descontoVal)

  const handleSubmit = async () => {
    if (carrinho.length === 0) { setErro('Adicione pelo menos um item.'); return }
    setSalvando(true); setErro(null)
    try {
      const venda = { numero, cliente_id: clienteId || null, data, forma_pagamento: forma, desconto: descontoVal, valor_total: total, status, observacoes }
      const vendaId = await salvar(venda, carrinho)
      const vendaCompleta = { ...venda, id: vendaId }
      await downloadRecibo(vendaCompleta, carrinho, clienteSelecionado ?? null)
      navigate('/vendas')
    } catch (err) {
      setErro(err.message)
      setSalvando(false)
    }
  }

  const input = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
  const label = 'block text-sm font-medium text-slate-500 mb-1'

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/vendas')} className="text-slate-500 hover:text-blue-600"><ArrowLeft size={20} /></button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Nova Venda</h1>
          <p className="text-xs text-slate-500 font-mono">{numero}</p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Cliente */}
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase tracking-wide font-medium mb-3">Cliente (opcional)</p>
          {clienteSelecionado ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900">{clienteSelecionado.nome}</p>
                {clienteSelecionado.telefone && <p className="text-xs text-slate-500">{clienteSelecionado.telefone}</p>}
              </div>
              <button onClick={() => { setClienteId(''); setBuscaCliente('') }}
                className="text-xs text-slate-500 hover:text-red-500 border border-slate-200 px-2 py-1 rounded">
                Alterar
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input value={buscaCliente} onChange={e => setBuscaCliente(e.target.value)}
                placeholder="Buscar cliente por nome ou telefone..."
                className={`${input} pl-8`} />
              {buscaCliente && clientesFiltrados.length > 0 && (
                <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                  <button className="w-full px-4 py-2 text-left text-sm text-slate-500 hover:bg-slate-50 border-b border-slate-50"
                    onClick={() => { setClienteId(''); setBuscaCliente('') }}>
                    Consumidor Final (sem cadastro)
                  </button>
                  {clientesFiltrados.map(c => (
                    <button key={c.id} onClick={() => { setClienteId(c.id); setBuscaCliente('') }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 border-b border-slate-50 last:border-0">
                      <p className="font-medium text-slate-900">{c.nome}</p>
                      {c.telefone && <p className="text-xs text-slate-500">{c.telefone}</p>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Buscar produtos */}
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase tracking-wide font-medium mb-3">Adicionar Produto</p>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={buscaProduto} onChange={e => setBuscaProduto(e.target.value)}
              placeholder="Buscar produto pelo nome ou código..."
              className={`${input} pl-8`} />
          </div>

          {produtos.length > 0 && (
            <div className="mt-2 border border-slate-100 rounded-xl overflow-hidden">
              {produtos.map(p => (
                <div key={p.id} className="border-b border-slate-100 last:border-0">
                  <div className="px-4 py-2.5 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {p.imagem_url && <img src={p.imagem_url} alt="" className="w-8 h-8 rounded object-cover" />}
                        <div>
                          <p className="font-medium text-sm text-slate-900">{p.nome}</p>
                          <p className="text-xs text-slate-500">{fmt(p.preco_venda)}</p>
                        </div>
                      </div>
                      {(!p.produto_variacoes || p.produto_variacoes.length === 0) && (
                        <button onClick={() => adicionarAoCarrinho(p, null)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-[var(--brand-primary)] text-white rounded-lg text-xs hover:bg-blue-700">
                          <Plus size={12} /> Adicionar
                        </button>
                      )}
                    </div>
                  </div>
                  {p.produto_variacoes?.length > 0 && (
                    <div className="px-4 py-2 flex flex-wrap gap-1.5">
                      {p.produto_variacoes.filter(v => v.quantidade > 0).map(v => (
                        <button key={v.id} onClick={() => adicionarAoCarrinho(p, v)}
                          className="flex flex-col items-center px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-xs">
                          <span className="font-medium text-slate-900">{v.tamanho}{v.cor ? ` · ${v.cor}` : ''}</span>
                          <span className="text-slate-500 text-[10px]">{v.quantidade} un</span>
                        </button>
                      ))}
                      {p.produto_variacoes.every(v => v.quantidade === 0) && (
                        <p className="text-xs text-slate-500 italic">Sem estoque disponível</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Carrinho */}
        {carrinho.length > 0 && (
          <div className="card p-5">
            <p className="text-xs text-slate-500 uppercase tracking-wide font-medium mb-3">Carrinho</p>
            <div className="space-y-2">
              {carrinho.map(item => (
                <div key={item.key} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
                  {item.imagem_url ? (
                    <img src={item.imagem_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                      <ShoppingBag size={14} />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900">
                      {item.nome_produto}
                      {item.tamanho && <span className="text-slate-500"> · {item.tamanho}</span>}
                      {item.cor && <span className="text-slate-500"> · {item.cor}</span>}
                    </p>
                    <p className="text-xs text-slate-500">{fmt(item.preco_unitario)} un</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => alterarQtd(item.key, -1)} className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50">
                      <Minus size={12} />
                    </button>
                    <span className="w-8 text-center text-sm font-medium text-slate-900">{item.quantidade}</span>
                    <button onClick={() => alterarQtd(item.key, 1)} disabled={item.quantidade >= item.estoque_max}
                      className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40">
                      <Plus size={12} />
                    </button>
                  </div>
                  <p className="w-20 text-right text-sm font-semibold text-slate-900">{fmt(item.preco_unitario * item.quantidade)}</p>
                  <button onClick={() => removerItem(item.key)} className="text-slate-400 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-3">
                <label className="text-sm text-slate-500 whitespace-nowrap">Desconto (R$)</label>
                <input type="number" min="0" step="0.01" value={desconto} onChange={e => setDesconto(e.target.value)}
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0,00" />
              </div>
              {descontoVal > 0 && (
                <div className="flex justify-between text-sm text-slate-500">
                  <span>Subtotal</span><span>{fmt(subtotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-100 pt-2">
                <span>Total</span>
                <span className="text-blue-600">{fmt(total)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Pagamento */}
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase tracking-wide font-medium mb-3">Pagamento</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={label}>Data</label>
              <input type="date" value={data} onChange={e => setData(e.target.value)} className={input} />
            </div>
            <div>
              <label className={label}>Forma de Pagamento</label>
              <select value={forma} onChange={e => setForma(e.target.value)} className={input}>
                <option value="">— Selecione —</option>
                {FORMAS.map(f => <option key={f}>{f}</option>)}
              </select>
            </div>
          </div>

          {forma === 'Dinheiro' && (
            <div className="mt-3 grid grid-cols-2 gap-4 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Valor Pago (R$)</label>
                <input type="number" step="0.01" value={valorPago} onChange={e => setValorPago(e.target.value)} className={input} placeholder="0,00" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Troco</label>
                <div className="text-lg font-bold text-blue-600 py-1.5">
                  {valorPago && parseFloat(valorPago) > total ? fmt(parseFloat(valorPago) - total) : 'R$ 0,00'}
                </div>
              </div>
            </div>
          )}

          <div className="mt-3">
            <label className={label}>Status da Venda</label>
            <div className="flex gap-2 flex-wrap">
              {['Paga', 'Pendente', 'Condicional'].map(s => (
                <button key={s} type="button" onClick={() => setStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${status === s ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>
                  {s}
                </button>
              ))}
            </div>
            {status === 'Condicional' && <p className="text-[10px] text-amber-600 mt-1 italic">Venda condicional não desconta estoque imediatamente.</p>}
          </div>
          <div className="mt-3">
            <label className={label}>Observações</label>
            <textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} rows={2}
              className={input} placeholder="Alguma observação..." />
          </div>
        </div>

        {erro && <p className="text-sm text-red-500">{erro}</p>}

        <div className="flex gap-3 pb-10 border-t border-slate-100 pt-6">
          <button onClick={() => navigate('/vendas')}
            className="flex-1 px-4 py-4 border border-slate-200 text-slate-500 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all">
            Cancelar
          </button>
          <button onClick={handleSubmit} disabled={salvando || carrinho.length === 0}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-[var(--brand-primary)] text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 disabled:opacity-50">
            <ShoppingBag size={18} />
            {salvando ? 'Salvando...' : `Finalizar Venda · ${fmt(total)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
