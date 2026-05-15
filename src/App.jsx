import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth } from './lib/AuthContext'
import { getConfig } from './lib/config'
import ProtectedRoute from './components/ProtectedRoute'
import Sidebar from './components/Sidebar'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ClientesPage from './pages/clientes/ClientesPage'
import CatalogoPage from './pages/catalogo/CatalogoPage'
import VendasPage from './pages/vendas/VendasPage'
import PedidosPage from './pages/vendas/PedidosPage'
import NovaVenda from './pages/vendas/NovaVenda'
import VendaDetalhe from './pages/vendas/VendaDetalhe'
import FinanceiroPage from './pages/financeiro/FinanceiroPage'
import ComprasPage from './pages/compras/ComprasPage'
import FornecedoresPage from './pages/compras/FornecedoresPage'
import ConfigPage from './pages/ConfigPage'

function AppLayout() {
  const { loja } = useAuth()

  useEffect(() => {
    if (loja) {
      document.documentElement.style.setProperty('--brand-primary', loja.theme_primary || '#1A5FAB')
      document.documentElement.style.setProperty('--brand-secondary', loja.theme_secondary || '#0D3C6E')
    }
  }, [loja])

  return (
    <div className="flex h-screen bg-slate-100">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-4 pt-16 md:pt-6 md:p-6">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/pedidos" element={<PedidosPage />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/catalogo" element={<CatalogoPage />} />
          <Route path="/vendas" element={<VendasPage />} />
          <Route path="/vendas/nova" element={<NovaVenda />} />
          <Route path="/vendas/:id" element={<VendaDetalhe />} />
          <Route path="/compras" element={<ComprasPage />} />
          <Route path="/fornecedores" element={<FornecedoresPage />} />
          <Route path="/financeiro" element={<FinanceiroPage />} />
          <Route path="/config" element={<ConfigPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  )
}
