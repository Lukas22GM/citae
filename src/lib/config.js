const KEY = 'kyrus_store_config'

export const CONFIG_DEFAULTS = {
  loja_nome: 'Kyrus Ops',
  loja_subtitulo: 'Sistema de Gestão de Vendas',
  loja_endereco: 'Fortaleza - CE',
  loja_telefone: '',
  loja_email: '',
  loja_cnpj: '',
  theme_primary: '#1A5FAB',
  theme_secondary: '#0D3C6E',
  logo_url: '/logo.png'
}

export function getConfig() {
  try {
    return { ...CONFIG_DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch { return { ...CONFIG_DEFAULTS } }
}

export function saveConfig(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}
