import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '', process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '')
  if (!process.env.SHORTCUTS_API_KEY || request.headers.get('x-api-key') !== process.env.SHORTCUTS_API_KEY) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    const body = await request.json()
    const { fecha, concepto, tipo, categoria, metodo_pago, importe, cuenta_id, financiacion_id } = body
    if (!fecha || !concepto || !tipo || !categoria || !metodo_pago || typeof importe !== 'number' || !cuenta_id) return NextResponse.json({ error: 'Campos inválidos' }, { status: 400 })
    const { data, error } = await db.from('movimientos').insert({ fecha, concepto, tipo, categoria, metodo_pago, importe, cuenta_id, financiacion_id: financiacion_id || null }).select().single()
    if (error) return NextResponse.json({ error: 'No se pudo guardar el movimiento' }, { status: 500 })
    return NextResponse.json(data, { status: 201 })
  } catch { return NextResponse.json({ error: 'JSON inválido' }, { status: 400 }) }
}
