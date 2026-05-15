import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, FileText, RotateCcw, ShoppingBag, CheckCircle2, Search, Trash2, DollarSign, CreditCard, Users, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/AuthContext'
import { useVendas } from '../../hooks/useVendas'
import { useClientes } from '../../hooks/useClientes'
import { useContas } from '../../hooks/useContas'
import StatusBadge from '../../components/StatusBadge'
import { downloadRecibo } from '../../components/ReciboPdf'
import Modal from '../../components/Modal'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

const FORMAS_PAGAMENTO = ['Pix', 'Dinheiro', 'Cartão de Crédito', 'Cartão de Débito', 'Transferência']

export default function VendaDetalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { lojaId } = useAuth()
  const { cancelar, excluir } = useVendas()
  const { clientes } = useClientes()
  const { contas } = useContas()
  const [venda, setVenda] = useState(null)
  const [itens, setItens] = useState([])
  const [loading, setLoading] = useState(true)
  
  // Estados para conversão de pedido em venda
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [clienteId, setClienteId] = useState('')
  const [buscaCliente, setBuscaCliente] = useState('')
  
  // Estados para Pagamento
  const [showPayModal, setShowPayModal] = useState(false)
  const [payForm, setPayForm] = useState({ conta_id: '', forma: 'Pix', desconto: 0 })
  
  const [processando, setProcessando] = useState(false)

  useEffect(() => {
    async function load() {
      if (!lojaId) return
      console.log("VendaDetalhe: Carregando venda e itens...", { id, lojaId })
      const [{ data: v, error: vErr }, { data: i }] = await Promise.all([
        supabase.from('vendas').select('*, clientes(id, nome, telefone, email)').eq('id', id).eq('loja_id', lojaId).single(),
        supabase.from('venda_itens').select('*').eq('venda_id', id).eq('loja_id', lojaId).order('id'),
      ])
      console.log("VendaDetalhe: Resultado itens:", i?.length || 0, i)
      if (vErr) {
        console.error("Erro ao carregar venda:", vErr)
        setLoading(false)
        return
      }
      setVenda(v)
      setItens(i ?? [])
      if (v?.desconto) setPayForm(prev => ({ ...prev, desconto: v.desconto }))
      setLoading(false)
    }
    load()
  }, [id, lojaId])

  const handleCancelar = async () => {
    if (!confirm('Cancelar este pedido/venda? (O estoque será devolvido)')) return
    try {
      await cancelar(id)
      navigate(venda.status === 'AGUARDANDO' ? '/pedidos' : '/vendas')
    } catch (err) {
      alert("Erro ao cancelar: " + err.message)
    }
  }

  const handleExcluir = async () => {
    if (!confirm('EXCLUIR PERMANENTEMENTE? Esta ação não pode ser desfeita e NÃO devolve estoque.')) return
    try {
      await excluir(id)
      navigate(venda.status === 'AGUARDANDO' ? '/pedidos' : '/vendas')
    } catch (err) {
      alert("Erro ao excluir: " + err.message)
    }
  }

  const handleRecibo = () => {
    if (venda) downloadRecibo(venda, itens, venda.clientes)
  }

  const handleRegistrarVenda = async () => {
    setProcessando(true)
    try {
      const { count } = await supabase.from('vendas').select('*', { count: 'exact', head: true }).eq('loja_id', lojaId).ilike('numero', 'V-%')
      const novoNumero = `V-${String((count ?? 0) + 1).padStart(4, '0')}`

      const { error } = await supabase.from('vendas').update({
        numero: novoNumero,
        numero_pedido: venda.numero,
        cliente_id: clienteId || venda.cliente_id || null,
        status: 'PEDIDO'
      }).eq('id', id).eq('loja_id', lojaId)

      if (error) throw error
      navigate('/vendas')
    } catch (err) {
      alert("Erro ao registrar venda: " + err.message)
    } finally {
      setProcessando(false)
    }
  }

  const handleConfirmarPagamento = async () => {
    if (!payForm.conta_id) return alert('Selecione uma conta para receber o valor.')
    setProcessando(true)
    try {
      const subtotal = itens.reduce((a, i) => a + (i.preco_unitario * i.quantidade), 0)
      const novoTotal = subtotal - (parseFloat(payForm.desconto) || 0)

      // 1. Atualizar Venda
      const { error: vError } = await supabase.from('vendas').update({
        status: 'PAGO',
        forma_pagamento: payForm.forma,
        desconto: parseFloat(payForm.desconto) || 0,
        valor_total: novoTotal
      }).eq('id', id).eq('loja_id', lojaId)
      if (vError) throw vError

      // 2. Criar Lançamento Financeiro
      const { error: lError } = await supabase.from('lancamentos').insert({
        conta_id: payForm.conta_id,
        venda_id: id,
        descricao: `Venda ${venda.numero}`,
        valor: novoTotal,
        tipo: 'receita',
        categoria: 'Venda de Produto',
        data: new Date().toISOString().slice(0, 10),
        loja_id: lojaId
      })
      if (lError) throw lError

      // 3. Atualizar Saldo da Conta
      await supabase.rpc('atualizar_saldo_conta', { p_conta_id: payForm.conta_id })

      setVenda(prev => ({ ...prev, status: 'PAGO', forma_pagamento: payForm.forma, desconto: payForm.desconto, valor_total: novoTotal }))
      setShowPayModal(false)
    } catch (err) {
      alert("Erro ao processar pagamento: " + err.message)
    } finally {
      setProcessando(false)
    }
  }

  const updateStatus = async (novoStatus) => {
    if (venda.status === novoStatus) return
    const { error } = await supabase.from('vendas').update({ status: novoStatus }).eq('id', id).eq('loja_id', lojaId)
    if (error) alert(error.message)
    else setVenda(prev => ({ ...prev, status: novoStatus }))
  }

  if (loading) return <div className="p-10 text-center text-slate-400 animate-pulse font-black uppercase tracking-widest text-xs">Carregando detalhes...</div>
  if (!venda) return <div className="p-10 text-center text-rose-500 font-bold">Venda não encontrada ou erro na conexão.</div>

  const subtotal = itens.reduce((a, i) => a + (i.preco_unitario * i.quantidade), 0)
  const isPedido = venda.status === 'AGUARDANDO'

  const clientesFiltrados = clientes.filter(c =>
    c.nome.toLowerCase().includes(buscaCliente.toLowerCase()) ||
    (c.telefone || '').includes(buscaCliente)
  ).slice(0, 6)

  return (
    <div className="max-w-2xl pb-10">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 text-slate-500 hover:text-blue-600 transition-all">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2 tracking-tighter">
            {venda.numero}
            {isPedido && <span className="bg-blue-600 text-white text-[9px] px-2 py-0.5 rounded-md uppercase tracking-wider font-black">SITE</span>}
          </h1>
          <div className="flex items-center gap-3 mt-0.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{fmtData(venda.data)}</p>
            {venda.numero_pedido && <p className="text-[9px] text-slate-300 font-black uppercase tracking-tighter bg-slate-50 px-1.5 py-0.5 rounded">Ref: {venda.numero_pedido}</p>}
          </div>
        </div>
        <StatusBadge status={venda.status} />
      </div>

      <div className="space-y-4">
        {/* Cliente Card */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Informações do Cliente</p>
          {venda.clientes ? (
            <div className="flex items-center gap-4">
               <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Users size={24}/></div>
               <div>
                  <p className="font-black text-slate-900 leading-none">{venda.clientes.nome}</p>
                  {venda.clientes.telefone && <p className="text-xs font-bold text-slate-500 mt-1">{venda.clientes.telefone}</p>}
               </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
               <p className="text-[10px] font-bold text-slate-500 italic uppercase">Extraído das observações do site:</p>
               <p className="text-sm font-medium text-slate-600 mt-1">{venda.observacoes?.split('|')[0]?.replace('[SITE] Cliente:', '') || 'N/A'}</p>
            </div>
          )}
        </div>

        {/* Itens Card */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Itens Selecionados</p>
          <div className="space-y-3">
            {itens.map((item, i) => (
              <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-50 last:border-0">
                {item.imagem_url ? (
                  <img src={item.imagem_url} alt="" className="w-12 h-12 rounded-xl object-cover bg-slate-50 border border-slate-100" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-200 border border-slate-100">
                    <ShoppingBag size={18} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-slate-900 truncate">
                    {item.nome_produto}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
                    {item.tamanho} {item.cor && `· ${item.cor}`} · {item.quantidade}x {fmt(item.preco_unitario)}
                  </p>
                </div>
                <p className="font-black text-slate-900 text-sm">{fmt(item.preco_unitario * item.quantidade)}</p>
              </div>
            ))}
          </div>
          
          <div className="mt-6 pt-4 border-t-2 border-slate-50 space-y-2">
            {venda.desconto > 0 && (
              <div className="flex justify-between items-center text-xs font-bold uppercase tracking-tighter">
                <span className="text-slate-400 text-[10px]">Desconto aplicado</span>
                <span className="text-rose-500">- {fmt(venda.desconto)}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Líquido</span>
              <span className="text-2xl font-black text-blue-600 tracking-tighter">{fmt(venda.valor_total)}</span>
            </div>
          </div>
        </div>

        {/* Gestão Card */}
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Gerenciamento Operacional</p>
          <div className="flex flex-wrap gap-2">
            {!isPedido && ['PEDIDO', 'ENVIADO', 'ENTREGUE', 'PENDENTE', 'PAGO'].map(s => (
              <button 
                key={s} 
                onClick={() => updateStatus(s)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${
                  venda.status === s 
                    ? 'bg-slate-900 text-white border-slate-900 shadow-lg scale-105 ring-4 ring-slate-900/10' 
                    : 'bg-white text-slate-400 border-slate-100 hover:border-slate-300'
                }`}
              >
                {s}
              </button>
            ))}
            {isPedido && <div className="w-full p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-center gap-3">
               <AlertTriangle size={18} className="text-blue-500" />
               <p className="text-[11px] font-bold text-blue-700 leading-tight">Este pedido veio do site. Registre a venda real para liberar o rastreamento e pagamento.</p>
            </div>}
          </div>
        </div>

        {/* Actions Section */}
        <div className="flex flex-col gap-3 pt-4">
          {isPedido && (
            <button onClick={() => setShowConfirmModal(true)}
              className="w-full flex items-center justify-center gap-2 px-4 py-4 bg-blue-600 text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 active:scale-95">
              <CheckCircle2 size={18} /> Registrar Venda Real
            </button>
          )}

          {!isPedido && venda.status !== 'PAGO' && venda.status !== 'CANCELADO' && (
            <button onClick={() => setShowPayModal(true)}
              className="w-full flex items-center justify-center gap-2 px-4 py-4 bg-emerald-600 text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/20 active:scale-95">
              <DollarSign size={18} /> Registrar Pagamento
            </button>
          )}
          
          <div className="flex gap-3">
            <button onClick={handleRecibo}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
              <FileText size={16} /> Recibo PDF
            </button>
            <button onClick={handleCancelar}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white border-2 border-slate-100 text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-50 hover:border-rose-100 hover:text-rose-500 transition-all">
              <RotateCcw size={16} /> Estornar
            </button>
          </div>

          <button onClick={handleExcluir}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-slate-300 hover:text-rose-600 rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] transition-all mt-4 border border-transparent hover:border-rose-50 hover:bg-rose-50/30">
            <Trash2 size={14} /> Excluir Registro Permanente
          </button>
        </div>
      </div>

      {/* Modais */}
      {showConfirmModal && (
        <Modal title="Confirmar Pedido" onClose={() => setShowConfirmModal(false)}>
          <div className="space-y-5">
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
               <p className="text-xs font-bold text-blue-700 leading-relaxed">Você está transformando o pedido do site <b>{venda.numero}</b> em uma venda oficial. Isso permitirá associar um cliente do banco e gerenciar o financeiro.</p>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-widest">Vincular Cliente (Histórico)</label>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={buscaCliente} onChange={e => setBuscaCliente(e.target.value)} placeholder="Pesquisar por nome..." className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {buscaCliente && clientesFiltrados.length > 0 && (
                <div className="mt-2 bg-white border border-slate-100 rounded-xl shadow-2xl overflow-hidden max-h-40 overflow-y-auto">
                  {clientesFiltrados.map(c => (
                    <button key={c.id} onClick={() => { setClienteId(c.id); setBuscaCliente(c.nome) }} className={`w-full px-4 py-2.5 text-left text-xs hover:bg-slate-50 border-b border-slate-50 last:border-0 ${clienteId === c.id ? 'bg-blue-50' : ''}`}><p className="font-black text-slate-900">{c.nome}</p></button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowConfirmModal(false)} className="flex-1 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Voltar</button>
              <button onClick={handleRegistrarVenda} disabled={processando} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-600/20">Confirmar Venda</button>
            </div>
          </div>
        </Modal>
      )}

      {showPayModal && (
        <Modal title="Receber Pagamento" onClose={() => setShowPayModal(false)}>
          <div className="space-y-6">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-center">
              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Total da Venda</p>
              <p className="text-3xl font-black text-emerald-700">{fmt(subtotal - (parseFloat(payForm.desconto) || 0))}</p>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-widest">Conta de Destino</label>
              <select className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" value={payForm.conta_id} onChange={e => setPayForm({...payForm, conta_id: e.target.value})}>
                <option value="">Selecione a conta bancária...</option>
                {contas.map(c => <option key={c.id} value={c.id}>{c.nome} (Saldo: {fmt(c.saldo)})</option>)}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-widest">Forma de Pagamento</label>
              <div className="grid grid-cols-2 gap-2">
                {FORMAS_PAGAMENTO.map(f => (
                  <button key={f} onClick={() => setPayForm({...payForm, forma: f})} className={`py-3 rounded-xl text-[10px] font-black uppercase border-2 transition-all ${payForm.forma === f ? 'bg-slate-900 text-white border-slate-900 shadow-md' : 'bg-white text-slate-400 border-slate-100'}`}>{f}</button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 tracking-widest">Desconto Concedido (R$)</label>
              <input type="number" step="0.01" className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono" value={payForm.desconto} onChange={e => setPayForm({...payForm, desconto: e.target.value})} placeholder="0.00" />
            </div>

            <div className="flex gap-3 pt-4">
              <button onClick={() => setShowPayModal(false)} className="flex-1 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Cancelar</button>
              <button onClick={handleConfirmarPagamento} disabled={processando || !payForm.conta_id} className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-xl shadow-emerald-600/20 flex items-center justify-center gap-2">
                <DollarSign size={16} /> {processando ? 'Processando...' : 'Confirmar Recebimento'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
