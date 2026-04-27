import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export const CATEGORIAS = ['Blusa', 'T-Shirt', 'Camisaria', 'Vestido', 'Saia', 'Calça', 'Short', 'Conjunto', 'Acessório', 'Outro']

export const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', '36', '38', '40', '42', '44', 'Único']

export function useProdutos() {
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('produtos')
      .select('*, produto_variacoes(*)')
      .eq('ativo', true)
      .order('nome')
    setProdutos(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (produto) => {
    const campos = {
      nome: produto.nome,
      categoria: produto.categoria || null,
      descricao: produto.descricao || null,
      preco_custo: produto.preco_custo ? parseFloat(produto.preco_custo) : null,
      preco_venda: parseFloat(produto.preco_venda),
      ativo: true,
    }

    let produtoId = produto.id
    if (produto.id) {
      const { error } = await supabase.from('produtos').update(campos).eq('id', produto.id)
      if (error) throw error
    } else {
      const { data, error } = await supabase.from('produtos').insert(campos).select().single()
      if (error) throw error
      produtoId = data.id
    }

    // Upsert variações
    if (produto.variacoes?.length) {
      for (const v of produto.variacoes) {
        if (v.id) {
          await supabase.from('produto_variacoes').update({
            quantidade: parseInt(v.quantidade) || 0,
            estoque_minimo: parseInt(v.estoque_minimo) || 2,
          }).eq('id', v.id)
        } else {
          await supabase.from('produto_variacoes').insert({
            produto_id: produtoId,
            tamanho: v.tamanho,
            cor: v.cor || null,
            quantidade: parseInt(v.quantidade) || 0,
            estoque_minimo: parseInt(v.estoque_minimo) || 2,
          })
        }
      }
    }

    await fetch()
  }

  const deletarVariacao = async (id) => {
    await supabase.from('produto_variacoes').delete().eq('id', id)
    await fetch()
  }

  const arquivar = async (id) => {
    await supabase.from('produtos').update({ ativo: false }).eq('id', id)
    await fetch()
  }

  return { produtos, loading, salvar, arquivar, deletarVariacao, refetch: fetch }
}
