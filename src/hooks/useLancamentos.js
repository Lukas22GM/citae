import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export const CATEGORIAS_ENTRADA = ['Venda', 'Troca', 'Outros Recebimentos']
export const CATEGORIAS_SAIDA = ['Compra de Mercadoria', 'Frete', 'Embalagem', 'Despesa Fixa', 'Despesa Variável', 'Marketing', 'Impostos', 'Outros']

export function useLancamentos(filtros = {}) {
  const { lojaId } = useAuth()
  const [lancamentos, setLancamentos] = useState([])
  const [loading, setLoading] = useState(true)
  const [totais, setTotais] = useState({ entradas: 0, saidas: 0 })

  const fetch = useCallback(async () => {
    if (!lojaId || lojaId.length < 30) return
    setLoading(true)
    let q = supabase
      .from('lancamentos')
      .select('*, contas(id, nome), vendas(numero)')
      .eq('loja_id', lojaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })

    if (filtros.dataInicio) q = q.gte('data', filtros.dataInicio)
    if (filtros.dataFim)    q = q.lte('data', filtros.dataFim)
    if (filtros.tipo)       q = q.eq('tipo', filtros.tipo)
    if (filtros.conta_id)   q = q.eq('conta_id', filtros.conta_id)

    const { data } = await q
    const lista = data ?? []
    setLancamentos(lista)
    setTotais({
      entradas: lista.filter(l => l.tipo === 'entrada').reduce((a, l) => a + Number(l.valor), 0),
      saidas: lista.filter(l => l.tipo === 'saida').reduce((a, l) => a + Number(l.valor), 0),
    })
    setLoading(false)
  }, [lojaId, filtros.dataInicio, filtros.dataFim, filtros.tipo, filtros.conta_id])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (l) => {
    const campos = {
      descricao: l.descricao, tipo: l.tipo, valor: parseFloat(l.valor),
      data: l.data, conta_id: l.conta_id || null, venda_id: l.venda_id || null,
      categoria: l.categoria || null, forma_pagamento: l.forma_pagamento || null,
      loja_id: lojaId
    }
    if (l.id) {
      const { error } = await supabase.from('lancamentos').update(campos).eq('id', l.id).eq('loja_id', lojaId)
      if (error) throw error
    } else {
      const { error } = await supabase.from('lancamentos').insert(campos)
      if (error) throw error
    }
    await fetch()
  }

  const deletar = async (id) => {
    const { error } = await supabase.from('lancamentos').delete().eq('id', id).eq('loja_id', lojaId)
    if (error) throw error
    await fetch()
  }

  return { lancamentos, loading, totais, salvar, deletar }
}
