import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
export async function GET(request: NextRequest) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '', process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '')
  if (!process.env.SHORTCUTS_API_KEY || request.headers.get('x-api-key') !== process.env.SHORTCUTS_API_KEY) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await db.from('movimientos').select('importe,tipo')
  if (error) return NextResponse.json({ error: 'No se pudo calcular el balance' }, { status: 500 })
  const balance = (data || []).reduce((sum, row) => sum + Number(row.importe), 0)
  return NextResponse.json({ balance, currency: 'EUR', movimientos: data?.length || 0 })
}
