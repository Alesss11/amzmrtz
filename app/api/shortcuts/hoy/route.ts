import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
export async function GET(request: NextRequest) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '', process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '')
  if (!process.env.SHORTCUTS_API_KEY || request.headers.get('x-api-key') !== process.env.SHORTCUTS_API_KEY) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const today = new Date().toISOString().slice(0, 10)
  const { data, error } = await db.from('movimientos').select('*').eq('fecha', today).order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: 'No se pudieron consultar los movimientos' }, { status: 500 })
  return NextResponse.json({ fecha: today, movimientos: data || [], total: (data || []).reduce((sum, row) => sum + Number(row.importe), 0) })
}
