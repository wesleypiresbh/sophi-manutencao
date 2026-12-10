import { FormEvent, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth/AuthContext'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

export default function Login() {
  const { signIn } = useAuth()
  const nav = useNavigate()
  const loc = useLocation() as any
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErro(null); setCarregando(true)
    const { error } = await signIn(email, senha)
    setCarregando(false)
    if (error) return setErro(error)
    nav(loc.state?.from?.pathname || '/dashboard', { replace: true })
  }

  return (
    <div className="min-h-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-sophi-50">
      <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-sophi-500">Sophi Manutenção</h1>
          <p className="text-sm text-slate-500">Acesse sua conta corporativa</p>
        </div>
        {erro && <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-md">{erro}</div>}
        <div>
          <label className="text-xs font-bold text-slate-600 uppercase">E-mail</label>
          <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-600 uppercase">Senha</label>
          <Input type="password" required value={senha} onChange={e => setSenha(e.target.value)} />
        </div>
        <Button type="submit" disabled={carregando} className="w-full">
          {carregando ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>
    </div>
  )
}
