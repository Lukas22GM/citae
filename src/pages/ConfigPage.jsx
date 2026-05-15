import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../lib/AuthContext'
import { supabase } from '../lib/supabase'
import { ImagePlus, Loader2 } from 'lucide-react'

export default function ConfigPage() {
  const { loja, lojaId } = useAuth()
  const fileInputRef = useRef(null)
  const [form, setForm] = useState({
    nome: '',
    slug: '',
    custom_domain: '',
    logo_url: '',
    banner_url: '',
    theme_primary: '#1A5FAB',
    theme_secondary: '#0D3C6E',
    theme_radius: '1.5rem',
    theme_font: 'sans',
    telefone: '',
    endereco: '',
    email: '',
    cnpj: ''
  })
  const [subindo, setSubindo] = useState(false)
  const [subindoBanner, setSubindoBanner] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [salvo, setSalvo] = useState(false)

  useEffect(() => {
    if (loja) {
      setForm({
        nome: loja.nome || '',
        slug: loja.slug || '',
        custom_domain: loja.custom_domain || '',
        logo_url: loja.logo_url || '',
        banner_url: loja.banner_url || '',
        theme_primary: loja.theme_primary || '#1A5FAB',
        theme_secondary: loja.theme_secondary || '#0D3C6E',
        theme_radius: loja.theme_radius || '1.5rem',
        theme_font: loja.theme_font || 'sans',
        telefone: loja.telefone || '',
        endereco: loja.endereco || '',
        email: loja.email || '',
        cnpj: loja.cnpj || ''
      })
    }
  }, [loja])

  const set = (campo) => (e) => setForm(f => ({ ...f, [campo]: e.target.value }))

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !lojaId) return

    setSubindo(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${lojaId}/logo-${Math.random()}.${fileExt}`
      const filePath = `logos/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('public')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('public')
        .getPublicUrl(filePath)

      setForm(f => ({ ...f, logo_url: publicUrl }))
    } catch (err) {
      alert('Erro ao subir imagem: ' + err.message)
    } finally {
      setSubindo(false)
    }
  }

  const handleUploadBanner = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !lojaId) return

    setSubindoBanner(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${lojaId}/banner-${Math.random()}.${fileExt}`
      const filePath = `banners/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('public')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('public')
        .getPublicUrl(filePath)

      setForm(f => ({ ...f, banner_url: publicUrl }))
    } catch (err) {
      alert('Erro ao subir banner: ' + err.message)
    } finally {
      setSubindoBanner(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!lojaId) return
    
    setSalvando(true)
    try {
      const { error } = await supabase
        .from('lojas')
        .update({
          nome: form.nome,
          slug: form.slug.toLowerCase().trim().replace(/\s+/g, '-'),
          custom_domain: form.custom_domain.toLowerCase().trim(),
          logo_url: form.logo_url,
          banner_url: form.banner_url,
          theme_primary: form.theme_primary,
          theme_secondary: form.theme_secondary,
          theme_radius: form.theme_radius,
          theme_font: form.theme_font,
          telefone: form.telefone,
          endereco: form.endereco,
          email: form.email,
          cnpj: form.cnpj
        })
        .eq('id', lojaId)

      if (error) throw error

      document.documentElement.style.setProperty('--brand-primary', form.theme_primary)
      document.documentElement.style.setProperty('--brand-secondary', form.theme_secondary)
      document.documentElement.style.setProperty('--brand-radius', form.theme_radius)
      
      setSalvo(true)
      setTimeout(() => setSalvo(false), 2000)
    } catch (err) {
      alert('Erro ao salvar: ' + err.message)
    } finally {
      setSalvando(false)
    }
  }

  const input = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)] bg-white'
  const label = 'block text-sm font-medium text-slate-600 mb-1.5'

  if (!loja) return <p className="p-10 text-slate-500">Carregando configurações...</p>

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-black text-[var(--brand-secondary)] uppercase tracking-tighter">Configurações</h1>
      <div className="bg-white rounded-2xl shadow-sm p-8 border border-slate-100">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">Informações da Loja</h2>
              <div>
                <label className={label}>Nome da Loja</label>
                <input value={form.nome} onChange={set('nome')} className={input} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label}>Slug da Loja (Subdomínio)</label>
                  <input value={form.slug} onChange={set('slug')} className={input} placeholder="ex: minha-loja" />
                </div>
                <div>
                  <label className={label}>Domínio Personalizado</label>
                  <input value={form.custom_domain} onChange={set('custom_domain')} className={input} placeholder="ex: www.minhaloja.com.br" />
                </div>
              </div>
              <div>
                <label className={label}>Endereço</label>
                <input value={form.endereco} onChange={set('endereco')} className={input} placeholder="Fortaleza - CE" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label}>Telefone / WhatsApp</label>
                  <input value={form.telefone} onChange={set('telefone')} className={input} placeholder="(85) 9 0000-0000" />
                </div>
                <div>
                   <label className={label}>CNPJ / CPF</label>
                   <input value={form.cnpj} onChange={set('cnpj')} className={input} />
                </div>
              </div>
              <div>
                <label className={label}>E-mail de Contato</label>
                <input type="email" value={form.email} onChange={set('email')} className={input} />
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">Identidade Visual (White-Label)</h2>
              
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className={label}>Logo da Empresa</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shrink-0 relative">
                      {form.logo_url ? <img src={form.logo_url} className="w-full h-full object-contain" /> : <ImagePlus size={24} className="text-slate-300" />}
                      {subindo && <div className="absolute inset-0 bg-white/80 flex items-center justify-center"><Loader2 size={20} className="animate-spin text-[var(--brand-primary)]" /></div>}
                    </div>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[10px] font-black uppercase text-blue-600 hover:underline">Alterar</button>
                    <input type="file" ref={fileInputRef} onChange={handleUploadLogo} accept="image/*" className="hidden" />
                  </div>
                </div>

                <div>
                  <label className={label}>Banner do Site (Capa)</label>
                  <div className="flex items-center gap-4">
                    <div className="w-32 h-20 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shrink-0 relative">
                      {form.banner_url ? <img src={form.banner_url} className="w-full h-full object-cover" /> : <ImagePlus size={24} className="text-slate-300" />}
                      {subindoBanner && <div className="absolute inset-0 bg-white/80 flex items-center justify-center"><Loader2 size={20} className="animate-spin text-[var(--brand-primary)]" /></div>}
                    </div>
                    <button type="button" onClick={() => { const i = document.createElement('input'); i.type='file'; i.accept='image/*'; i.onchange=handleUploadBanner; i.click() }} className="text-[10px] font-black uppercase text-blue-600 hover:underline">Alterar</button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label}>Cor Primária</label>
                  <div className="flex gap-2">
                    <input type="color" value={form.theme_primary} onChange={set('theme_primary')} className="h-10 w-12 rounded-lg border border-slate-200 cursor-pointer" />
                    <input value={form.theme_primary} onChange={set('theme_primary')} className={input} />
                  </div>
                </div>
                <div>
                  <label className={label}>Cor Secundária</label>
                  <div className="flex gap-2">
                    <input type="color" value={form.theme_secondary} onChange={set('theme_secondary')} className="h-10 w-12 rounded-lg border border-slate-200 cursor-pointer" />
                    <input value={form.theme_secondary} onChange={set('theme_secondary')} className={input} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label}>Estilo das Bordas</label>
                  <select value={form.theme_radius} onChange={set('theme_radius')} className={input}>
                    <option value="0px">Quadrado (Luxo)</option>
                    <option value="0.5rem">Leve (Clássico)</option>
                    <option value="1rem">Arredondado (Moderno)</option>
                    <option value="2rem">Muito Redondo (Tech)</option>
                  </select>
                </div>
                <div>
                  <label className={label}>Estilo da Fonte</label>
                  <select value={form.theme_font} onChange={set('theme_font')} className={input}>
                    <option value="sans">Sem Serifa (Moderna)</option>
                    <option value="serif">Serifada (Elegante)</option>
                    <option value="mono">Mono (Técnica)</option>
                  </select>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 mt-2">
                 <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Preview do Estilo</p>
                 <div className="flex items-center justify-center p-4 bg-white border border-slate-200" style={{ borderRadius: form.theme_radius }}>
                    <p className={`text-sm font-bold text-slate-900 ${form.theme_font === 'serif' ? 'font-serif' : form.theme_font === 'mono' ? 'font-mono' : 'font-sans'}`}>Exemplo de Botão ou Card</p>
                 </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
            <button type="submit" disabled={salvando}
              className={`w-full px-5 py-4 rounded-xl text-xs font-black uppercase tracking-widest text-white transition-all shadow-lg ${salvo ? 'bg-emerald-600 shadow-emerald-900/10' : 'bg-[var(--brand-primary)] hover:brightness-110 shadow-blue-900/10'} disabled:opacity-50`}>
              {salvando ? 'Salvando...' : salvo ? 'Configurações Salvas!' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
