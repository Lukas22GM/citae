const KEY = 'citae_config'

export const CONFIG_DEFAULTS = {
  loja_nome: 'Citaê',
  loja_subtitulo: 'Blusas, t-shirts e camisaria',
  loja_endereco: 'Fortaleza - CE',
  loja_telefone: '',
  loja_email: '',
  loja_cnpj: '',
}

export function getConfig() {
  try {
    return { ...CONFIG_DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch { return { ...CONFIG_DEFAULTS } }
}

export function saveConfig(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}
