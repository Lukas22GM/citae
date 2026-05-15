import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'

export function useContas() {
  const { lojaId } = useAuth()
  const [contas, setContas] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!lojaId || lojaId.length < 30) return
    setLoading(true)
    const { data } = await supabase.from('contas').select('*').eq('loja_id', lojaId).eq('ativo', true).order('nome')
    setContas(data ?? [])
    setLoading(false)
  }, [lojaId])

  useEffect(() => { fetch() }, [fetch])

  const salvar = async (c) => {
    const campos = { 
      nome: c.nome, 
      tipo: c.tipo || 'outro', 
      saldo_inicial: parseFloat(c.saldo_inicial) || 0, 
      ativo: true,
      loja_id: lojaId
    }
    if (c.id) {
      const { error } = await supabase.from('contas').update({ nome: campos.nome, tipo: campos.tipo, loja_id: lojaId }).eq('id', c.id).eq('loja_id', lojaId)
      if (error) throw error
    } else {
      const { error } = await supabase.from('contas').insert({ ...campos, saldo: campos.saldo_inicial })
      if (error) throw error
    }
    await fetch()
  }

  const arquivar = async (id) => {
    await supabase.from('contas').update({ ativo: false }).eq('id', id).eq('loja_id', lojaId)
    await fetch()
  }

  return { contas, loading, salvar, arquivar, refetch: fetch }
}
