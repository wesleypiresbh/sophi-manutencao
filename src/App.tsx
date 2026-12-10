import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './lib/auth/AuthContext'
import ProtectedRoute from './lib/auth/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import Login from './pages/Login'
import ChangePassword from './pages/ChangePassword'
import Dashboard from './pages/Dashboard'
import Equipamentos from './pages/Equipamentos'
import OrdensServico from './pages/OrdensServico'
import Funcionarios from './pages/Funcionarios'
import Usuarios from './pages/Usuarios'
import Servicos from './pages/Servicos' // <-- Importação nova
import NotFound from './pages/NotFound'

export default function App() {
  const { profile, loading } = useAuth()

  if (loading) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>

  if (profile?.must_change_password) {
    return <ChangePassword />
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/equipamentos" element={<Equipamentos />} />
        <Route path="/ordens-servico" element={<OrdensServico />} />
        <Route path="/funcionarios" element={<Funcionarios />} />
        <Route path="/usuarios" element={
          <ProtectedRoute roles={['admin']}><Usuarios /></ProtectedRoute>
        } />
        {/* Rota nova de Serviços */}
        <Route path="/servicos" element={
          <ProtectedRoute roles={['admin']}><Servicos /></ProtectedRoute>
        } />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
