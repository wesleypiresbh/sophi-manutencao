import { Link } from 'react-router-dom'
export default function NotFound() {
  return (
    <div className="min-h-full flex flex-col items-center justify-center gap-3">
      <div className="text-5xl">?</div>
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <Link to="/" className="text-sophi-500 font-semibold">Voltar</Link>
    </div>
  )
}
