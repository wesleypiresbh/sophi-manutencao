import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth/AuthContext'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

export default function Register() {
  const { signUp } = useAuth()
  const nav = useNavigate()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [carregando, setCarregando] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setErro(null); setCarregando(true)
    const { error } = await signUp(nome, email, senha)
    setCarregando(false)
    if (error) return setErro(error)
    setOk(true)
    setTimeout(() => nav('/login'), 2500)
  }

  return (
    <div className="min-h-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 to-sophi-50">
      <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-sophi-500">Criar conta</h1>
          <p className="text-sm text-slate-500">Novos cadastros entram como Agência.</p>
        </div>
        {erro && <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-md">{erro}</div>}
        {ok && <div className="bg-green-50 border border-green-200 text-green-700 text-sm p-3 rounded-md">
          Cadastro criado! Verifique o e-mail ou já pode logar.
        </div>}
        <div><label className="text-xs font-bold text-slate-600 uppercase">Nome</label>
          <Input required value={nome} onChange={e => setNome(e.target.value)} /></div>
        <div><label className="text-xs font-bold text-slate-600 uppercase">E-mail</label>
          <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div><label className="text-xs font-bold text-slate-600 uppercase">Senha</label>
          <Input type="password" minLength={6} required value={senha} onChange={e => setSenha(e.target.value)} /></div>
        <Button type="submit" disabled={carregando} className="w-full">
          {carregando ? 'Criando...' : 'Cadastrar'}
        </Button>
        <p className="text-xs text-center text-slate-500">
          Já tem conta? <Link to="/login" className="text-sophi-500 font-semibold">Entrar</Link>
        </p>
      </form>
    </div>
  )
}
