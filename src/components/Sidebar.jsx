import { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, ShoppingBag, Package, Menu, X, LogOut, DollarSign, Settings, ClipboardList, Truck, Briefcase } from 'lucide-react'
import { useAuth } from '../lib/AuthContext'
import { getConfig } from '../lib/config'

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/pedidos', icon: ClipboardList, label: 'Pedidos' },
  { to: '/vendas', icon: ShoppingBag, label: 'Vendas' },
  { to: '/catalogo', icon: Package, label: 'Catálogo' },
  { to: '/compras', icon: Truck, label: 'Compras' },
  { to: '/fornecedores', icon: Briefcase, label: 'Fornecedores' },
  { to: '/clientes', icon: Users, label: 'Clientes' },
  { to: '/financeiro', icon: DollarSign, label: 'Financeiro' },
  { to: '/config', icon: Settings, label: 'Configurações' },
]

function NavItems({ onClose, onLogout }) {
  return (
    <>
      <nav className="flex-1 px-2 py-4 space-y-1">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[var(--brand-primary)] text-white shadow-lg shadow-black/20'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-2 pb-4">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/60 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut size={18} />
          Sair
        </button>
      </div>
    </>
  )
}

export default function Sidebar() {
  const [open, setOpen] = useState(false)
  const { loja, signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const LogoContainer = () => (
    <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
      <img src={loja?.logo_url || '/logo.png'} alt={loja?.nome} className="h-9 w-9 object-contain rounded" />
      <span className="font-black text-lg leading-tight uppercase tracking-tighter">{loja?.nome || 'Kyrus Ops'}</span>
    </div>
  )

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-[var(--brand-secondary)] text-white rounded-lg shadow-lg"
      >
        <Menu size={20} />
      </button>

      {open && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className="hidden md:flex w-56 flex-col bg-[var(--brand-secondary)] text-white shrink-0">
        <LogoContainer />
        <NavItems onLogout={handleLogout} />
        <div className="px-4 py-3 border-t border-white/10 text-[10px] font-bold text-white/40 text-center uppercase tracking-widest">
          {loja?.nome || 'Kyrus Ops'} © {new Date().getFullYear()}
        </div>
      </aside>

      <aside
        className={`md:hidden fixed top-0 left-0 z-50 h-full w-64 flex flex-col bg-[var(--brand-secondary)] text-white shadow-2xl transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <img src={loja?.logo_url || '/logo.png'} alt={loja?.nome} className="h-9 w-9 object-contain rounded" />
            <span className="font-black text-lg leading-tight uppercase tracking-tighter">{loja?.nome || 'Kyrus Ops'}</span>
          </div>
          <button onClick={() => setOpen(false)} className="text-white/60 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <NavItems onClose={() => setOpen(false)} onLogout={handleLogout} />
        <div className="px-4 py-3 border-t border-white/10 text-[10px] font-bold text-white/40 text-center uppercase tracking-widest">
          {loja?.nome || 'Kyrus Ops'} © {new Date().getFullYear()}
        </div>
      </aside>
    </>
  )
}
