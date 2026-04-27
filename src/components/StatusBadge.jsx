const cores = {
  'Paga':      'bg-emerald-100 text-emerald-700',
  'Pendente':  'bg-amber-100 text-amber-700',
  'Cancelada': 'bg-red-100 text-red-600',
  'Troca':     'bg-purple-100 text-purple-700',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cores[status] ?? 'bg-stone-100 text-stone-500'}`}>
      {status}
    </span>
  )
}
