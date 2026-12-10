import { useEffect, useState, FormEvent } from 'react'
import { supabase } from '../lib/supabase/client'
import { useAuth } from '../lib/auth/AuthContext'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card from '../components/ui/Card'

type Funcionario = {
  id: string
  nome: string
  email: string | null
  telefone: string | null
  cargo: string | null
  ativo: boolean
}

export default function Funcionarios() {
  const { profile } = useAuth()
  const [lista, setLista] = useState<Funcionario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [cargo, setCargo] = useState('')
  const [salvando, setSalvando] = useState(false)

  const isAdminOficina = profile?.role === 'admin' || profile?.role === 'oficina'

  async function carregar() {
    setCarregando(true)
    const { data, error } = await supabase.from('funcionarios').select('*').order('nome')
    if (error) alert('Erro ao carregar: ' + error.message)
    else setLista(data || [])
    setCarregando(false)
  }

  useEffect(() => { carregar() }, [])

  function abrirModalNovo() {
    setEditandoId(null); setNome(''); setEmail(''); setTelefone(''); setCargo('')
    setModalAberto(true)
  }

  function abrirModalEditar(f: Funcionario) {
    setEditandoId(f.id); setNome(f.nome); setEmail(f.email || ''); setTelefone(f.telefone || ''); setCargo(f.cargo || '')
    setModalAberto(true)
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    const payload = { nome, email: email || null, telefone: telefone || null, cargo: cargo || null }

    const { error } = editandoId 
      ? await supabase.from('funcionarios').update(payload).eq('id', editandoId)
      : await supabase.from('funcionarios').insert([payload])

    setSalvando(false)
    if (error) alert('Erro ao salvar: ' + error.message)
    else { setModalAberto(false); carregar() }
  }

  async function alternarStatus(id: string, ativoAtual: boolean) {
    if (!confirm(`Deseja ${ativoAtual ? 'desativar' : 'ativar'} este funcionário?`)) return
    await supabase.from('funcionarios').update({ ativo: !ativoAtual }).eq('id', id)
    carregar()
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Funcionários</h1>
          <p className="text-slate-500 text-sm">Pessoas que recebem equipamentos em campo</p>
        </div>
        {isAdminOficina && <Button onClick={abrirModalNovo}>+ Novo Funcionário</Button>}
      </div>

      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="p-4 font-semibold">Nome</th>
              <th className="p-4 font-semibold">Contato</th>
              <th className="p-4 font-semibold">Cargo</th>
              <th className="p-4 font-semibold">Status</th>
              {isAdminOficina && <th className="p-4 font-semibold text-right">Ações</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {carregando && <tr><td colSpan={5} className="p-8 text-center">Carregando...</td></tr>}
            {!carregando && lista.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Nenhum funcionário.</td></tr>}
            
            {lista.map(f => (
              <tr key={f.id} className="hover:bg-slate-50">
                <td className="p-4 font-medium">{f.nome}</td>
                <td className="p-4 text-slate-600">
                  {f.telefone && <div>📞 {f.telefone}</div>}
                  {f.email && <div className="text-xs">✉️ {f.email}</div>}
                </td>
                <td className="p-4 text-slate-600">{f.cargo || '-'}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${f.ativo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {f.ativo ? 'ATIVO' : 'INATIVO'}
                  </span>
                </td>
                {isAdminOficina && (
                  <td className="p-4 text-right space-x-2">
                    <Button variant="secondary" className="px-2 py-1 text-xs" onClick={() => abrirModalEditar(f)}>Editar</Button>
                    <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => alternarStatus(f.id, f.ativo)}>{f.ativo ? 'Desativar' : 'Ativar'}</Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">{editandoId ? 'Editar Funcionário' : 'Novo Funcionário'}</h2>
              <button onClick={() => setModalAberto(false)} className="text-slate-400 text-xl">&times;</button>
            </div>
            <form onSubmit={salvar} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Nome *</label>
                <Input required value={nome} onChange={e => setNome(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Telefone</label>
                  <Input value={telefone} onChange={e => setTelefone(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Cargo</label>
                  <Input value={cargo} onChange={e => setCargo(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">E-mail</label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div className="pt-4 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setModalAberto(false)}>Cancelar</Button>
                <Button type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
