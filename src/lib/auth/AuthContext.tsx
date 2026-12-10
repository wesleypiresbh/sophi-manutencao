import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../supabase/client'

export type Role = 'admin' | 'oficina' | 'agencia'
export type Profile = {
  id: string
  nome: string
  email: string | null
  role: Role
  ativo: boolean
  must_change_password: boolean // <-- NOVO CAMPO
}

type Ctx = {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  signIn: (email: string, senha: string) => Promise<{ error: string | null }>
  signUp: (nome: string, email: string, senha: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthCtx = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  async function carregarProfile(uid: string) {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).single()
    if (error) { console.error(error); setProfile(null); return }
    setProfile(data as Profile)
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session?.user) await carregarProfile(data.session.user.id)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, s) => {
      setSession(s)
      if (s?.user) await carregarProfile(s.user.id)
      else setProfile(null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function signIn(email: string, senha: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    return { error: error?.message ?? null }
  }
  async function signUp(nome: string, email: string, senha: string) {
    const { error } = await supabase.auth.signUp({
      email, password: senha, options: { data: { nome } }
    })
    return { error: error?.message ?? null }
  }
  async function signOut() { await supabase.auth.signOut() }
  async function refreshProfile() {
    if (session?.user) await carregarProfile(session.user.id)
  }

  return (
    <AuthCtx.Provider value={{
      session, user: session?.user ?? null, profile, loading,
      signIn, signUp, signOut, refreshProfile
    }}>
      {children}
    </AuthCtx.Provider>
  )
}

export function useAuth() {
  const c = useContext(AuthCtx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}
