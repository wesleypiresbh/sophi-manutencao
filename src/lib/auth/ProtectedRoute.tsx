import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, Role } from './AuthContext'

export default function ProtectedRoute({
  children, roles
}: { children: ReactNode; roles?: Role[] }) {
  const { session, profile, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="p-8 text-center text-slate-500">Carregando...</div>
  if (!session) return <Navigate to="/login" state={{ from: loc }} replace />
  if (roles && profile && !roles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />
  }
  return <>{children}</>
}
