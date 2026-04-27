import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Search, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useVendas } from '../../hooks/useVendas'
import { useClientes } from '../../hooks/useClientes'
import { downloadRecibo } from '../../components/ReciboPdf'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const FORMAS = ['Dinheiro', 'Pix', 'Cartão de Débito', 'Cartão de Crédito', 'Transferência']

export default function NovaVenda() {
  const navigate = useNavigate()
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
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(null)
  const [variacaoSelecionada, setVariacaoSelecionada] = useState(null)

  useEffect(() => {
    novaVenda().then(v => setNumero(v.numero))
  }, [])

  useEffect(() => {
    if (!buscaProduto.trim()) { setProdutos([]); return }
    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('produtos')
        .select('*, produto_variacoes(*)')
        .ilike('nome', `%${buscaProduto}%`)
        .eq('ativo', true)
        .limit(10)
      setProdutos(data ?? [])
    }, 300)
    return () => clearTimeout(timer)
  }, [buscaProduto])

  const clientesFiltrados = clientes.filter(c =>
    c.nome.toLowerCase().includes(buscaCliente.toLowerCase()) ||
    (c.telefone || '').includes(buscaCliente)
  ).slice(0, 6)

  const clienteSelecionado = clientes.find(c => c.id === clienteId)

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
      }])
    }
    setBuscaProduto('')
    setProdutos([])
    setVariacaoSelecionada(null)
  }

  const alterarQtd = (key, delta) => {
    setCarrinho(c => c.map(i => i.key === key
      ? { ...i, quantidade: Math.max(1, Math.min(i.estoque_max, i.quantidade + delta)) }
      : i
    ))
  }

  const removerItem = (key) => setCarrinho(c => c.filter(i => i.key !== key))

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

  const input = 'w-full border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21]'
  const label = 'block text-sm font-medium text-[#9E786B] mb-1'

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/vendas')} className="text-[#9E786B] hover:text-[#763F21]"><ArrowLeft size={20} /></button>
        <div>
          <h1 className="text-xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>Nova Venda</h1>
          <p className="text-xs text-[#9E786B] font-mono">{numero}</p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Cliente */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-[#9E786B] uppercase tracking-wide font-medium mb-3">Cliente (opcional)</p>
          {clienteSelecionado ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-[#423936]">{clienteSelecionado.nome}</p>
                {clienteSelecionado.telefone && <p className="text-xs text-[#9E786B]">{clienteSelecionado.telefone}</p>}
              </div>
              <button onClick={() => { setClienteId(''); setBuscaCliente('') }}
                className="text-xs text-[#9E786B] hover:text-red-500 border border-[#C6AA91] px-2 py-1 rounded">
                Alterar
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9E786B]" />
              <input value={buscaCliente} onChange={e => setBuscaCliente(e.target.value)}
                placeholder="Buscar cliente por nome ou telefone..."
                className={`${input} pl-8`} />
              {buscaCliente && clientesFiltrados.length > 0 && (
                <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-[#C6AA91] rounded-xl shadow-lg overflow-hidden">
                  <button className="w-full px-4 py-2 text-left text-sm text-[#9E786B] hover:bg-[#E9E5E1] border-b border-[#E9E5E1]"
                    onClick={() => { setClienteId(''); setBuscaCliente('') }}>
                    Consumidor Final (sem cadastro)
                  </button>
                  {clientesFiltrados.map(c => (
                    <button key={c.id} onClick={() => { setClienteId(c.id); setBuscaCliente('') }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-[#E9E5E1] border-b border-[#E9E5E1] last:border-0">
                      <p className="font-medium text-[#423936]">{c.nome}</p>
                      {c.telefone && <p className="text-xs text-[#9E786B]">{c.telefone}</p>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Buscar produtos */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-[#9E786B] uppercase tracking-wide font-medium mb-3">Adicionar Produto</p>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9E786B]" />
            <input value={buscaProduto} onChange={e => setBuscaProduto(e.target.value)}
              placeholder="Buscar produto pelo nome..."
              className={`${input} pl-8`} />
          </div>

          {produtos.length > 0 && (
            <div className="mt-2 border border-[#E9E5E1] rounded-xl overflow-hidden">
              {produtos.map(p => (
                <div key={p.id} className="border-b border-[#E9E5E1] last:border-0">
                  <div className="px-4 py-2.5 bg-[#E9E5E1]/30">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm text-[#423936]">{p.nome}</p>
                        <p className="text-xs text-[#9E786B]">{fmt(p.preco_venda)}</p>
                      </div>
                      {(!p.produto_variacoes || p.produto_variacoes.length === 0) && (
                        <button onClick={() => adicionarAoCarrinho(p, null)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-[#763F21] text-white rounded-lg text-xs hover:bg-[#423936]">
                          <Plus size={12} /> Adicionar
                        </button>
                      )}
                    </div>
                  </div>
                  {p.produto_variacoes?.length > 0 && (
                    <div className="px-4 py-2 flex flex-wrap gap-1.5">
                      {p.produto_variacoes.filter(v => v.quantidade > 0).map(v => (
                        <button key={v.id} onClick={() => adicionarAoCarrinho(p, v)}
                          className="flex flex-col items-center px-2.5 py-1.5 rounded-lg border border-[#C6AA91] hover:border-[#763F21] hover:bg-[#763F21]/5 text-xs">
                          <span className="font-medium text-[#423936]">{v.tamanho}{v.cor ? ` · ${v.cor}` : ''}</span>
                          <span className="text-[#9E786B] text-[10px]">{v.quantidade} un</span>
                        </button>
                      ))}
                      {p.produto_variacoes.every(v => v.quantidade === 0) && (
                        <p className="text-xs text-[#9E786B] italic">Sem estoque disponível</p>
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
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <p className="text-xs text-[#9E786B] uppercase tracking-wide font-medium mb-3">Carrinho</p>
            <div className="space-y-2">
              {carrinho.map(item => (
                <div key={item.key} className="flex items-center gap-3 py-2 border-b border-[#E9E5E1] last:border-0">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#423936]">
                      {item.nome_produto}
                      {item.tamanho && <span className="text-[#9E786B]"> · {item.tamanho}</span>}
                      {item.cor && <span className="text-[#9E786B]"> · {item.cor}</span>}
                    </p>
                    <p className="text-xs text-[#9E786B]">{fmt(item.preco_unitario)} un</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => alterarQtd(item.key, -1)} className="w-7 h-7 rounded-lg border border-[#C6AA91] flex items-center justify-center text-[#9E786B] hover:bg-[#E9E5E1]">
                      <Minus size={12} />
                    </button>
                    <span className="w-8 text-center text-sm font-medium text-[#423936]">{item.quantidade}</span>
                    <button onClick={() => alterarQtd(item.key, 1)} disabled={item.quantidade >= item.estoque_max}
                      className="w-7 h-7 rounded-lg border border-[#C6AA91] flex items-center justify-center text-[#9E786B] hover:bg-[#E9E5E1] disabled:opacity-40">
                      <Plus size={12} />
                    </button>
                  </div>
                  <p className="w-20 text-right text-sm font-semibold text-[#423936]">{fmt(item.preco_unitario * item.quantidade)}</p>
                  <button onClick={() => removerItem(item.key)} className="text-[#C6AA91] hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-3">
                <label className="text-sm text-[#9E786B] whitespace-nowrap">Desconto (R$)</label>
                <input type="number" min="0" step="0.01" value={desconto} onChange={e => setDesconto(e.target.value)}
                  className="flex-1 border border-[#C6AA91] rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21]"
                  placeholder="0,00" />
              </div>
              {descontoVal > 0 && (
                <div className="flex justify-between text-sm text-[#9E786B]">
                  <span>Subtotal</span><span>{fmt(subtotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#423936] border-t border-[#E9E5E1] pt-2">
                <span>Total</span>
                <span className="text-[#763F21]">{fmt(total)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Pagamento */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-[#9E786B] uppercase tracking-wide font-medium mb-3">Pagamento</p>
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
          <div className="mt-3">
            <label className={label}>Status da Venda</label>
            <div className="flex gap-2 flex-wrap">
              {['Paga', 'Pendente', 'Troca'].map(s => (
                <button key={s} type="button" onClick={() => setStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${status === s ? 'bg-[#763F21] text-white border-[#763F21]' : 'border-[#C6AA91] text-[#9E786B] hover:bg-[#E9E5E1]'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3">
            <label className={label}>Observações</label>
            <textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} rows={2}
              className={input} placeholder="Alguma observação..." />
          </div>
        </div>

        {erro && <p className="text-sm text-red-500">{erro}</p>}

        <div className="flex justify-end gap-3 pb-6">
          <button onClick={() => navigate('/vendas')}
            className="px-4 py-2 text-sm rounded-lg border border-[#C6AA91] text-[#9E786B] hover:bg-[#E9E5E1]">
            Cancelar
          </button>
          <button onClick={handleSubmit} disabled={salvando || carrinho.length === 0}
            className="flex items-center gap-2 px-5 py-2 bg-[#763F21] text-white text-sm rounded-lg font-medium hover:bg-[#423936] disabled:opacity-50">
            <ShoppingBag size={15} />
            {salvando ? 'Salvando...' : `Finalizar Venda · ${fmt(total)}`}
          </button>
        </div>
      </div>
    </div>
  )
}
