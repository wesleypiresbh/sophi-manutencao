import { useEffect, useState, FormEvent } from 'react'
import { createClient } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase/client'
import { useAuth } from '../lib/auth/AuthContext'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card from '../components/ui/Card'
import { brData } from '../lib/utils'

type UserProfile = {
  id: string
  nome: string
  email: string | null
  role: string
  ativo: boolean
  must_change_password: boolean
  created_at: string
}

export default function Usuarios() {
  const { profile: meuPerfil, refreshProfile } = useAuth()
  const [lista, setLista] = useState<UserProfile[]>([])
  const [carregando, setCarregando] = useState(true)
  const [atualizandoId, setAtualizandoId] = useState<string | null>(null)

  const [modalAberto, setModalAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [role, setRole] = useState('agencia')
  const [criando, setCriando] = useState(false)

  async function carregar() {
    setCarregando(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('nome')
    
    if (error) alert('Erro ao carregar usuários: ' + error.message)
    else setLista(data as UserProfile[] || [])
    
    setCarregando(false)
  }

  useEffect(() => { carregar() }, [])

  async function criarUsuario(e: FormEvent) {
    e.preventDefault()
    setCriando(true)

    // 1. Verifica PREVIAMENTE se o e-mail já existe na tabela profiles
    const { data: existe } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle()

    if (existe) {
      setCriando(false)
      return alert('Erro: Este e-mail já está cadastrado no sistema.')
    }

    // 2. Instância temporária para criar o usuário sem deslogar o Admin
    const tempClient = createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
    )

    const { data, error } = await tempClient.auth.signUp({
      email: email.toLowerCase().trim(),
      password: senha,
      options: { data: { nome } }
    })

    if (error) {
      setCriando(false)
      return alert('Erro ao criar usuário: ' + error.message)
    }

    // 3. O Supabase retorna identities vazio se o e-mail já existe no Auth 
    // (mesmo que a tabela profiles não tenha encontrado antes).
    if (!data.user || (data.user.identities && data.user.identities.length === 0)) {
      setCriando(false)
      return alert('Erro: Este e-mail já está em uso no sistema de autenticação.')
    }

    // 4. Atualiza o cargo e a flag de troca de senha
    await supabase.from('profiles').update({ 
      role, 
      must_change_password: true 
    }).eq('id', data.user.id)

    setCriando(false)
    setModalAberto(false)
    setNome(''); setEmail(''); setSenha(''); setRole('agencia')
    carregar()
    alert('Usuário criado com sucesso!')
  }

  async function mudarRole(id: string, novoRole: string) {
    if (id === meuPerfil?.id) return alert('Você não pode alterar seu próprio papel.')
    setAtualizandoId(id)
    const { error } = await supabase.from('profiles').update({ role: novoRole }).eq('id', id)
    if (error) alert('Erro: ' + error.message)
    else { await carregar(); refreshProfile() }
    setAtualizandoId(null)
  }

  async function alternarStatus(id: string, ativoAtual: boolean) {
    if (id === meuPerfil?.id) return alert('Você não pode desativar sua própria conta.')
    if (!confirm(`Deseja ${ativoAtual ? 'bloquear' : 'liberar'} o acesso?`)) return
    setAtualizandoId(id)
    const { error } = await supabase.from('profiles').update({ ativo: !ativoAtual }).eq('id', id)
    if (error) alert('Erro: ' + error.message)
    else await carregar()
    setAtualizandoId(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Usuários do Sistema</h1>
          <p className="text-slate-500 text-sm">Gerencie acessos e permissões</p>
        </div>
        <Button onClick={() => setModalAberto(true)}>+ Novo Usuário</Button>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="p-4 font-semibold">Nome / E-mail</th>
                <th className="p-4 font-semibold">Cadastro</th>
                <th className="p-4 font-semibold">Nível de Acesso</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {carregando && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Carregando...</td></tr>}
              
              {!carregando && lista.map(u => {
                const isMe = u.id === meuPerfil?.id

                return (
                  <tr key={u.id} className={`hover:bg-slate-50 ${isMe ? 'bg-blue-50/30' : ''}`}>
                    <td className="p-4">
                      <div className="font-medium flex items-center gap-2">
                        {u.nome}
                        {isMe && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold uppercase">Você</span>}
                        {u.must_change_password && <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-bold uppercase" title="Ainda não alterou a senha inicial">Senha Temp</span>}
                      </div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="p-4 text-slate-600">{brData(u.created_at.split('T')[0])}</td>
                    <td className="p-4">
                      <select 
                        className="px-3 py-1.5 border border-slate-200 rounded-md text-sm bg-white font-medium focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50 disabled:bg-slate-50"
                        value={u.role}
                        disabled={isMe || atualizandoId === u.id}
                        onChange={(e) => mudarRole(u.id, e.target.value)}
                      >
                        <option value="agencia">Agência (Consulta)</option>
                        <option value="oficina">Oficina (Operação)</option>
                        <option value="admin">Administrador (Total)</option>
                      </select>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${u.ativo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.ativo ? 'ATIVO' : 'BLOQUEADO'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Button 
                        variant={u.ativo ? 'danger' : 'secondary'} 
                        className="px-3 py-1 text-xs"
                        disabled={isMe || atualizandoId === u.id}
                        onClick={() => alternarStatus(u.id, u.ativo)}
                      >
                        {atualizandoId === u.id ? '...' : u.ativo ? 'Bloquear' : 'Desbloquear'}
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">Criar Novo Usuário</h2>
              <button onClick={() => setModalAberto(false)} className="text-slate-400 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={criarUsuario} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Nome *</label>
                <Input required value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do colaborador" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">E-mail *</label>
                <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="email@sophi.com" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Senha Temporária *</label>
                <Input type="text" required minLength={6} value={senha} onChange={e => setSenha(e.target.value)} placeholder="Ex: Sophi@2026" />
                <p className="text-xs text-slate-500 mt-1">O usuário será forçado a alterá-la no primeiro login.</p>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Nível de Acesso</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white" value={role} onChange={e => setRole(e.target.value)}>
                  <option value="agencia">Agência (Consulta)</option>
                  <option value="oficina">Oficina (Operação)</option>
                  <option value="admin">Administrador (Total)</option>
                </select>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setModalAberto(false)}>Cancelar</Button>
                <Button type="submit" disabled={criando}>{criando ? 'Criando...' : 'Criar Usuário'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
