import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase/client'
import { useAuth } from '../lib/auth/AuthContext'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import { brData, brMoeda } from '../lib/utils'

type AlertaAtraso = {
  id: string
  numero_os: string
  equipamento_nome: string
  funcionario_nome: string
  data_prev_retorno: string
}

type OrcamentoPendente = {
  id: string
  numero_os: string
  equipamento_nome: string
  valor: number
  data_entrada: string
}

export default function Dashboard() {
  const { profile } = useAuth()
  const [loading, setLoading] = useState(true)
  
  const [stats, setStats] = useState({
    oficina: 0,
    emCampo: 0,
    disponiveis: 0,
    extraviados: 0
  })

  const [atrasos, setAtrasos] = useState<AlertaAtraso[]>([])
  const [pendentes, setPendentes] = useState<OrcamentoPendente[]>([])

  const isAgencia = profile?.role === 'agencia' || profile?.role === 'admin'
  const isOficina = profile?.role === 'oficina' || profile?.role === 'admin'

  async function carregarDados() {
    setLoading(true)
    const hoje = new Date().toISOString().slice(0, 10)

    // 1. Contadores
    const [
      { count: countOficina },
      { count: countEmCampo },
      { count: countDisponiveis },
      { count: countExtraviados }
    ] = await Promise.all([
      supabase.from('ordens_servico').select('*', { count: 'exact', head: true }).in('status', ['Recebido','Em análise','Aguardando aprovação','Em manutenção','Pronto']),
      supabase.from('equipamentos').select('*', { count: 'exact', head: true }).eq('status', 'em_campo'),
      supabase.from('equipamentos').select('*', { count: 'exact', head: true }).eq('status', 'disponivel'),
      supabase.from('equipamentos').select('*', { count: 'exact', head: true }).eq('status', 'extraviado')
    ])

    setStats({
      oficina: countOficina || 0,
      emCampo: countEmCampo || 0,
      disponiveis: countDisponiveis || 0,
      extraviados: countExtraviados || 0
    })

    // 2. Buscar atrasos de devolução
    const { data: movsAtrasadas } = await supabase
      .from('movimentacoes')
      .select(`id, data_prev_retorno, ordem_servico_id, funcionario:funcionarios(nome), equipamento:equipamentos(marca_modelo)`)
      .eq('tipo', 'entrega')
      .lt('data_prev_retorno', hoje)
      .order('data_prev_retorno', { ascending: true })

    if (movsAtrasadas) {
      const { data: osAtivas } = await supabase.from('ordens_servico').select('id, numero_os').eq('status', 'Em uso (campo)')
      const osAtivasIds = new Set(osAtivas?.map(os => os.id))

      const atrasosFormatados = movsAtrasadas
        .filter((m: any) => osAtivasIds.has(m.ordem_servico_id))
        .map((m: any) => {
          const osInfo = osAtivas?.find(os => os.id === m.ordem_servico_id)
          return {
            id: m.id,
            numero_os: osInfo?.numero_os || '—',
            equipamento_nome: m.equipamento?.marca_modelo || '—',
            funcionario_nome: m.funcionario?.nome || '—',
            data_prev_retorno: m.data_prev_retorno
          }
        })
      setAtrasos(atrasosFormatados)
    }

    // 3. Buscar Orçamentos Pendentes (Aguardando Aprovação)
    const { data: orcamentos } = await supabase
      .from('ordens_servico')
      .select(`id, numero_os, valor, data_entrada, equipamento:equipamentos(marca_modelo)`)
      .eq('status', 'Aguardando aprovação')
      .order('data_entrada', { ascending: true })

    if (orcamentos) {
      setPendentes(orcamentos.map((o: any) => ({
        id: o.id,
        numero_os: o.numero_os,
        equipamento_nome: o.equipamento?.marca_modelo || '—',
        valor: o.valor,
        data_entrada: o.data_entrada
      })))
    }

    setLoading(false)
  }

  useEffect(() => { carregarDados() }, [])

  async function aprovarOrcamento(id: string) {
    if (!confirm('Confirmar a aprovação deste orçamento?')) return
    await supabase.from('ordens_servico').update({ 
      status: 'Em manutenção',
      data_aceite: new Date().toISOString()
    }).eq('id', id)
    carregarDados()
  }

  async function reprovarOrcamento(id: string) {
    const motivo = prompt('Qual o motivo da reprovação? (opcional)')
    if (motivo === null) return
    await supabase.from('ordens_servico').update({ 
      status: 'Sem conserto',
      data_aceite: new Date().toISOString(),
      motivo_reprovacao: motivo
    }).eq('id', id)
    carregarDados()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {profile?.nome}</h1>
        <p className="text-slate-500 text-sm">Aqui está o resumo do seu parque de equipamentos hoje.</p>
      </div>

      {/* CARDS DE RESUMO */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-orange-500">
          <div className="text-xs text-slate-500 uppercase font-bold mb-1">Na Oficina</div>
          <div className="text-3xl font-bold text-slate-800">{loading ? '...' : stats.oficina}</div>
          <div className="text-xs text-slate-400 mt-2">OS abertas ou em andamento</div>
        </Card>
        
        <Card className="border-l-4 border-l-blue-500">
          <div className="text-xs text-slate-500 uppercase font-bold mb-1">Em Campo</div>
          <div className="text-3xl font-bold text-slate-800">{loading ? '...' : stats.emCampo}</div>
          <div className="text-xs text-slate-400 mt-2">Com funcionários agora</div>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <div className="text-xs text-slate-500 uppercase font-bold mb-1">Disponíveis</div>
          <div className="text-3xl font-bold text-slate-800">{loading ? '...' : stats.disponiveis}</div>
          <div className="text-xs text-slate-400 mt-2">Prontos no estoque</div>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <div className="text-xs text-slate-500 uppercase font-bold mb-1">Extraviados</div>
          <div className="text-3xl font-bold text-slate-800">{loading ? '...' : stats.extraviados}</div>
          <div className="text-xs text-slate-400 mt-2">Perdidos ou não devolvidos</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* COLUNA ESQUERDA: ATRASOS E PENDÊNCIAS */}
        <div className="space-y-6">
          
          {/* ALERTAS DE ATRASO */}
          <Card className="border border-red-200">
            <div className="flex justify-between items-center mb-4 border-b border-red-100 pb-2">
              <h2 className="font-bold text-red-700 flex items-center gap-2">⚠️ Devoluções Atrasadas</h2>
              <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded-full">{atrasos.length}</span>
            </div>
            
            {loading ? (
              <p className="text-sm text-slate-500">Verificando...</p>
            ) : atrasos.length === 0 ? (
              <p className="text-sm text-slate-500 italic">Nenhum equipamento com devolução atrasada.</p>
            ) : (
              <div className="space-y-3">
                {atrasos.map(a => (
                  <div key={a.id} className="flex justify-between items-center bg-red-50 p-3 rounded-md border border-red-100">
                    <div>
                      <div className="font-bold text-sm text-slate-800">{a.equipamento_nome}</div>
                      <div className="text-xs text-slate-600">Com: <b>{a.funcionario_nome}</b></div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-red-600">Venceu em {brData(a.data_prev_retorno)}</div>
                      <Link to="/ordens-servico" className="text-[11px] text-sophi-500 hover:underline">Ver OS {a.numero_os}</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* ORÇAMENTOS PENDENTES (Só aparece para Agência/Admin) */}
          {isAgencia && (
            <Card className="border border-orange-200 bg-orange-50/20">
              <div className="flex justify-between items-center mb-4 border-b border-orange-100 pb-2">
                <h2 className="font-bold text-orange-700 flex items-center gap-2">⏳ Orçamentos Aguardando Aprovação</h2>
                <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-1 rounded-full">{pendentes.length}</span>
              </div>
              
              {loading ? (
                <p className="text-sm text-slate-500">Carregando...</p>
              ) : pendentes.length === 0 ? (
                <p className="text-sm text-slate-500 italic">Nenhum orçamento pendente de aprovação.</p>
              ) : (
                <div className="space-y-3">
                  {pendentes.map(p => (
                    <div key={p.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-3 rounded-md border border-orange-100 shadow-sm gap-3">
                      <div>
                        <div className="font-bold text-sm text-slate-800">OS {p.numero_os} - {p.equipamento_nome}</div>
                        <div className="text-xs text-slate-600">Entrada: {brData(p.data_entrada)} | Valor: <b className="text-sophi-600">{brMoeda(p.valor)}</b></div>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        <Button variant="secondary" className="flex-1 sm:flex-none px-3 py-1 text-xs text-green-700 bg-green-100 hover:bg-green-200" onClick={() => aprovarOrcamento(p.id)}>✓ Aprovar</Button>
                        <Button variant="secondary" className="flex-1 sm:flex-none px-3 py-1 text-xs text-red-700 bg-red-100 hover:bg-red-200" onClick={() => reprovarOrcamento(p.id)}>✕ Reprovar</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>

        {/* COLUNA DIREITA: ACESSOS RÁPIDOS */}
        <Card>
          <h2 className="font-bold text-slate-700 mb-4 border-b border-slate-100 pb-2">Ações Rápidas</h2>
          <div className="grid grid-cols-2 gap-3">
            
            {/* Abrir Nova OS (Apenas Oficina/Admin) */}
            {isOficina && (
              <Link to="/ordens-servico" className="p-4 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-center transition">
                <div className="text-2xl mb-1">📋</div>
                <div className="text-sm font-semibold text-slate-700">Abrir Nova OS</div>
              </Link>
            )}
            
            <Link to="/equipamentos" className="p-4 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-center transition">
              <div className="text-2xl mb-1">💻</div>
              <div className="text-sm font-semibold text-slate-700">Cadastrar Equipamento</div>
            </Link>

            {/* Gerenciar Usuários (Apenas Admin) */}
            {profile?.role === 'admin' && (
              <Link to="/usuarios" className="p-4 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 text-center transition col-span-2">
                <div className="text-2xl mb-1">🔐</div>
                <div className="text-sm font-semibold text-slate-700">Gerenciar Usuários do Sistema</div>
              </Link>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
