import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useClientes() {
  const { lojaId } = useAuth()
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!lojaId || lojaId.length < 30) return
    setLoading(true)
    const { data } = await supabase.from('clientes').select('*').eq('loja_id', lojaId).order('nome')
    setClientes(data ?? [])
    setLoading(false)
  }, [lojaId])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (c) => {
    const campos = { 
      nome: c.nome, 
      telefone: c.telefone || null, 
      email: c.email || null, 
      cpf_cnpj: c.cpf_cnpj || null,
      loja_id: lojaId 
    }
    if (c.id) {
      const { error } = await supabase.from('clientes').update(campos).eq('id', c.id).eq('loja_id', lojaId)
      if (error) throw error
    } else {
      const { error } = await supabase.from('clientes').insert(campos)
      if (error) throw error
    }
    await fetch()
  }

  const deletar = async (id) => {
    const { error } = await supabase.from('clientes').delete().eq('id', id).eq('loja_id', lojaId)
    if (error) throw error
    await fetch()
  }

  return { clientes, loading, salvar, deletar, refetch: fetch }
}
