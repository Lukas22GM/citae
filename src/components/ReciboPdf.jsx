import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer'
import { getConfig } from '../lib/config'

const getStyles = (config) => StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', fontSize: 10, color: '#333' },
  header: { borderBottomWidth: 2, borderBottomColor: config.theme_primary, paddingBottom: 12, marginBottom: 16 },
  loja: { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#1e293b' },
  sub: { fontSize: 9, color: '#64748b', marginTop: 2 },
  title: { fontSize: 14, fontFamily: 'Helvetica-Bold', color: config.theme_primary, marginBottom: 16, textAlign: 'center' },
  section: { marginBottom: 12 },
  sectionTitle: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, borderBottomWidth: 0.5, borderBottomColor: '#f1f5f9', paddingBottom: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { color: '#64748b', flex: 1 },
  value: { fontFamily: 'Helvetica-Bold', flex: 2, textAlign: 'right' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f1f5f9', padding: '5 6', borderRadius: 3, marginBottom: 3 },
  tableRow: { flexDirection: 'row', padding: '4 6', borderBottomWidth: 0.5, borderBottomColor: '#f1f5f9' },
  col1: { flex: 3 },
  col2: { flex: 1, textAlign: 'center' },
  col3: { flex: 1, textAlign: 'right' },
  col4: { flex: 1.5, textAlign: 'right' },
  colHead: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#64748b' },
  totalBox: { backgroundColor: config.theme_primary, borderRadius: 6, padding: '10 14', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  totalLabel: { color: '#f1f5f9', fontSize: 11 },
  totalValue: { color: '#fff', fontSize: 16, fontFamily: 'Helvetica-Bold' },
  footer: { position: 'absolute', bottom: 24, left: 40, right: 40, borderTopWidth: 0.5, borderTopColor: '#f1f5f9', paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { fontSize: 8, color: '#94a3b8' },
})

const fmt = (v) => Number(v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'

function Header({ config, styles }) {
  return (
    <View style={styles.header}>
      <Text style={styles.loja}>{config.loja_nome}</Text>
      <Text style={styles.sub}>{config.loja_subtitulo}</Text>
    </View>
  )
}

function Footer({ config, styles }) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerText}>{config.loja_endereco}</Text>
      <Text style={styles.footerText}>{config.loja_telefone} · {config.loja_email}</Text>
    </View>
  )
}

function ReciboPdfDoc({ venda, itens, cliente, config, styles }) {
  const subtotal = itens.reduce((a, i) => a + (i.preco_unitario * i.quantidade), 0)
  const desconto = parseFloat(venda.desconto) || 0

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Header config={config} styles={styles} />
        <Text style={styles.title}>Recibo de Venda</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações da Venda</Text>
          <View style={styles.row}><Text style={styles.label}>Número</Text><Text style={styles.value}>{venda.numero}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Data</Text><Text style={styles.value}>{fmtData(venda.data)}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Cliente</Text><Text style={styles.value}>{cliente?.nome ?? 'Consumidor Final'}</Text></View>
          {venda.forma_pagamento && <View style={styles.row}><Text style={styles.label}>Pagamento</Text><Text style={styles.value}>{venda.forma_pagamento}</Text></View>}
          <View style={styles.row}><Text style={styles.label}>Status</Text><Text style={styles.value}>{venda.status}</Text></View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Itens</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.col1, styles.colHead]}>Produto</Text>
            <Text style={[styles.col2, styles.colHead]}>Tam.</Text>
            <Text style={[styles.col3, styles.colHead]}>Qtd</Text>
            <Text style={[styles.col4, styles.colHead]}>Subtotal</Text>
          </View>
          {itens.map((item, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.col1}>{item.nome_produto}{item.cor ? ` · ${item.cor}` : ''}</Text>
              <Text style={styles.col2}>{item.tamanho || '—'}</Text>
              <Text style={styles.col3}>{item.quantidade}</Text>
              <Text style={styles.col4}>{fmt(item.preco_unitario * item.quantidade)}</Text>
            </View>
          ))}
        </View>

        {desconto > 0 && (
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4, paddingRight: 6 }}>
            <Text style={{ color: '#64748b', marginRight: 16 }}>Subtotal</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold' }}>{fmt(subtotal)}</Text>
          </View>
        )}
        {desconto > 0 && (
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4, paddingRight: 6 }}>
            <Text style={{ color: '#64748b', marginRight: 16 }}>Desconto</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', color: '#e53e3e' }}>- {fmt(desconto)}</Text>
          </View>
        )}

        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Total da Venda</Text>
          <Text style={styles.totalValue}>{fmt(venda.valor_total)}</Text>
        </View>

        {venda.observacoes && (
          <View style={{ marginTop: 14 }}>
            <Text style={styles.sectionTitle}>Observações</Text>
            <Text style={{ color: '#666' }}>{venda.observacoes}</Text>
          </View>
        )}

        <Footer config={config} styles={styles} />
      </Page>
    </Document>
  )
}

export async function downloadRecibo(venda, itens, cliente) {
  const config = getConfig()
  const styles = getStyles(config)
  const blob = await pdf(<ReciboPdfDoc venda={venda} itens={itens} cliente={cliente} config={config} styles={styles} />).toBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `recibo-${venda.numero}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}
