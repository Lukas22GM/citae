const cores = {
  'AGUARDANDO':        'bg-slate-100 text-slate-600 border-slate-200',
  'PEDIDO':           'bg-blue-100 text-blue-700 border-blue-200',
  'ENVIADO':          'bg-purple-100 text-purple-700 border-purple-200',
  'ENTREGUE':         'bg-indigo-100 text-indigo-700 border-indigo-200',
  'PENDENTE':         'bg-amber-100 text-amber-700 border-amber-200',
  'PAGO':             'bg-emerald-100 text-emerald-700 border-emerald-200',
  'CANCELADO':        'bg-rose-50 text-rose-500 border-rose-100',
}

export default function StatusBadge({ status }) {
  const label = status?.toUpperCase() || 'AGUARDANDO'
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${cores[label] ?? 'bg-slate-100 text-slate-500 border-slate-200'}`}>
      {label}
    </span>
  )
}
