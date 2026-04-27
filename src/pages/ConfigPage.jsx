import { useState } from 'react'
import { getConfig, saveConfig } from '../lib/config'

export default function ConfigPage() {
  const [form, setForm] = useState(getConfig())
  const [salvo, setSalvo] = useState(false)

  const set = (campo) => (e) => setForm(f => ({ ...f, [campo]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    saveConfig(form)
    setSalvo(true)
    setTimeout(() => setSalvo(false), 2000)
  }

  const input = 'w-full border border-[#C6AA91] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#763F21]'
  const label = 'block text-sm font-medium text-[#9E786B] mb-1'

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-[#423936] mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>Configurações</h1>
      <div className="bg-white rounded-2xl shadow-sm p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={label}>Nome da Loja</label>
            <input value={form.loja_nome} onChange={set('loja_nome')} className={input} />
          </div>
          <div>
            <label className={label}>Subtítulo / Slogan</label>
            <input value={form.loja_subtitulo} onChange={set('loja_subtitulo')} className={input} placeholder="Blusas, t-shirts e camisaria" />
          </div>
          <div>
            <label className={label}>Endereço</label>
            <input value={form.loja_endereco} onChange={set('loja_endereco')} className={input} placeholder="Fortaleza - CE" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={label}>Telefone / WhatsApp</label>
              <input value={form.loja_telefone} onChange={set('loja_telefone')} className={input} placeholder="(85) 90000-0000" />
            </div>
            <div>
              <label className={label}>Instagram</label>
              <input value={form.loja_instagram ?? ''} onChange={set('loja_instagram')} className={input} placeholder="@citae_store" />
            </div>
          </div>
          <div>
            <label className={label}>E-mail</label>
            <input type="email" value={form.loja_email} onChange={set('loja_email')} className={input} />
          </div>
          <div>
            <label className={label}>CNPJ / CPF</label>
            <input value={form.loja_cnpj} onChange={set('loja_cnpj')} className={input} />
          </div>
          <div className="flex justify-end pt-2">
            <button type="submit"
              className={`px-5 py-2 text-sm rounded-lg text-white font-medium transition-colors ${salvo ? 'bg-emerald-600' : 'bg-[#763F21] hover:bg-[#423936]'}`}>
              {salvo ? 'Salvo!' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
