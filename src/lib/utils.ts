export const brData = (iso?: string | null) => {
  if (!iso) return '-'
  const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`
}
export const brMoeda = (v?: number | null) =>
  (v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
