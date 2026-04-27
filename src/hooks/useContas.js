import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useContas() {
  const [contas, setContas] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('contas').select('*').eq('ativo', true).order('nome')
    setContas(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (c) => {
    const campos = { nome: c.nome, tipo: c.tipo || 'outro', saldo_inicial: parseFloat(c.saldo_inicial) || 0, ativo: true }
    if (c.id) {
      const { error } = await supabase.from('contas').update({ nome: campos.nome, tipo: campos.tipo }).eq('id', c.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('contas').insert({ ...campos, saldo: campos.saldo_inicial })
      if (error) throw error
    }
    await fetch()
  }

  const arquivar = async (id) => {
    await supabase.from('contas').update({ ativo: false }).eq('id', id)
    await fetch()
  }

  return { contas, loading, salvar, arquivar, refetch: fetch }
}
