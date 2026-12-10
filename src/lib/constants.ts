export const STATUS_OS = [
  'Recebido','Em análise','Aguardando aprovação','Em manutenção',
  'Pronto','Em uso (campo)','Devolvido (estoque)','Devolvido (manutenção)',
  'Extraviado','Pendente devolução','Entregue','Sem conserto'
] as const
export type StatusOS = typeof STATUS_OS[number]

export const CORES_STATUS: Record<string, string> = {
  'Recebido': '#6b7c93', 'Em análise': '#2980b9',
  'Aguardando aprovação': '#f39c12', 'Em manutenção': '#8e44ad',
  'Pronto': '#27ae60', 'Em uso (campo)': '#16a085',
  'Devolvido (estoque)': '#7f8c8d', 'Devolvido (manutenção)': '#d35400',
  'Extraviado': '#c0392b', 'Pendente devolução': '#e74c3c',
  'Entregue': '#16a085', 'Sem conserto': '#c0392b'
}
