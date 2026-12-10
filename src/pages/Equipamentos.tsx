import { useEffect, useState, FormEvent } from 'react'
import { supabase } from '../lib/supabase/client'
import { useAuth } from '../lib/auth/AuthContext'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card from '../components/ui/Card'

type Equipamento = {
  id: string
  marca_modelo: string
  numero_serie: string | null
  patrimonio: string | null
  memoria: string | null
  armazenamento: string | null
  acessorios: string | null
  observacoes: string | null
  status: string
}

const STATUS_EQUIP = ['disponivel', 'em_campo', 'manutencao', 'extraviado', 'baixado']

export default function Equipamentos() {
  const { profile } = useAuth()
  const [lista, setLista] = useState<Equipamento[]>([])
  const [carregando, setCarregando] = useState(true)
  
  const [modalAberto, setModalAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  
  // Campos do Formulário
  const [marcaModelo, setMarcaModelo] = useState('')
  const [serie, setSerie] = useState('')
  const [patrimonio, setPatrimonio] = useState('')
  const [memoria, setMemoria] = useState('')
  const [armazenamento, setArmazenamento] = useState('')
  const [acessorios, setAcessorios] = useState('')
  const [obs, setObs] = useState('')
  const [status, setStatus] = useState('disponivel')
  const [salvando, setSalvando] = useState(false)

  const isAdminOficina = profile?.role === 'admin' || profile?.role === 'oficina'

  async function carregarEquipamentos() {
    setCarregando(true)
    const { data, error } = await supabase.from('equipamentos').select('*').order('marca_modelo')
    if (error) {
      console.error(error)
      alert('Erro ao carregar equipamentos.')
    } else {
      setLista(data || [])
    }
    setCarregando(false)
  }

  useEffect(() => {
    carregarEquipamentos()
  }, [])

  function abrirModalNovo() {
    setEditandoId(null)
    setMarcaModelo(''); setSerie(''); setPatrimonio(''); setMemoria(''); setArmazenamento(''); setAcessorios(''); setObs(''); setStatus('disponivel')
    setModalAberto(true)
  }

  function abrirModalEditar(eq: Equipamento) {
    setEditandoId(eq.id)
    setMarcaModelo(eq.marca_modelo)
    setSerie(eq.numero_serie || '')
    setPatrimonio(eq.patrimonio || '')
    setMemoria(eq.memoria || '')
    setArmazenamento(eq.armazenamento || '')
    setAcessorios(eq.acessorios || '')
    setObs(eq.observacoes || '')
    setStatus(eq.status)
    setModalAberto(true)
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    
    const payload = {
      marca_modelo: marcaModelo,
      numero_serie: serie || null,
      patrimonio: patrimonio || null,
      memoria: memoria || null,
      armazenamento: armazenamento || null,
      acessorios: acessorios || null,
      observacoes: obs || null,
      status: status
    }

    let error
    if (editandoId) {
      const { error: err } = await supabase.from('equipamentos').update(payload).eq('id', editandoId)
      error = err
    } else {
      const { error: err } = await supabase.from('equipamentos').insert([{ ...payload, created_by: profile?.id }])
      error = err
    }

    setSalvando(false)

    if (error) {
      alert('Erro ao salvar: ' + error.message)
    } else {
      setModalAberto(false)
      carregarEquipamentos()
    }
  }

  async function excluir(id: string) {
    if (!confirm('Tem certeza que deseja excluir este equipamento?')) return
    const { error } = await supabase.from('equipamentos').delete().eq('id', id)
    if (error) alert('Erro ao excluir: ' + error.message)
    else carregarEquipamentos()
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Equipamentos</h1>
          <p className="text-slate-500 text-sm">Gestão do parque de notebooks</p>
        </div>
        <Button onClick={abrirModalNovo}>+ Novo Equipamento</Button>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="p-4 font-semibold">Marca / Modelo</th>
                <th className="p-4 font-semibold">Série / Patrimônio</th>
                <th className="p-4 font-semibold">Especificações</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {carregando && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Carregando...</td></tr>}
              
              {!carregando && lista.length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500">Nenhum equipamento cadastrado.</td></tr>
              )}

              {lista.map(eq => (
                <tr key={eq.id} className="hover:bg-slate-50 transition">
                  <td className="p-4 font-medium">{eq.marca_modelo}</td>
                  <td className="p-4 text-slate-600">
                    {eq.numero_serie ? `S/N: ${eq.numero_serie}` : '-'}
                    {eq.patrimonio && <div className="text-xs text-slate-400">Pat: {eq.patrimonio}</div>}
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {eq.memoria && <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-medium border border-slate-200">RAM: {eq.memoria}</span>}
                      {eq.armazenamento && <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-medium border border-slate-200">Disk: {eq.armazenamento}</span>}
                      {!eq.memoria && !eq.armazenamento && <span className="text-slate-400 text-xs">-</span>}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase
                      ${eq.status === 'disponivel' ? 'bg-green-100 text-green-700' : ''}
                      ${eq.status === 'em_campo' ? 'bg-blue-100 text-blue-700' : ''}
                      ${eq.status === 'manutencao' ? 'bg-orange-100 text-orange-700' : ''}
                      ${eq.status === 'extraviado' ? 'bg-red-100 text-red-700' : ''}
                      ${eq.status === 'baixado' ? 'bg-gray-200 text-gray-700' : ''}
                    `}>
                      {eq.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2 whitespace-nowrap">
                    {isAdminOficina && (
                      <>
                        <Button variant="secondary" className="px-2 py-1 text-xs" onClick={() => abrirModalEditar(eq)}>Editar</Button>
                        <Button variant="danger" className="px-2 py-1 text-xs" onClick={() => excluir(eq.id)}>Excluir</Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">{editandoId ? 'Editar Equipamento' : 'Novo Equipamento'}</h2>
              <button onClick={() => setModalAberto(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">&times;</button>
            </div>
            
            <form onSubmit={salvar} className="p-5 space-y-4 flex-1 overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Marca / Modelo *</label>
                <Input required value={marcaModelo} onChange={e => setMarcaModelo(e.target.value)} placeholder="Ex: Dell Latitude 3420" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Nº de Série</label>
                  <Input value={serie} onChange={e => setSerie(e.target.value)} placeholder="S/N" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Patrimônio</label>
                  <Input value={patrimonio} onChange={e => setPatrimonio(e.target.value)} placeholder="Etiqueta interna" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-md border border-slate-100">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Memória RAM</label>
                  <Input value={memoria} onChange={e => setMemoria(e.target.value)} placeholder="Ex: 8GB, 16GB" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Armazenamento</label>
                  <Input value={armazenamento} onChange={e => setArmazenamento(e.target.value)} placeholder="Ex: SSD 256GB" />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Status</label>
                <select 
                  className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sophi-500/40 bg-white"
                  value={status} onChange={e => setStatus(e.target.value)}
                >
                  {STATUS_EQUIP.map(s => <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Acessórios</label>
                <Input value={acessorios} onChange={e => setAcessorios(e.target.value)} placeholder="Fonte, mouse, mochila..." />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Observações</label>
                <textarea 
                  className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sophi-500/40 min-h-[80px]"
                  value={obs} onChange={e => setObs(e.target.value)} placeholder="Detalhes, arranhões, etc."
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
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
