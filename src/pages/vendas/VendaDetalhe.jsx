import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, FileText, RotateCcw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useVendas } from '../../hooks/useVendas'
import StatusBadge from '../../components/StatusBadge'
import { downloadRecibo } from '../../components/ReciboPdf'

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

export default function VendaDetalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { cancelar } = useVendas()
  const [venda, setVenda] = useState(null)
  const [itens, setItens] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: v }, { data: i }] = await Promise.all([
        supabase.from('vendas').select('*, clientes(id, nome, telefone, email)').eq('id', id).single(),
        supabase.from('venda_itens').select('*').eq('venda_id', id).order('id'),
      ])
      setVenda(v)
      setItens(i ?? [])
      setLoading(false)
    }
    load()
  }, [id])

  const handleCancelar = async () => {
    if (!confirm('Cancelar esta venda?')) return
    await cancelar(id)
    navigate('/vendas')
  }

  const handleRecibo = () => {
    if (venda) downloadRecibo(venda, itens, venda.clientes)
  }

  if (loading) return <p className="text-[#9E786B] text-sm">Carregando...</p>
  if (!venda) return <p className="text-red-500 text-sm">Venda não encontrada.</p>

  const subtotal = itens.reduce((a, i) => a + (i.preco_unitario * i.quantidade), 0)
  const desconto = parseFloat(venda.desconto) || 0

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/vendas" className="text-[#9E786B] hover:text-[#763F21]"><ArrowLeft size={20} /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-[#423936]" style={{ fontFamily: 'Playfair Display, serif' }}>
            {venda.numero}
          </h1>
          <p className="text-xs text-[#9E786B]">{fmtData(venda.data)}</p>
        </div>
        <StatusBadge status={venda.status} />
      </div>

      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-[#9E786B] uppercase tracking-wide font-medium mb-3">Cliente</p>
          {venda.clientes ? (
            <div>
              <p className="font-medium text-[#423936]">{venda.clientes.nome}</p>
              {venda.clientes.telefone && <p className="text-sm text-[#9E786B]">{venda.clientes.telefone}</p>}
            </div>
          ) : (
            <p className="text-[#9E786B] text-sm">Consumidor Final</p>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-[#9E786B] uppercase tracking-wide font-medium mb-3">Itens</p>
          <div className="space-y-2">
            {itens.map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-[#E9E5E1] last:border-0">
                <div>
                  <p className="text-sm font-medium text-[#423936]">
                    {item.nome_produto}
                    {item.tamanho && <span className="text-[#9E786B]"> · {item.tamanho}</span>}
                    {item.cor && <span className="text-[#9E786B]"> · {item.cor}</span>}
                  </p>
                  <p className="text-xs text-[#9E786B]">{item.quantidade}x {fmt(item.preco_unitario)}</p>
                </div>
                <p className="font-medium text-[#423936]">{fmt(item.preco_unitario * item.quantidade)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1 text-sm">
            {desconto > 0 && (
              <>
                <div className="flex justify-between text-[#9E786B]">
                  <span>Subtotal</span><span>{fmt(subtotal)}</span>
                </div>
                <div className="flex justify-between text-red-500">
                  <span>Desconto</span><span>- {fmt(desconto)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between font-bold text-[#423936] text-base border-t border-[#E9E5E1] pt-2 mt-2">
              <span>Total</span><span className="text-[#763F21]">{fmt(venda.valor_total)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-xs text-[#9E786B] uppercase tracking-wide font-medium mb-3">Pagamento</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {venda.forma_pagamento && (
              <div>
                <p className="text-[#9E786B] text-xs">Forma</p>
                <p className="font-medium text-[#423936]">{venda.forma_pagamento}</p>
              </div>
            )}
            <div>
              <p className="text-[#9E786B] text-xs">Status</p>
              <p className="font-medium text-[#423936]">{venda.status}</p>
            </div>
          </div>
          {venda.observacoes && (
            <div className="mt-3 pt-3 border-t border-[#E9E5E1]">
              <p className="text-[#9E786B] text-xs mb-1">Observações</p>
              <p className="text-sm text-[#423936]">{venda.observacoes}</p>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={handleRecibo}
            className="flex items-center gap-2 px-4 py-2 bg-[#763F21] text-white rounded-lg text-sm hover:bg-[#423936]">
            <FileText size={15} /> Baixar Recibo
          </button>
          {venda.status !== 'Cancelada' && (
            <button onClick={handleCancelar}
              className="flex items-center gap-2 px-4 py-2 border border-[#C6AA91] text-[#9E786B] rounded-lg text-sm hover:bg-red-50 hover:border-red-300 hover:text-red-600">
              <RotateCcw size={15} /> Cancelar Venda
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
