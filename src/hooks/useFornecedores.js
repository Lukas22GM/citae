import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useFornecedores() {
  const { lojaId } = useAuth()
  const [fornecedores, setFornecedores] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!lojaId || lojaId.length < 30) return
    setLoading(true)
    const { data } = await supabase.from('fornecedores').select('*').eq('loja_id', lojaId).eq('ativo', true).order('nome')
    setFornecedores(data ?? [])
    setLoading(false)
  }, [lojaId])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (f) => {
    const campos = { 
      nome: f.nome, 
      contato: f.contato || null, 
      cnpj: f.cnpj || null, 
      ativo: true,
      loja_id: lojaId
    }
    if (f.id) {
      const { error } = await supabase.from('fornecedores').update(campos).eq('id', f.id).eq('loja_id', lojaId)
      if (error) throw error
    } else {
      const { error } = await supabase.from('fornecedores').insert(campos)
      if (error) throw error
    }
    await fetch()
  }

  const arquivar = async (id) => {
    await supabase.from('fornecedores').update({ ativo: false }).eq('id', id).eq('loja_id', lojaId)
    await fetch()
  }

  return { fornecedores, loading, salvar, arquivar, refetch: fetch }
}
