import { createClient } from '@supabase/supabase-js'

const url = 'https://cnwrivlaginltqjshuha.supabase.co'
const key = 'sb_publishable_SOmH4bbG-MrnPgrjq-Olrg_Nt2kgOOG'

export const supabase = createClient(url, key)
