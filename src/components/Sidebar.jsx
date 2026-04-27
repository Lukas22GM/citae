import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, ShoppingBag, Package, Menu, X, LogOut, DollarSign, Settings } from 'lucide-react'
import { useAuth } from '../lib/AuthContext'

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/clientes', icon: Users, label: 'Clientes' },
  { to: '/vendas', icon: ShoppingBag, label: 'Vendas' },
  { to: '/catalogo', icon: Package, label: 'Catálogo' },
  { to: '/financeiro', icon: DollarSign, label: 'Financeiro' },
  { to: '/config', icon: Settings, label: 'Configurações' },
]

function NavItems({ onClose, onLogout }) {
  return (
    <>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#763F21] text-white'
                  : 'text-[#C6AA91] hover:bg-white/10 hover:text-white'
              }`
            }>
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-3 pb-4">
        <button onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#9E786B] hover:bg-white/10 hover:text-white transition-colors">
          <LogOut size={17} />
          Sair
        </button>
      </div>
    </>
  )
}

export default function Sidebar() {
  const [open, setOpen] = useState(false)
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => { await signOut(); navigate('/login') }

  return (
    <>
      <button onClick={() => setOpen(true)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-[#423936] text-white rounded-lg shadow-lg">
        <Menu size={20} />
      </button>

      {open && <div className="md:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setOpen(false)} />}

      <aside className="hidden md:flex w-56 flex-col bg-[#423936] text-white shrink-0">
        <div className="px-5 py-6 border-b border-white/10">
          <p className="text-[#C6AA91] text-xs tracking-widest uppercase mb-1">seu novo conceito de</p>
          <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>Citaê</h1>
        </div>
        <NavItems onLogout={handleLogout} />
        <div className="px-4 py-3 border-t border-white/10 text-xs text-[#9E786B] text-center">
          Citaê © {new Date().getFullYear()}
        </div>
      </aside>

      <aside className={`md:hidden fixed top-0 left-0 z-50 h-full w-64 flex flex-col bg-[#423936] text-white shadow-2xl transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-6 border-b border-white/10">
          <h1 className="text-2xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>Citaê</h1>
          <button onClick={() => setOpen(false)} className="text-[#9E786B] hover:text-white"><X size={20} /></button>
        </div>
        <NavItems onClose={() => setOpen(false)} onLogout={handleLogout} />
      </aside>
    </>
  )
}
