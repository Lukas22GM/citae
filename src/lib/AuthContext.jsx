import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [userLoja, setUserLoja] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchUserLoja = async (userId) => {
    try {
      const { data: perfil, error: pError } = await supabase
        .from('perfis')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (pError) throw pError

      if (perfil && perfil.loja_id) {
        const { data: loja, error: lError } = await supabase
          .from('lojas')
          .select('*')
          .eq('id', perfil.loja_id)
          .maybeSingle()

        if (lError) throw lError

        if (loja) {
          console.log("AuthContext: Loja identificada:", loja.nome, "ID:", loja.id)
          setUserLoja({ ...perfil, lojas: loja })
        } else {
          console.warn("AuthContext: Perfil tem loja_id mas loja não existe:", perfil.loja_id)
          setUserLoja(perfil)
        }
      } else {
        setUserLoja(null)
      }
    } catch (err) {
      console.error('Erro na carga da loja:', err.message)
      setUserLoja(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Pegar sessão inicial
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s)
      if (s?.user) {
        fetchUserLoja(s.user.id)
      } else {
        setLoading(false)
      }
    })

    // Ouvir mudanças na autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      if (s?.user) {
        setLoading(true)
        fetchUserLoja(s.user.id)
      } else {
        setUserLoja(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password })
  const signOut = () => {
    setUserLoja(null)
    return supabase.auth.signOut()
  }

  const value = {
    session,
    user: session?.user,
    lojaId: userLoja?.loja_id,
    loja: userLoja?.lojas,
    perfil: userLoja,
    signIn,
    signOut,
    loading
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
