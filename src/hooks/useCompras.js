import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useCompras() {
  const { lojaId } = useAuth()
  const [compras, setCompras] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!lojaId) return
    setLoading(true)
    const { data } = await supabase
      .from('compras')
      .select('*, fornecedores(nome), compra_itens(*, variacoes:produto_variacoes(*, produtos(nome)))')
      .eq('loja_id', lojaId)
      .order('id', { ascending: false })
    setCompras(data ?? [])
    setLoading(false)
  }, [lojaId])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (compra, itens, financeiro = null) => {
    // 1. Gerar número de compra se não houver
    if (!compra.numero) {
      const { count } = await supabase.from('compras').select('*', { count: 'exact', head: true }).eq('loja_id', lojaId)
      compra.numero = `C-${String((count ?? 0) + 1).padStart(4, '0')}`
    }


    const campos = {
      numero: compra.numero,
      fornecedor_id: compra.fornecedor_id,
      data: compra.data || new Date().toISOString().slice(0, 10),
      valor_total: parseFloat(compra.valor_total),
      status: compra.status || 'RECEBIDO',
      loja_id: lojaId
    }

    let compraId = compra.id
    if (compra.id) {
      const { error } = await supabase.from('compras').update(campos).eq('id', compra.id).eq('loja_id', lojaId)
      if (error) throw error
    } else {
      const { data, error } = await supabase.from('compras').insert(campos).select().single()
      if (error) throw error
      compraId = data.id

      // 2. Inserir itens e incrementar estoque
      for (const item of itens) {
        await supabase.from('compra_itens').insert({
          compra_id: compraId,
          variacao_id: item.variacao_id,
          quantidade: item.quantidade,
          preco_custo: item.preco_custo,
          loja_id: lojaId
        })

        await supabase.rpc('incrementar_estoque', { p_variacao_id: item.variacao_id, p_qtd: item.quantidade })
      }

      // 3. Registrar no financeiro se solicitado
      if (financeiro && financeiro.conta_id) {
        await supabase.from('lancamentos').insert({
          conta_id: financeiro.conta_id,
          descricao: `Compra ${compra.numero} - ${compra.fornecedor_nome}`,
          valor: campos.valor_total,
          tipo: 'despesa',
          categoria: 'Compra de Mercadoria',
          data: campos.data,
          loja_id: lojaId
        })
        await supabase.rpc('atualizar_saldo_conta', { p_conta_id: financeiro.conta_id })
        await supabase.from('compras').update({ status: 'PAGO' }).eq('id', compraId).eq('loja_id', lojaId)
      }
    }

    await fetch()
    return compraId
  }

  const cancelar = async (id) => {
    // Busca itens para devolver estoque (subtrair o que entrou)
    const { data: itens } = await supabase.from('compra_itens').select('variacao_id, quantidade').eq('compra_id', id).eq('loja_id', lojaId)
    
    const { error } = await supabase.from('compras').update({ status: 'CANCELADO' }).eq('id', id).eq('loja_id', lojaId)
    if (error) throw error

    if (itens) {
      for (const item of itens) {
        await supabase.rpc('decrementar_estoque', { 
          p_variacao_id: item.variacao_id, 
          p_qtd: item.quantidade 
        })
      }
    }
    await fetch()
  }

  return { compras, loading, salvar, cancelar, refetch: fetch }
}
