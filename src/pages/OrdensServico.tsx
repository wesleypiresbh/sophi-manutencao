import { useEffect, useState, FormEvent, ChangeEvent } from 'react'
import { supabase } from '../lib/supabase/client'
import { useAuth } from '../lib/auth/AuthContext'
import { STATUS_OS, CORES_STATUS } from '../lib/constants'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card from '../components/ui/Card'
import { brData, brMoeda } from '../lib/utils'

type OS = {
  id: string
  numero_os: string
  status: string
  defeito_relatado: string | null
  diagnostico: string | null
  valor: number | null
  desconto: number | null
  data_entrada: string
  equipamento_id: string
  equipamento: { marca_modelo: string, numero_serie: string | null, memoria: string | null, armazenamento: string | null }
  tecnico: { nome: string } | null
}

type Foto = {
  id: string
  storage_path: string
  nome_original: string
  categoria: string
}

type Servico = {
  id: string
  nome: string
  valor: number
}

export default function OrdensServico() {
  const { profile } = useAuth()
  const [lista, setLista] = useState<OS[]>([])
  const [equipamentos, setEquipamentos] = useState<any[]>([])
  const [tecnicos, setTecnicos] = useState<any[]>([])
  const [funcionarios, setFuncionarios] = useState<any[]>([])
  const [servicosDisponiveis, setServicosDisponiveis] = useState<Servico[]>([])
  const [carregando, setCarregando] = useState(true)
  
  const [modalNovaAberto, setModalNovaAberto] = useState(false)
  const [modalEntregaAberto, setModalEntregaAberto] = useState(false)
  const [modalDevolucaoAberto, setModalDevolucaoAberto] = useState(false)
  const [modalDetalhesAberto, setModalDetalhesAberto] = useState(false)
  
  const [osSelecionada, setOsSelecionada] = useState<OS | null>(null)
  const [salvando, setSalvando] = useState(false)

  const [equipId, setEquipId] = useState('')
  const [tecnicoId, setTecnicoId] = useState('')
  const [defeito, setDefeito] = useState('')
  const [status, setStatus] = useState('Recebido')

  const [funcId, setFuncId] = useState('')
  const [dataEntrega, setDataEntrega] = useState('')
  const [dataPrevRetorno, setDataPrevRetorno] = useState('')
  const [dataDevolucao, setDataDevolucao] = useState('')
  const [condicao, setCondicao] = useState('estoque')
  const [obsCustodia, setObsCustodia] = useState('')

  const [fotos, setFotos] = useState<Foto[]>([])
  const [uploadingFoto, setUploadingFoto] = useState(false)
  const [diagnosticoEdit, setDiagnosticoEdit] = useState('')
  
  // Controle de Serviços e Valores
  const [servicosSelecionados, setServicosSelecionados] = useState<string[]>([])
  const [valorCustom, setValorCustom] = useState('')
  const [descontoEdit, setDescontoEdit] = useState('')

  // Controle de Atualização de Hardware
  const [novaMemoria, setNovaMemoria] = useState('')
  const [novoArmazenamento, setNovoArmazenamento] = useState('')

  const isAdmin = profile?.role === 'admin'
  const isOficina = profile?.role === 'oficina' || isAdmin
  const isAgencia = profile?.role === 'agencia' || isAdmin

  const podeEditarOrcamento = isAdmin || (isOficina && osSelecionada?.status !== 'Aguardando aprovação')

  async function carregar() {
    setCarregando(true)
    const { data, error } = await supabase
      .from('ordens_servico')
      .select(`
        *,
        equipamento:equipamentos(id, marca_modelo, numero_serie, memoria, armazenamento),
        tecnico:profiles!tecnico_id(nome)
      `)
      .order('created_at', { ascending: false })

    if (error) alert('Erro ao carregar OS: ' + error.message)
    else setLista(data as any || [])

    const { data: eq } = await supabase.from('equipamentos').select('*').order('marca_modelo')
    const { data: tec } = await supabase.from('profiles').select('id, nome').in('role', ['admin', 'oficina'])
    const { data: func } = await supabase.from('funcionarios').select('id, nome').eq('ativo', true).order('nome')
    const { data: serv } = await supabase.from('servicos').select('*').eq('ativo', true).order('nome')
    
    setEquipamentos(eq || [])
    setTecnicos(tec || [])
    setFuncionarios(func || [])
    setServicosDisponiveis(serv || [])
    setCarregando(false)
  }

  useEffect(() => { carregar() }, [])

  function abrirModalNova() {
    setEquipId(''); setTecnicoId(profile?.role !== 'agencia' ? profile?.id || '' : ''); setDefeito(''); setStatus('Recebido')
    setModalNovaAberto(true)
  }

  async function salvarNova(e: FormEvent) {
    e.preventDefault()
    if (!equipId) return alert('Selecione um equipamento.')
    setSalvando(true)

    const payload = {
      equipamento_id: equipId,
      tecnico_id: tecnicoId || null,
      defeito_relatado: defeito,
      status: status,
      created_by: profile?.id
    }

    const { error } = await supabase.from('ordens_servico').insert([payload])
    
    setSalvando(false)
    if (error) alert('Erro ao abrir OS: ' + error.message)
    else {
      await supabase.from('equipamentos').update({ status: 'manutencao' }).eq('id', equipId)
      setModalNovaAberto(false); carregar()
    }
  }

  async function mudarStatus(id: string, novoStatus: string) {
    const { error } = await supabase.from('ordens_servico').update({ status: novoStatus }).eq('id', id)
    if (error) alert(error.message)
    else carregar()
  }

  // ================= ATUALIZAR HARDWARE =================
  async function atualizarHardware() {
    if (!osSelecionada) return
    setSalvando(true)
    
    const { error } = await supabase
      .from('equipamentos')
      .update({ 
        memoria: novaMemoria || null, 
        armazenamento: novoArmazenamento || null 
      })
      .eq('id', osSelecionada.equipamento_id)

    setSalvando(false)
    if (error) return alert('Erro ao atualizar: ' + error.message)
    
    alert('Cadastro do equipamento atualizado com sucesso!')
    setOsSelecionada({
      ...osSelecionada,
      equipamento: {
        ...osSelecionada.equipamento,
        memoria: novaMemoria,
        armazenamento: novoArmazenamento
      }
    })
    carregar()
  }

  // ================= ACEITE E ORÇAMENTO =================
  function toggleServico(id: string) {
    if (servicosSelecionados.includes(id)) {
      setServicosSelecionados(servicosSelecionados.filter(s => s !== id))
    } else {
      setServicosSelecionados([...servicosSelecionados, id])
    }
  }

  const calcularTotal = () => {
    const totalServicos = servicosDisponiveis
      .filter(s => servicosSelecionados.includes(s.id))
      .reduce((acc, curr) => acc + Number(curr.valor), 0)
    const subtotal = totalServicos + (parseFloat(valorCustom) || 0)
    const desc = parseFloat(descontoEdit) || 0
    return Math.max(0, subtotal - desc)
  }

  async function enviarOrcamento(id: string) {
    if (!diagnosticoEdit) return alert('Preencha o diagnóstico antes de enviar o orçamento.')
    setSalvando(true)

    // Limpa a string de serviços antigos caso o admin esteja reeditando
    let textoLaudo = diagnosticoEdit.split('Serviços executados:')[0].trim()
    
    const nomesServicos = servicosDisponiveis.filter(s => servicosSelecionados.includes(s.id)).map(s => s.nome)
    if (nomesServicos.length > 0) {
      textoLaudo += `\n\nServiços executados:\n- ${nomesServicos.join('\n- ')}`
    }

    const { error } = await supabase.from('ordens_servico').update({ 
      diagnostico: textoLaudo, 
      valor: calcularTotal(),
      desconto: parseFloat(descontoEdit) || 0,
      status: 'Aguardando aprovação'
    }).eq('id', id)
    
    setSalvando(false)
    if (error) alert(error.message)
    else { setModalDetalhesAberto(false); carregar() }
  }

  async function aprovarOrcamento(id: string) {
    if (!confirm('Confirmar a aprovação deste orçamento?')) return
    await supabase.from('ordens_servico').update({ 
      status: 'Em manutenção',
      data_aceite: new Date().toISOString()
    }).eq('id', id)
    carregar()
  }

  async function reprovarOrcamento(id: string) {
    const motivo = prompt('Qual o motivo da reprovação? (opcional)')
    if (motivo === null) return

    await supabase.from('ordens_servico').update({ 
      status: 'Sem conserto',
      data_aceite: new Date().toISOString(),
      motivo_reprovacao: motivo
    }).eq('id', id)
    carregar()
  }

  // ================= ENTREGA E DEVOLUÇÃO =================
  function abrirEntrega(os: OS) {
    setOsSelecionada(os)
    setFuncId(''); setDataEntrega(new Date().toISOString().slice(0,10)); setDataPrevRetorno(''); setObsCustodia('')
    setModalEntregaAberto(true)
  }

  async function confirmarEntrega(e: FormEvent) {
    e.preventDefault()
    if (!osSelecionada || !funcId || !dataEntrega) return alert('Preencha funcionário e data.')
    setSalvando(true)

    await supabase.from('ordens_servico').update({ status: 'Em uso (campo)' }).eq('id', osSelecionada.id)
    await supabase.from('equipamentos').update({ status: 'em_campo' }).eq('id', osSelecionada.equipamento_id)
    await supabase.from('movimentacoes').insert([{
      equipamento_id: osSelecionada.equipamento_id, ordem_servico_id: osSelecionada.id,
      funcionario_id: funcId, tipo: 'entrega', data: new Date(dataEntrega + 'T12:00:00').toISOString(),
      data_prev_retorno: dataPrevRetorno || null, observacoes: obsCustodia, created_by: profile?.id
    }])

    setSalvando(false); setModalEntregaAberto(false); carregar()
  }

  function abrirDevolucao(os: OS) {
    setOsSelecionada(os); setDataDevolucao(new Date().toISOString().slice(0,10)); setCondicao('estoque'); setObsCustodia('')
    setModalDevolucaoAberto(true)
  }

  async function confirmarDevolucao(e: FormEvent) {
    e.preventDefault()
    if (!osSelecionada || !dataDevolucao) return alert('Preencha a data.')
    setSalvando(true)

    const novoStatusOS = condicao === 'estoque' ? 'Devolvido (estoque)' : condicao === 'manutencao' ? 'Devolvido (manutenção)' : 'Extraviado'
    const novoStatusEquip = condicao === 'estoque' ? 'disponivel' : condicao === 'manutencao' ? 'manutencao' : 'extraviado'

    await supabase.from('ordens_servico').update({ status: novoStatusOS }).eq('id', osSelecionada.id)
    await supabase.from('equipamentos').update({ status: novoStatusEquip }).eq('id', osSelecionada.equipamento_id)
    await supabase.from('movimentacoes').insert([{
      equipamento_id: osSelecionada.equipamento_id, ordem_servico_id: osSelecionada.id,
      tipo: 'devolucao', data: new Date(dataDevolucao + 'T12:00:00').toISOString(),
      condicao: condicao, observacoes: obsCustodia, created_by: profile?.id
    }])

    setSalvando(false); setModalDevolucaoAberto(false); carregar()
  }

  async function abrirDetalhes(os: OS) {
    setOsSelecionada(os); 
    // Limpa os serviços executados da visualização no textarea
    setDiagnosticoEdit(os.diagnostico ? os.diagnostico.split('Serviços executados:')[0].trim() : ''); 
    setServicosSelecionados([]); 
    setValorCustom(''); 
    setDescontoEdit(os.desconto?.toString() || ''); 
    setNovaMemoria(os.equipamento?.memoria || ''); 
    setNovoArmazenamento(os.equipamento?.armazenamento || ''); 
    setModalDetalhesAberto(true)
    carregarFotos(os.id)
  }

  async function carregarFotos(osId: string) {
    const { data } = await supabase.from('fotos').select('*').eq('ordem_servico_id', osId)
    setFotos(data as Foto[] || [])
  }

  async function comprimirEEnviar(file: File, categoria: string) {
    return new Promise<void>((resolve, reject) => {
      const reader = new FileReader(); reader.readAsDataURL(file)
      reader.onload = (event) => {
        const img = new Image(); img.src = event.target?.result as string
        img.onload = async () => {
          const canvas = document.createElement('canvas')
          const MAX_WIDTH = 1200; let scale = 1
          if (img.width > MAX_WIDTH) scale = MAX_WIDTH / img.width
          canvas.width = img.width * scale; canvas.height = img.height * scale
          canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
          
          canvas.toBlob(async (blob) => {
            if (!blob) return reject('Erro ao comprimir')
            const fileName = `${osSelecionada?.id}/${categoria}_${Date.now()}.jpg`
            const { error: uploadError } = await supabase.storage.from('fotos').upload(fileName, blob, { contentType: 'image/jpeg' })
            if (uploadError) return reject(uploadError)
            
            await supabase.from('fotos').insert([{ 
              ordem_servico_id: osSelecionada?.id, equipamento_id: osSelecionada?.equipamento_id, 
              storage_path: fileName, nome_original: file.name, categoria: categoria, created_by: profile?.id 
            }])
            resolve()
          }, 'image/jpeg', 0.8)
        }
      }
    })
  }

  async function handleUpload(e: ChangeEvent<HTMLInputElement>, categoria: string) {
    const files = e.target.files
    if (!files || files.length === 0 || !osSelecionada) return
    setUploadingFoto(true)
    try {
      for (let i = 0; i < files.length; i++) { await comprimirEEnviar(files[i], categoria) }
      await carregarFotos(osSelecionada.id)
    } catch (err: any) { alert('Erro no upload: ' + err.message) } 
    finally { setUploadingFoto(false); e.target.value = '' }
  }

  async function excluirFoto(foto: Foto) {
    if (!confirm('Tem certeza que deseja excluir esta foto permanentemente?')) return
    
    const { error: storageError } = await supabase.storage.from('fotos').remove([foto.storage_path])
    if (storageError) console.error('Erro no storage:', storageError)

    const { error: dbError } = await supabase.from('fotos').delete().eq('id', foto.id)
    if (dbError) alert('Erro ao excluir do banco: ' + dbError.message)

    if (osSelecionada) carregarFotos(osSelecionada.id)
  }

  function imprimirTermo() {
    if (!osSelecionada) return
    const w = window.open('', '_blank', 'width=800,height=800')
    if (!w) return

    const fotosInfo = fotos.filter(f => f.categoria === 'info')
    
    // Limpa a descrição do laudo, removendo os "Serviços executados" para o termo de entrega
    const laudoLimpo = osSelecionada.diagnostico?.split('Serviços executados:')[0].trim() || 'Manutenção concluída e testada.';

    let html = '<html><head><meta charset="utf-8"><title>Comprovante OS ' + osSelecionada.numero_os + '</title>'
    html += '<style>body{font-family:Arial,sans-serif;padding:40px;color:#333;font-size:14px}h1{font-size:20px;border-bottom:2px solid #1e5aa8;padding-bottom:10px;color:#1e5aa8}table{width:100%;border-collapse:collapse;margin-top:20px}td{padding:8px;border-bottom:1px solid #ddd}td:first-child{font-weight:bold;width:30%;color:#555}.fotos{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}.foto{width:150px;height:150px;border:1px solid #ccc;object-fit:cover;}.ass{margin-top:80px;display:flex;gap:40px}.ass div{flex:1;border-top:1px solid #000;padding-top:10px;text-align:center;font-weight:bold;}</style></head><body>'
    
    html += '<h1>Termo de Responsabilidade e Entrega de Equipamento</h1><table>'
    html += '<tr><td>OS Número</td><td>' + osSelecionada.numero_os + '</td></tr>'
    html += '<tr><td>Equipamento</td><td>' + (osSelecionada.equipamento?.marca_modelo || '') + '</td></tr>'
    html += '<tr><td>Número de Série</td><td>' + (osSelecionada.equipamento?.numero_serie || '—') + '</td></tr>'
    html += '<tr><td>Especificações</td><td>RAM: ' + (osSelecionada.equipamento?.memoria || '—') + ' | Armazenamento: ' + (osSelecionada.equipamento?.armazenamento || '—') + '</td></tr>'
    html += '<tr><td>Data da Entrega</td><td>' + brData(new Date().toISOString().slice(0,10)) + '</td></tr>'
    html += '<tr><td>Laudo Técnico</td><td style="white-space:pre-wrap">' + laudoLimpo + '</td></tr>'
    html += '</table>'

    if (fotosInfo.length > 0) {
      html += '<p style="margin-top:30px;font-weight:bold;">Comprovação de Sistema (Anexos):</p><div class="fotos">'
      fotosInfo.forEach(f => {
        const { data } = supabase.storage.from('fotos').getPublicUrl(f.storage_path)
        html += '<img src="' + data.publicUrl + '" class="foto" />'
      })
      html += '</div>'
    }

    html += '<p style="margin-top:30px;font-size:12px;color:#666;text-align:justify;">Declaro que recebi da Sophi Agência o equipamento acima descrito em perfeito estado de funcionamento e com as especificações listadas. Assumo a responsabilidade pela guarda e conservação do bem, comprometendo-me a devolvê-lo nas mesmas condições em que o recebi, ciente de que o extravio, perda ou danos por mau uso estarão sujeitos às medidas administrativas e legais cabíveis.</p>'
    html += '<div class="ass"><div>Assinatura do Funcionário</div><div>Assinatura do Técnico</div></div></body></html>'
    
    w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 400)
  }

  const fotosDiag = fotos.filter(f => f.categoria !== 'info')
  const fotosInfo = fotos.filter(f => f.categoria === 'info')

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Ordens de Serviço</h1>
          <p className="text-slate-500 text-sm">Controle de manutenção e custódia</p>
        </div>
        {isOficina && <Button onClick={abrirModalNova}>+ Nova OS</Button>}
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="p-4 font-semibold">OS / Data</th>
                <th className="p-4 font-semibold">Equipamento</th>
                <th className="p-4 font-semibold">Defeito / Valor</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {carregando && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Carregando...</td></tr>}
              {!carregando && lista.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Nenhuma OS cadastrada.</td></tr>}

              {lista.map(os => (
                <tr key={os.id} className={`hover:bg-slate-50 ${os.status === 'Aguardando aprovação' ? 'bg-orange-50/30' : ''}`}>
                  <td className="p-4">
                    <div className="font-bold text-sophi-600">{os.numero_os}</div>
                    <div className="text-xs text-slate-400">{brData(os.data_entrada)}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{os.equipamento?.marca_modelo}</div>
                    <div className="text-xs text-slate-500">S/N: {os.equipamento?.numero_serie || '—'}</div>
                  </td>
                  <td className="p-4 text-slate-600">
                    <div className="max-w-[150px] truncate" title={os.defeito_relatado || ''}>{os.defeito_relatado || '—'}</div>
                    <div className="text-xs font-bold text-slate-700 mt-1">{os.valor ? brMoeda(os.valor) : 'Sem valor'}</div>
                  </td>
                  <td className="p-4">
                    {isOficina ? (
                      <select className="px-2 py-1 rounded text-xs font-bold text-white border-none cursor-pointer" style={{ backgroundColor: CORES_STATUS[os.status] || '#666' }} value={os.status} onChange={(e) => mudarStatus(os.id, e.target.value)}>
                        {STATUS_OS.map(s => <option key={s} value={s} className="bg-white text-slate-800">{s}</option>)}
                      </select>
                    ) : (
                      <span className="px-2 py-1 rounded text-xs font-bold text-white" style={{ backgroundColor: CORES_STATUS[os.status] }}>{os.status}</span>
                    )}
                  </td>
                  <td className="p-4 text-right space-x-1 whitespace-nowrap">
                    
                    {isAgencia && os.status === 'Aguardando aprovação' && (
                      <>
                        <Button variant="secondary" className="px-2 py-1 text-xs text-green-700 bg-green-100 hover:bg-green-200" onClick={() => aprovarOrcamento(os.id)}>✓ Aprovar</Button>
                        <Button variant="secondary" className="px-2 py-1 text-xs text-red-700 bg-red-100 hover:bg-red-200" onClick={() => reprovarOrcamento(os.id)}>✕ Reprovar</Button>
                      </>
                    )}

                    <Button variant="secondary" className="px-2 py-1 text-xs" onClick={() => abrirDetalhes(os)}>🔍 Detalhes</Button>
                    
                    {isOficina && os.status === 'Pronto' && <Button variant="secondary" className="px-2 py-1 text-xs text-green-700 bg-green-50 hover:bg-green-100" onClick={() => abrirEntrega(os)}>📤 Entregar</Button>}
                    {isOficina && os.status === 'Em uso (campo)' && <Button variant="secondary" className="px-2 py-1 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100" onClick={() => abrirDevolucao(os)}>📥 Devolver</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {modalDetalhesAberto && osSelecionada && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h2 className="font-bold text-lg text-sophi-600">OS {osSelecionada.numero_os}</h2>
                <p className="text-xs text-slate-500">{osSelecionada.equipamento?.marca_modelo} - S/N: {osSelecionada.equipamento?.numero_serie || '—'}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" className="px-3 py-1 text-xs bg-white border border-slate-300" onClick={imprimirTermo}>🖨️ Imprimir Termo</Button>
                <button onClick={() => setModalDetalhesAberto(false)} className="text-slate-400 text-2xl font-bold ml-2">&times;</button>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              
              <div className="bg-amber-50 p-4 rounded-md border border-amber-200">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <label className="text-sm font-bold text-amber-800 flex items-center gap-2">⚙️ Atualizar Hardware</label>
                    <p className="text-xs text-amber-700">Se foi feito upgrade de peças, atualize o cadastro do equipamento aqui.</p>
                  </div>
                  {isOficina && (
                    <Button onClick={atualizarHardware} disabled={salvando} className="text-xs px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white">
                      Salvar Alterações
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-600 uppercase block mb-1">Memória RAM Atual</label>
                    <Input value={novaMemoria} onChange={e => setNovaMemoria(e.target.value)} disabled={!isOficina} placeholder="Ex: 16GB" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 uppercase block mb-1">Armazenamento Atual</label>
                    <Input value={novoArmazenamento} onChange={e => setNovoArmazenamento(e.target.value)} disabled={!isOficina} placeholder="Ex: SSD 512GB" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="bg-slate-50 p-3 rounded border border-slate-100">
                  <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Técnico</span>
                  <span className="font-medium">{osSelecionada.tecnico?.nome || 'Não atribuído'}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded border border-slate-100 col-span-2">
                  <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Defeito Relatado</span>
                  {osSelecionada.defeito_relatado || 'Não informado.'}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase block mb-2">Diagnóstico Interno / Laudo</label>
                {podeEditarOrcamento ? (
                  <>
                    <textarea className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm min-h-[100px] focus:ring-2 focus:ring-sophi-500/40 mb-4" value={diagnosticoEdit} onChange={e => setDiagnosticoEdit(e.target.value)} placeholder="Descreva o problema encontrado..." />
                    
                    <div className="bg-white border border-slate-200 p-4 rounded-md shadow-sm">
                      <label className="text-xs font-bold text-slate-600 uppercase block mb-3">Selecione os serviços executados</label>
                      <div className="space-y-2 mb-4">
                        {servicosDisponiveis.map(s => (
                          <label key={s.id} className="flex items-center gap-2 cursor-pointer text-sm">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-slate-300 text-sophi-500 focus:ring-sophi-500"
                              checked={servicosSelecionados.includes(s.id)}
                              onChange={() => toggleServico(s.id)}
                            />
                            <span className="flex-1">{s.nome}</span>
                            <span className="font-medium text-slate-600">{brMoeda(s.valor)}</span>
                          </label>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-4 items-end border-t border-slate-100 pt-3">
                        <div>
                          <label className="text-xs font-bold text-slate-600 uppercase block mb-1">Outros valores (R$)</label>
                          <Input type="number" step="0.01" value={valorCustom} onChange={e => setValorCustom(e.target.value)} placeholder="0,00" />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-red-600 uppercase block mb-1">Desconto (R$)</label>
                          <Input type="number" step="0.01" value={descontoEdit} onChange={e => setDescontoEdit(e.target.value)} placeholder="0,00" className="border-red-200 focus:ring-red-500/40" />
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-500 uppercase font-bold">Total do Orçamento</div>
                          <div className="text-2xl font-bold text-sophi-600">{brMoeda(calcularTotal())}</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end mt-4">
                      <Button onClick={() => enviarOrcamento(osSelecionada.id)} disabled={salvando} className="bg-orange-500 hover:bg-orange-600 px-6 py-2">
                        {salvando ? 'Salvando...' : osSelecionada.status === 'Aguardando aprovação' ? 'Atualizar Orçamento' : 'Enviar p/ Aprovação'}
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="p-4 border border-slate-200 rounded-md text-sm bg-slate-50 min-h-[100px]">
                    <p className="whitespace-pre-wrap mb-4">{osSelecionada.diagnostico ? osSelecionada.diagnostico.split('Serviços executados:')[0].trim() : 'Nenhum diagnóstico registrado ainda.'}</p>
                    <div className="pt-2 border-t border-slate-200 space-y-1">
                      {osSelecionada.desconto && osSelecionada.desconto > 0 ? (
                        <p className="text-red-500 font-semibold text-sm">Desconto concedido: - {brMoeda(osSelecionada.desconto)}</p>
                      ) : null}
                      <span className="font-bold text-sophi-600 text-base block">Valor Final: {brMoeda(osSelecionada.valor)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* FOTOS DIAGNÓSTICO */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-bold text-slate-700 flex items-center gap-2">🔧 Fotos do Diagnóstico</label>
                  {isOficina && (
                    <div>
                      <input type="file" id="upload-diag" multiple accept="image/*" className="hidden" onChange={(e) => handleUpload(e, 'diagnostico')} disabled={uploadingFoto} />
                      <label htmlFor="upload-diag" className="cursor-pointer bg-slate-100 text-slate-700 px-3 py-1.5 rounded-md text-xs font-bold hover:bg-slate-200 transition inline-block">{uploadingFoto ? 'Enviando...' : '+ Anexar Foto'}</label>
                    </div>
                  )}
                </div>
                {fotosDiag.length === 0 ? (
                  <p className="text-xs text-slate-400 italic mb-4">Nenhuma foto de diagnóstico.</p>
                ) : (
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {fotosDiag.map(f => {
                      const { data } = supabase.storage.from('fotos').getPublicUrl(f.storage_path)
                      return (
                        <div key={f.id} className="relative group rounded-md overflow-hidden border border-slate-200 aspect-square">
                          <img src={data.publicUrl} alt={f.nome_original} className="w-full h-full object-cover" />
                          <a href={data.publicUrl} target="_blank" rel="noreferrer" className="absolute inset-0 z-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center text-white opacity-0 group-hover:opacity-100">🔍</a>
                          {isOficina && (
                            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); excluirFoto(f); }} className="absolute top-1 right-1 z-10 bg-red-600 hover:bg-red-700 text-white rounded-full w-6 h-6 text-xs shadow flex items-center justify-center cursor-pointer transition" title="Excluir foto">✕</button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* PRINTS DO SISTEMA */}
              <div className="border-t border-slate-200 pt-4 bg-blue-50/30 p-4 rounded-md border border-blue-100">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <label className="text-sm font-bold text-blue-800 flex items-center gap-2">🖥️ Prints do Sistema (Memória, HD)</label>
                  </div>
                  {isOficina && (
                    <div>
                      <input type="file" id="upload-info" multiple accept="image/*" className="hidden" onChange={(e) => handleUpload(e, 'info')} disabled={uploadingFoto} />
                      <label htmlFor="upload-info" className="cursor-pointer bg-blue-100 text-blue-700 px-3 py-1.5 rounded-md text-xs font-bold hover:bg-blue-200 transition inline-block">{uploadingFoto ? 'Enviando...' : '+ Anexar Print'}</label>
                    </div>
                  )}
                </div>
                {fotosInfo.length === 0 ? (
                  <p className="text-xs text-blue-400 italic">Nenhum print do sistema anexado.</p>
                ) : (
                  <div className="grid grid-cols-4 gap-3">
                    {fotosInfo.map(f => {
                      const { data } = supabase.storage.from('fotos').getPublicUrl(f.storage_path)
                      return (
                        <div key={f.id} className="relative group rounded-md overflow-hidden border border-blue-200 aspect-square bg-white">
                          <img src={data.publicUrl} alt={f.nome_original} className="w-full h-full object-cover" />
                          <a href={data.publicUrl} target="_blank" rel="noreferrer" className="absolute inset-0 z-0 bg-black/0 group-hover:bg-black/20 transition flex items-center justify-center text-white opacity-0 group-hover:opacity-100">🔍</a>
                          {isOficina && (
                            <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); excluirFoto(f); }} className="absolute top-1 right-1 z-10 bg-red-600 hover:bg-red-700 text-white rounded-full w-6 h-6 text-xs shadow flex items-center justify-center cursor-pointer transition" title="Excluir foto">✕</button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

      {modalNovaAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">Abrir Nova Ordem de Serviço</h2>
              <button onClick={() => setModalNovaAberto(false)} className="text-slate-400 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={salvarNova} className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Equipamento *</label>
                <select required className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white" value={equipId} onChange={e => setEquipId(e.target.value)}>
                  <option value="">Selecione...</option>
                  {equipamentos.map(eq => <option key={eq.id} value={eq.id}>{eq.marca_modelo} {eq.numero_serie ? `(S/N: ${eq.numero_serie})` : ''}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Técnico</label>
                  <select className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white" value={tecnicoId} onChange={e => setTecnicoId(e.target.value)}>
                    <option value="">Selecione...</option>
                    {tecnicos.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Status Inicial</label>
                  <select className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white" value={status} onChange={e => setStatus(e.target.value)}>
                    {STATUS_OS.slice(0, 5).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Defeito Relatado</label>
                <textarea className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm min-h-[80px]" value={defeito} onChange={e => setDefeito(e.target.value)} />
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setModalNovaAberto(false)}>Cancelar</Button>
                <Button type="submit" disabled={salvando}>{salvando ? 'Abrindo...' : 'Abrir OS'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalEntregaAberto && osSelecionada && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">Entregar Equipamento</h2>
              <button onClick={() => setModalEntregaAberto(false)} className="text-slate-400 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={confirmarEntrega} className="p-5 space-y-4">
              <p className="text-sm text-slate-600">OS: <b>{osSelecionada.numero_os}</b></p>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase">Funcionário *</label>
                <select required className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white" value={funcId} onChange={e => setFuncId(e.target.value)}>
                  <option value="">Selecione...</option>
                  {funcionarios.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-xs font-bold text-slate-600 uppercase">Data Entrega *</label><Input type="date" required value={dataEntrega} onChange={e => setDataEntrega(e.target.value)} /></div>
                <div><label className="text-xs font-bold text-slate-600 uppercase">Prev. Retorno</label><Input type="date" value={dataPrevRetorno} onChange={e => setDataPrevRetorno(e.target.value)} /></div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setModalEntregaAberto(false)}>Cancelar</Button>
                <Button type="submit" disabled={salvando}>Confirmar</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalDevolucaoAberto && osSelecionada && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-lg">Registrar Devolução</h2>
              <button onClick={() => setModalDevolucaoAberto(false)} className="text-slate-400 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={confirmarDevolucao} className="p-5 space-y-4">
              <p className="text-sm text-slate-600">OS: <b>{osSelecionada.numero_os}</b></p>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-xs font-bold text-slate-600 uppercase">Data Devolução *</label><Input type="date" required value={dataDevolucao} onChange={e => setDataDevolucao(e.target.value)} /></div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase">Condição *</label>
                  <select required className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm bg-white" value={condicao} onChange={e => setCondicao(e.target.value)}>
                    <option value="estoque">OK (Estoque)</option>
                    <option value="manutencao">Com problema</option>
                    <option value="extraviado">Extraviado</option>
                  </select>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setModalDevolucaoAberto(false)}>Cancelar</Button>
                <Button type="submit" disabled={salvando}>Confirmar</Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
