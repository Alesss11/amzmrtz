import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const corsHeaders = { 'Access-Control-Allow-Origin': '*' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: corsHeaders })
const unauthorized = () => json({ ok: false, error: 'No autorizado' }, 401)

function authorized(request: NextRequest) {
  return Boolean(process.env.API_KEY) && request.headers.get('x-api-key') === process.env.API_KEY
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { ...corsHeaders, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, x-api-key' } })
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return unauthorized()

  try {
    const body = await request.json() as Record<string, unknown>
    const allowed = ['fecha', 'concepto', 'tipo', 'categoria', 'metodo_pago', 'importe', 'cuenta', 'financiacion']
    if (Object.keys(body).some((key) => !allowed.includes(key))) return json({ ok: false, error: 'Campos no permitidos' }, 400)

    const { fecha, concepto, tipo, categoria, metodo_pago, importe, cuenta, financiacion } = body
    if (!tipo || typeof tipo !== 'string') return json({ ok: false, error: 'Falta el campo tipo' }, 400)
    if (typeof importe !== 'number' || !Number.isFinite(importe)) return json({ ok: false, error: 'Falta el campo importe' }, 400)
    if (!concepto || !categoria || !metodo_pago || !cuenta) return json({ ok: false, error: 'Faltan campos obligatorios' }, 400)

    const db = createClient(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '', process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '')
    const { data: account, error: accountError } = await db.from('cuentas').select('id').eq('nombre', String(cuenta)).maybeSingle()
    if (accountError || !account) return json({ ok: false, error: 'La cuenta no existe' }, 400)

    let financiacionId: string | null = null
    if (financiacion) {
      const { data: finance, error: financeError } = await db.from('financiaciones').select('id').eq('nombre', String(financiacion)).maybeSingle()
      if (financeError || !finance) return json({ ok: false, error: 'La financiación no existe' }, 400)
      financiacionId = finance.id
    }

    const normalizedAmount = (tipo === 'Gasto' || tipo === 'Pago financiación') ? -Math.abs(importe) : importe
    const { data, error } = await db.from('movimientos').insert({
      fecha: typeof fecha === 'string' && fecha ? fecha : new Date().toISOString().slice(0, 10),
      concepto: String(concepto), tipo, categoria: String(categoria), metodo_pago: String(metodo_pago),
      importe: normalizedAmount, cuenta_id: account.id, financiacion_id: financiacionId,
    }).select('id').single()

    if (error || !data) return json({ ok: false, error: 'No se pudo guardar el movimiento' }, 500)
    return json({ ok: true, id: data.id })
  } catch {
    return json({ ok: false, error: 'JSON inválido' }, 400)
  }
}
