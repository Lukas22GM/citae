import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer'
import { getConfig } from '../lib/config'

const getStyles = (config) => StyleSheet.create({
  page: { padding: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  etiqueta: {
    width: 140,
    height: 80,
    borderWidth: 0.5,
    borderColor: '#e2e8f0',
    borderRadius: 4,
    padding: 8,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  nome: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#1e293b' },
  grade: { fontSize: 7, color: '#64748b', marginTop: 2 },
  preco: { fontSize: 12, fontFamily: 'Helvetica-Bold', color: config.theme_primary, marginTop: 4 },
  codigo: { fontSize: 6, color: '#94a3b8', textAlign: 'right', marginTop: 'auto' },
})

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function EtiquetaDoc({ produto, variacoes, styles }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {variacoes.map(v => (
          <View key={v.id} style={styles.etiqueta}>
            <View>
              <Text style={styles.nome}>{produto.nome}</Text>
              <Text style={styles.grade}>{v.tamanho}{v.cor ? ` · ${v.cor}` : ''}</Text>
              <Text style={styles.preco}>{fmt(produto.preco_venda)}</Text>
            </View>
            <Text style={styles.codigo}>CÓD: {v.id}</Text>
          </View>
        ))}
      </Page>
    </Document>
  )
}

export async function downloadEtiquetas(produto, variacoes) {
  const config = getConfig()
  const styles = getStyles(config)
  const blob = await pdf(<EtiquetaDoc produto={produto} variacoes={variacoes} styles={styles} />).toBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `etiquetas-${produto.nome}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}
