import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export const STATUS_VENDA = ['Paga', 'Pendente', 'Cancelada', 'Troca']

async function gerarNumeroVenda() {
  const { count } = await supabase.from('vendas').select('*', { count: 'exact', head: true })
  return `V-${String((count ?? 0) + 1).padStart(4, '0')}`
}

export function useVendas(filtros = {}) {
  const [vendas, setVendas] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    let q = supabase
      .from('vendas')
      .select('*, clientes(id, nome, telefone)')
      .order('id', { ascending: false })

    if (filtros.dataInicio) q = q.gte('data', filtros.dataInicio)
    if (filtros.dataFim)    q = q.lte('data', filtros.dataFim)
    if (filtros.status)     q = q.eq('status', filtros.status)

    const { data } = await q
    setVendas(data ?? [])
    setLoading(false)
  }, [filtros.dataInicio, filtros.dataFim, filtros.status])

  useEffect(() => { fetch() }, [fetch])

  const novaVenda = async () => ({ numero: await gerarNumeroVenda() })

  const salvar = async (venda, itens) => {
    const campos = {
      numero: venda.numero,
      cliente_id: venda.cliente_id || null,
      data: venda.data || new Date().toISOString().slice(0, 10),
      forma_pagamento: venda.forma_pagamento || null,
      desconto: parseFloat(venda.desconto) || 0,
      valor_total: parseFloat(venda.valor_total),
      status: venda.status || 'Paga',
      observacoes: venda.observacoes || null,
    }

    let vendaId = venda.id
    if (venda.id) {
      const { error } = await supabase.from('vendas').update(campos).eq('id', venda.id)
      if (error) throw error
    } else {
      const { data, error } = await supabase.from('vendas').insert(campos).select().single()
      if (error) throw error
      vendaId = data.id

      // Inserir itens e baixar estoque
      for (const item of itens) {
        await supabase.from('venda_itens').insert({
          venda_id: vendaId,
          variacao_id: item.variacao_id || null,
          nome_produto: item.nome_produto,
          tamanho: item.tamanho || null,
          cor: item.cor || null,
          quantidade: item.quantidade,
          preco_unitario: item.preco_unitario,
        })
        if (item.variacao_id) {
          await supabase.rpc('decrementar_estoque', { p_variacao_id: item.variacao_id, p_qtd: item.quantidade })
            .catch(() => null)
        }
      }
    }

    await fetch()
    return vendaId
  }

  const cancelar = async (id) => {
    await supabase.from('vendas').update({ status: 'Cancelada' }).eq('id', id)
    await fetch()
  }

  return { vendas, loading, novaVenda, salvar, cancelar, refetch: fetch }
}
