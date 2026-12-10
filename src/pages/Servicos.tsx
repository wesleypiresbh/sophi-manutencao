import { useEffect, useState, FormEvent } from 'react'
import { supabase } from '../lib/supabase/client'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card from '../components/ui/Card'
import { brMoeda } from '../lib/utils'

type Servico = {
  id: string
  nome: string
  valor: number
  ativo: boolean
}

export default function Servicos() {
  const [lista, setLista] = useState<Servico[]>([])
  const [carregando, setCarregando] = useState(true)
  
  const [modalAberto, setModalAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  
  const [nome, setNome] = useState('')
  const [valor, setValor] = useState('')
  const [ativo, setAtivo] = useState(true)
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    setCarregando(true)
    const { data, error } = await supabase.from('servicos').select('*').order('nome')
    if (error) alert('Erro ao carregar serviços: ' + error.message)
    else setLista(data as Servico[] || [])
    setCarregando(false)
  }

  useEffect(() => { carregar() }, [])

  function abrirModalNovo() {
    setEditandoId(null)
    setNome(''); setValor(''); setAtivo(true)
    setModalAberto(true)
  }

  function abrirModalEditar(s: Servico) {
    setEditandoId(s.id)
    setNome(s.nome); setValor(s.valor.toString()); setAtivo(s.ativo)
    setModalAberto(true)
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    
    const payload = {
      nome: nome.trim(),
      valor: parseFloat(valor.replace(',', '.')) || 0,
      ativo: ativo
    }

    let error
    if (editandoId) {
      const { error: err } = await supabase.from('servicos').update(payload).eq('id', editandoId)
      error = err
    } else {
      const { error: err } = await supabase.from('servicos').insert([payload])
      error = err
    }

    setSalvando(false)
    if (error) {
      alert('Erro ao salvar: ' + error.message)
    } else {
      setModalAberto(false)
      carregar()
    }
  }

  async function alternarStatus(id: string, ativoAtual: boolean) {
    const { error } = await supabase.from('servicos').update({ ativo: !ativoAtual }).eq('id', id)
    if (error) alert('Erro: ' + error.message)
    else carregar()
  }

  async function excluir(id: string) {
    if (!confirm('Tem certeza que deseja excluir este serviço permanentemente? Se ele já foi usado, prefira apenas desativá-lo.')) return
    const { error } = await supabase.from('servicos').delete().eq('id', id)
    if (error) alert('Erro ao excluir: ' + error.message)
    else carregar()
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Tabela de Serviços</h1>
          <p className="text-slate-500 text-sm">Gerencie os valores padrão de mão de obra e instalações</p>
        </div>
        <Button onClick={abrirModalNovo}>+ Novo Serviço</Button>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="p-4 font-semibold">Nome do Serviço</th>
                <th className="p-4 font-semibold">Valor Padrão</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {carregando && <tr><td colSpan={4} className="p-8 text-center text-slate-500">Carregando...</td></tr>}
              {!carregando && lista.length === 0 && (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500">Nenhum serviço cadastrado.</td></tr>
              )}

              {lista.map(s => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="p-4 font-medium">{s.nome}</td>
                  <td className="p-4 text-slate-600 font-bold">{brMoeda(s.valor)}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${s.ativo ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                      {s.ativo ? 'ATIVO' : 'INATIVO'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2 whitespace-nowrap">
                    <Button variant="secondary" className="px-2 py-1 text-xs" onClick={() => abrirModalEditar(s)}>Editar</Button>
                    <Button variant="secondary" className="px-2 py-1 text-xs text-orange-600 bg-orange-50 hover:bg-orange-100" onClick={() => alternarStatus(s.id, s.ativo)}>
                      {s.ativo ? 'Desativar' : 'Ativar'}
                    </Button>
                    <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => excluir(s.id)}>Excluir</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">{editandoId ? 'Editar Serviço' : 'Novo Serviço'}</h2>
              <button onClick={() => setModalAberto(false)} className="text-slate-400 text-xl font-bold">&times;</button>
            </div>
            
            <form onSubmit={salvar} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Nome do Serviço *</label>
                <Input required value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Instalação de SSD" />
              </div>
              
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Valor (R$) *</label>
                <Input type="number" step="0.01" required value={valor} onChange={e => setValor(e.target.value)} placeholder="0,00" />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input 
                  type="checkbox" 
                  id="checkAtivo"
                  className="w-4 h-4 rounded border-slate-300 text-sophi-500 focus:ring-sophi-500"
                  checked={ativo} 
                  onChange={e => setAtivo(e.target.checked)} 
                />
                <label htmlFor="checkAtivo" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Serviço disponível para uso
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setModalAberto(false)}>Cancelar</Button>
                <Button type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar Serviço'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
