import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useClientes() {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('clientes').select('*').order('nome')
    setClientes(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (c) => {
    const campos = { nome: c.nome, telefone: c.telefone || null, email: c.email || null, cpf_cnpj: c.cpf_cnpj || null }
    if (c.id) {
      const { error } = await supabase.from('clientes').update(campos).eq('id', c.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('clientes').insert(campos)
      if (error) throw error
    }
    await fetch()
  }

  const deletar = async (id) => {
    const { error } = await supabase.from('clientes').delete().eq('id', id)
    if (error) throw error
    await fetch()
  }

  return { clientes, loading, salvar, deletar, refetch: fetch }
}
