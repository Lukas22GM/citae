import { useState } from 'react'
import { Plus, Pencil, Search, Users, Phone, ShieldCheck, X } from 'lucide-react'
import { useFornecedores } from '../../hooks/useFornecedores'
import Modal from '../../components/Modal'

export default function FornecedoresPage() {
  const { fornecedores, loading, salvar, arquivar } = useFornecedores()
  const [busca, setBusca] = useState('')
  const [modal, setModal] = useState(null)

  const filtrados = fornecedores.filter(f => 
    f.nome.toLowerCase().includes(busca.toLowerCase()) || 
    (f.cnpj || '').includes(busca)
  )

  const handleSalvar = async (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const dados = {
      id: modal.id,
      nome: formData.get('nome'),
      contato: formData.get('contato'),
      cnpj: formData.get('cnpj')
    }
    await salvar(dados)
    setModal(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Fornecedores</h1>
          <p className="text-sm text-slate-500 font-medium">Gerencie as empresas de onde você compra mercadorias</p>
        </div>
        <button onClick={() => setModal({})} className="flex items-center justify-center gap-2 bg-[var(--brand-primary)] text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)] transition-all shadow-lg shadow-blue-900/10 min-w-[180px]">
          <Plus size={18} /> Novo Fornecedor
        </button>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar fornecedor por nome ou CNPJ..."
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-500 transition-all bg-white" />
      </div>

      {loading ? <p className="text-slate-400 animate-pulse">Carregando...</p> : (
        <div className="grid gap-3">
          {filtrados.map(f => (
            <div key={f.id} className="bg-white p-4 rounded-xl border border-transparent hover:border-slate-200 transition-all flex items-center gap-4 group">
              <div className="p-3 bg-slate-50 rounded-xl text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                <Users size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-slate-900">{f.nome}</h3>
                <div className="flex gap-4 mt-1">
                  {f.cnpj && <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1"><ShieldCheck size={10} /> {f.cnpj}</p>}
                  {f.contato && <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1"><Phone size={10} /> {f.contato}</p>}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setModal(f)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"><Pencil size={18} /></button>
                <button onClick={() => confirm('Arquivar fornecedor?') && arquivar(f.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"><X size={18} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal title={modal.id ? 'Editar Fornecedor' : 'Novo Fornecedor'} onClose={() => setModal(null)}>
          <form onSubmit={handleSalvar} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Nome da Empresa / Fornecedor</label>
              <input name="nome" defaultValue={modal.nome} required className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">CNPJ</label>
                <input name="cnpj" defaultValue={modal.cnpj} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Contato / Telefone</label>
                <input name="contato" defaultValue={modal.contato} className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => setModal(null)} className="flex-1 px-4 py-3 border border-slate-200 text-slate-500 rounded-xl text-xs font-black uppercase tracking-widest">Cancelar</button>
              <button type="submit" className="flex-1 px-4 py-3 bg-[var(--brand-primary)] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[var(--brand-secondary)]">Salvar Fornecedor</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
