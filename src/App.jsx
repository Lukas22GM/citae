import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './lib/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Sidebar from './components/Sidebar'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ClientesPage from './pages/clientes/ClientesPage'
import CatalogoPage from './pages/catalogo/CatalogoPage'
import VendasPage from './pages/vendas/VendasPage'
import NovaVenda from './pages/vendas/NovaVenda'
import VendaDetalhe from './pages/vendas/VendaDetalhe'
import FinanceiroPage from './pages/financeiro/FinanceiroPage'
import ConfigPage from './pages/ConfigPage'

function AppLayout() {
  return (
    <div className="flex h-screen bg-[#F5F3F0]">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-4 pt-16 md:pt-6 md:p-6">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/catalogo" element={<CatalogoPage />} />
          <Route path="/vendas" element={<VendasPage />} />
          <Route path="/vendas/nova" element={<NovaVenda />} />
          <Route path="/vendas/:id" element={<VendaDetalhe />} />
          <Route path="/financeiro" element={<FinanceiroPage />} />
          <Route path="/config" element={<ConfigPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  const { session } = useAuth()
  const loading = session === undefined

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F3F0]">
      <p className="text-[#9E786B] text-sm">Carregando...</p>
    </div>
  )

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/dashboard" replace /> : <Login />} />
        <Route path="/*" element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  )
}
