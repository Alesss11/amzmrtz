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
  const [{ data: accounts, error: accountsError }, { data: movements, error: movementsError }] = await Promise.all([
    db.from('cuentas').select('id,nombre'), db.from('movimientos').select('cuenta_id,importe'),
  ])
  if (accountsError || movementsError) return json({ ok: false, error: 'No se pudo calcular el saldo' }, 500)
  const detalle = (accounts || []).map((account) => ({ cuenta: account.nombre, saldo: (movements || []).filter((row) => row.cuenta_id === account.id).reduce((sum, row) => sum + Number(row.importe), 0) }))
  return json({ ok: true, saldo_total: detalle.reduce((sum, row) => sum + row.saldo, 0), detalle })
}
