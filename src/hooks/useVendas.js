import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export const STATUS_VENDA = ['PEDIDO', 'ENVIADO', 'ENTREGUE', 'PENDENTE', 'PAGO', 'CANCELADO']

async function gerarNumeroVenda(lojaId) {
  const { count } = await supabase.from('vendas').select('*', { count: 'exact', head: true }).eq('loja_id', lojaId)
  return `V-${String((count ?? 0) + 1).padStart(4, '0')}`
}

export function useVendas(filtros = {}) {
  const { lojaId } = useAuth()
  const [vendas, setVendas] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!lojaId) return
    setLoading(true)
    let q = supabase
      .from('vendas')
      .select('*, clientes(id, nome, telefone)')
      .eq('loja_id', lojaId)
      .order('id', { ascending: false })

    if (filtros.dataInicio) q = q.gte('data', filtros.dataInicio)
    if (filtros.dataFim)    q = q.lte('data', filtros.dataFim)
    if (filtros.status)     q = q.eq('status', filtros.status)

    const { data } = await q
    setVendas(data ?? [])
    setLoading(false)
  }, [filtros.dataInicio, filtros.dataFim, filtros.status, lojaId])

  useEffect(() => { fetch() }, [fetch])

  const novaVenda = async () => ({ numero: await gerarNumeroVenda(lojaId) })

  const salvar = async (venda, itens) => {
    if (!lojaId) throw new Error('Loja não identificada.')

    const campos = {
      loja_id: lojaId,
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
      const { error } = await supabase.from('vendas').update(campos).eq('id', venda.id).eq('loja_id', lojaId)
      if (error) throw error
    } else {
      const { data, error } = await supabase.from('vendas').insert(campos).select().single()
      if (error) throw error
      vendaId = data.id

      // Inserir itens e baixar estoque
      for (const item of itens) {
        await supabase.from('venda_itens').insert({
          loja_id: lojaId,
          venda_id: vendaId,
          variacao_id: item.variacao_id || null,
          nome_produto: item.nome_produto,
          tamanho: item.tamanho || null,
          cor: item.cor || null,
          quantidade: item.quantidade,
          preco_unitario: item.preco_unitario,
          imagem_url: item.imagem_url || null,
        })
        
        // Baixa estoque
        if (item.variacao_id && venda.status !== 'CANCELADO') {
          const { error: rpcError } = await supabase.rpc('decrementar_estoque', { 
            p_variacao_id: item.variacao_id, 
            p_qtd: item.quantidade 
          })
          if (rpcError) console.error("Erro ao baixar estoque:", rpcError)
        }
      }
    }

    await fetch()
    return vendaId
  }

  const cancelar = async (id) => {
    // 1. Buscar itens para devolver ao estoque
    const { data: itens } = await supabase.from('venda_itens').select('variacao_id, quantidade').eq('venda_id', id).eq('loja_id', lojaId)
    
    // 2. Atualizar status para Cancelada
    const { error } = await supabase.from('vendas').update({ status: 'CANCELADO' }).eq('id', id).eq('loja_id', lojaId)
    if (error) throw error

    // 3. Devolver estoque se houver variacao_id
    if (itens) {
      for (const item of itens) {
        if (item.variacao_id) {
          const { error: rpcError } = await supabase.rpc('incrementar_estoque', { 
            p_variacao_id: item.variacao_id, 
            p_qtd: item.quantidade 
          })
          if (rpcError) console.error("Erro ao devolver estoque:", rpcError)
        }
      }
    }

    await fetch()
  }

  const excluir = async (id) => {
    // 1. Deletar itens primeiro (caso não tenha cascade no banco)
    await supabase.from('venda_itens').delete().eq('venda_id', id).eq('loja_id', lojaId)
    // 2. Deletar a venda
    const { error } = await supabase.from('vendas').delete().eq('id', id).eq('loja_id', lojaId)
    if (error) throw error
    await fetch()
  }

  return { vendas, loading, novaVenda, salvar, cancelar, excluir, refetch: fetch }
}
