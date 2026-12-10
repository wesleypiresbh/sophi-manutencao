import { FormEvent, useState } from 'react'
import { supabase } from '../lib/supabase/client'
import { useAuth } from '../lib/auth/AuthContext'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

export default function ChangePassword() {
  const { refreshProfile } = useAuth()
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmaSenha, setConfirmaSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErro(null)

    if (novaSenha !== confirmaSenha) {
      return setErro('As senhas não coincidem.')
    }
    if (novaSenha.length < 6) {
      return setErro('A senha deve ter no mínimo 6 caracteres.')
    }

    setCarregando(true)
    
    // 1. Atualiza a senha no Auth do Supabase
    const { error: authError } = await supabase.auth.updateUser({ password: novaSenha })
    
    if (authError) {
      setCarregando(false)
      return setErro(authError.message)
    }

    // 2. Remove a flag de troca obrigatória
    const { error: dbError } = await supabase
      .from('profiles')
      .update({ must_change_password: false })
      .eq('id', (await supabase.auth.getUser()).data.user?.id)

    if (dbError) {
      setCarregando(false)
      return setErro('Erro ao salvar no banco: ' + dbError.message)
    }

    // 3. Recarrega o perfil (isso vai destravar o acesso no App.tsx)
    await refreshProfile()
  }

  return (
    <div className="min-h-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-sophi-50">
      <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-sophi-500">Primeiro Acesso</h1>
          <p className="text-sm text-slate-500">Por segurança, você precisa criar uma nova senha antes de continuar.</p>
        </div>
        
        {erro && <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-md">{erro}</div>}
        
        <div>
          <label className="text-xs font-bold text-slate-600 uppercase">Nova Senha</label>
          <Input type="password" required value={novaSenha} onChange={e => setNovaSenha(e.target.value)} placeholder="Digite a nova senha" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600 uppercase">Confirmar Nova Senha</label>
          <Input type="password" required value={confirmaSenha} onChange={e => setConfirmaSenha(e.target.value)} placeholder="Repita a nova senha" />
        </div>
        
        <Button type="submit" disabled={carregando} className="w-full">
          {carregando ? 'Salvando...' : 'Atualizar Senha'}
        </Button>
      </form>
    </div>
  )
}
