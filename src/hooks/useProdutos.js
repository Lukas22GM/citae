import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export const CATEGORIAS = ['Blusa', 'T-Shirt', 'Camisaria', 'Vestido', 'Saia', 'Calça', 'Short', 'Conjunto', 'Acessório', 'Outro']

export const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', '36', '38', '40', '42', '44', 'Único']

export function useProdutos() {
  const { lojaId } = useAuth()
  const [produtos, setProdutos] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!lojaId) {
      console.warn("useProdutos: lojaId is missing")
      return
    }
    
    setLoading(true)
    console.log("useProdutos: fetching for lojaId:", lojaId)
    
    const { data, error } = await supabase
      .from('produtos')
      .select('*, produto_variacoes(*)')
      .eq('loja_id', lojaId)
      .eq('ativo', true)
      .order('nome')
    
    if (error) {
      console.error("useProdutos: fetch error:", error)
    }
    
    console.log(`useProdutos: ${data?.length || 0} produtos encontrados`)
    setProdutos(data ?? [])
    setLoading(false)
  }, [lojaId])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (produto, imagemFile = null) => {
    let imagem_url = produto.imagem_url || null

    if (imagemFile) {
      const fileExt = imagemFile.name.split('.').pop()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `produtos/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('produtos')
        .upload(filePath, imagemFile)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('produtos')
        .getPublicUrl(filePath)
      
      imagem_url = publicUrl
    }

    const campos = {
      nome: produto.nome,
      categoria: produto.categoria || null,
      descricao: produto.descricao || null,
      preco_custo: produto.preco_custo ? parseFloat(produto.preco_custo) : null,
      preco_venda: parseFloat(produto.preco_venda),
      imagem_url,
      ativo: true,
      loja_id: lojaId
    }

    let produtoId = produto.id
    if (produto.id) {
      const { error } = await supabase.from('produtos').update(campos).eq('id', produto.id).eq('loja_id', lojaId)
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
            loja_id: lojaId
          }).eq('id', v.id).eq('loja_id', lojaId)
        } else {
          await supabase.from('produto_variacoes').insert({
            produto_id: produtoId,
            tamanho: v.tamanho,
            cor: v.cor || null,
            quantidade: parseInt(v.quantidade) || 0,
            estoque_minimo: parseInt(v.estoque_minimo) || 2,
            loja_id: lojaId
          })
        }
      }
    }

    await fetch()
  }

  const deletarVariacao = async (id) => {
    await supabase.from('produto_variacoes').delete().eq('id', id).eq('loja_id', lojaId)
    await fetch()
  }

  const arquivar = async (id) => {
    await supabase.from('produtos').update({ ativo: false }).eq('id', id).eq('loja_id', lojaId)
    await fetch()
  }

  return { produtos, loading, salvar, arquivar, deletarVariacao, refetch: fetch }
}
