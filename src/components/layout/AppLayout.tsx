import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth/AuthContext'
import Button from '../ui/Button'

const NAV = [
  { to: '/dashboard',      label: '📊 Dashboard',          roles: ['admin','oficina','agencia'] },
  { to: '/equipamentos',   label: '💻 Equipamentos',       roles: ['admin','oficina','agencia'] },
  { to: '/ordens-servico', label: '📋 Ordens de Serviço',  roles: ['admin','oficina','agencia'] },
  { to: '/funcionarios',   label: '👥 Funcionários',       roles: ['admin','oficina','agencia'] },
  { to: '/servicos',       label: '🛠️ Serviços',           roles: ['admin'] }, // <-- Menu novo
  { to: '/usuarios',       label: '🔐 Usuários',           roles: ['admin'] }
] as const

export default function AppLayout() {
  const { profile, signOut } = useAuth()
  const nav = useNavigate()
  return (
    <div className="min-h-full flex">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-5 border-b border-slate-100">
          <h1 className="text-lg font-bold text-sophi-500">Sophi Manutenção</h1>
          <p className="text-xs text-slate-500 mt-1">Gestão de notebooks</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV.filter(n => !profile || n.roles.includes(profile.role as any)).map(n => (
            <NavLink key={n.to} to={n.to}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-md text-sm font-medium ${isActive
                  ? 'bg-sophi-50 text-sophi-600'
                  : 'text-slate-600 hover:bg-slate-50'}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-100 text-sm">
          <div className="font-semibold truncate">{profile?.nome || '-'}</div>
          <div className="text-xs text-slate-500 capitalize mb-2">{profile?.role}</div>
          <Button variant="ghost" className="w-full"
            onClick={async () => { await signOut(); nav('/login') }}>
            Sair
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto"><Outlet /></main>
    </div>
  )
}
