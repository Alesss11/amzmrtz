import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const corsHeaders = { 'Access-Control-Allow-Origin': '*' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: corsHeaders })

function authorized(request: NextRequest) {
  return Boolean(process.env.API_KEY) && request.headers.get('x-api-key') === process.env.API_KEY
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { ...corsHeaders, 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, x-api-key' } })
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return json({ ok: false, error: 'No autorizado' }, 401)
  const db = createClient(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '', process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '')
  const [{ data: finances, error: financeError }, { data: payments, error: paymentsError }] = await Promise.all([
    db.from('financiaciones').select('id,nombre,importe_total,numero_cuotas'),
    db.from('movimientos').select('financiacion_id,importe').eq('tipo', 'Pago financiación'),
  ])
  if (financeError || paymentsError) return json({ ok: false, error: 'No se pudo calcular la deuda' }, 500)
  const detalle = (finances || []).map((finance) => {
    const paid = (payments || []).filter((row) => row.financiacion_id === finance.id).reduce((sum, row) => sum + Math.abs(Number(row.importe)), 0)
    const pendiente = Math.max(0, Number(finance.importe_total) - paid)
    return { nombre: finance.nombre, pendiente, estado: pendiente <= 0 ? 'Pagada' : 'Activa' }
  })
  return json({ ok: true, deuda_total: detalle.reduce((sum, row) => sum + row.pendiente, 0), detalle })
}
