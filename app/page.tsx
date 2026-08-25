'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { ArrowLeft, ArrowRight, BarChart3, CreditCard, Home, Menu, PiggyBank, Plus, Receipt, Wallet, X } from 'lucide-react'

type Movement = { id: string; fecha: string; concepto: string; tipo: string; categoria: string; metodo_pago: string; importe: number; cuenta_id: string }
type Account = { id: string; nombre: string; tipo: string; objetivo_ahorro: number | null }
const supabase = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || '', process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '')
const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })

export default function Page() {
  const [section, setSection] = useState('Resumen')
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [movements, setMovements] = useState<Movement[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [loading, setLoading] = useState(true)
  const start = month.toISOString().slice(0, 10)
  const endDate = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const end = endDate.toISOString().slice(0, 10)

  const load = useCallback(async () => {
    setLoading(true)
    const db = supabase()
    const [{ data: m }, { data: a }] = await Promise.all([
      db.from('movimientos').select('*').gte('fecha', start).lte('fecha', end).order('fecha', { ascending: false }),
      db.from('cuentas').select('*').order('nombre'),
    ])
    setMovements((m || []) as Movement[])
    setAccounts((a || []) as Account[])
    setLoading(false)
  }, [start, end])
  useEffect(() => { load() }, [load])

  const income = movements.filter(m => m.importe > 0).reduce((n, m) => n + Number(m.importe), 0)
  const expenses = Math.abs(movements.filter(m => m.importe < 0).reduce((n, m) => n + Number(m.importe), 0))
  const balance = income - expenses
  const accountName = (id: string) => accounts.find(a => a.id === id)?.nombre || 'Cuenta'
  const nav = [['Resumen', Home], ['Movimientos', Receipt], ['Cuentas', Wallet], ['Presupuestos', BarChart3], ['Financiaciones', CreditCard]] as const
  const title = monthName.format(month).replace(/^./, c => c.toUpperCase())

  return <div className="min-h-screen bg-background text-foreground">
    <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-card p-5 transition-transform lg:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between pb-10"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"><PiggyBank /></span><b>finanzas<span className="text-primary">.</span></b></div><button className="lg:hidden" onClick={() => setMenu(false)} aria-label="Cerrar menú"><X /></button></div>
      <nav className="flex flex-col gap-2">{nav.map(([label, Icon]) => <button key={label} onClick={() => { setSection(label); setMenu(false) }} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${section === label ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}><Icon />{label}</button>)}</nav>
    </aside>
    {menu && <button aria-label="Cerrar menú" className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" onClick={() => setMenu(false)} />}
    <main className="lg:pl-64"><header className="flex min-h-20 items-center justify-between border-b border-border px-5 sm:px-8"><div className="flex items-center gap-3"><button className="lg:hidden" onClick={() => setMenu(true)} aria-label="Abrir menú"><Menu /></button><div><p className="text-sm text-muted-foreground">Tu espacio personal</p><h1 className="text-xl font-semibold">{section}</h1></div></div><button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><Plus /> <span className="hidden sm:inline">Añadir movimiento</span></button></header>
      <div className="mx-auto max-w-7xl p-5 sm:p-8">{section === 'Resumen' ? <>
        <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm font-medium text-primary">{title}</p><h2 className="mt-1 text-3xl font-semibold text-balance">Tu dinero, bajo control.</h2><p className="mt-2 text-muted-foreground">Registra tus movimientos y consulta cada mes.</p></div><div className="flex items-center gap-2 rounded-xl border border-border bg-card p-1"><button className="rounded-lg p-2 hover:bg-muted" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mes anterior"><ArrowLeft /></button><span className="min-w-32 text-center text-sm font-medium">{title}</span><button className="rounded-lg p-2 hover:bg-muted" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Mes siguiente"><ArrowRight /></button></div></div>
        <div className="mt-8 grid gap-4 md:grid-cols-3"><Kpi label="Balance del mes" value={money.format(balance)} /><Kpi label="Ingresos" value={money.format(income)} positive /><Kpi label="Gastos" value={money.format(expenses)} /></div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]"><Panel title={`Movimientos de ${title}`}>{loading ? <p className="py-10 text-center text-muted-foreground">Cargando...</p> : movements.length ? movements.slice(0, 8).map(m => <MovementRow key={m.id} movement={m} account={accountName(m.cuenta_id)} />) : <Empty onAdd={() => setOpen(true)} />}</Panel><Panel title="Tus cuentas">{accounts.length ? accounts.map(a => <div key={a.id} className="flex items-center justify-between border-t border-border py-4"><div><b className="text-sm">{a.nombre}</b><p className="text-xs text-muted-foreground">{a.tipo}</p></div><span className="text-sm text-muted-foreground">Sin movimientos</span></div>) : <EmptyAccounts />}</Panel></div>
      </> : <Panel title={section}><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-muted-foreground">Consulta y gestiona tus datos personales.</p></div><button onClick={() => section === 'Movimientos' ? setOpen(true) : section === 'Cuentas' ? setAccountOpen(true) : undefined} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><Plus /> Añadir</button></div>{section === 'Movimientos' && (movements.length ? movements.map(m => <MovementRow key={m.id} movement={m} account={accountName(m.cuenta_id)} />) : <Empty onAdd={() => setOpen(true)} />)}{section === 'Cuentas' && (accounts.length ? <div className="mt-5 flex flex-col">{accounts.map(a => <div key={a.id} className="flex items-center justify-between gap-4 border-t border-border py-4"><div><b className="text-sm">{a.nombre}</b><p className="text-xs text-muted-foreground">{a.tipo}{a.tipo === 'Ahorro' && a.objetivo_ahorro ? ` · Objetivo ${money.format(Number(a.objetivo_ahorro))}` : ''}</p></div><span className="text-sm text-muted-foreground">Sin movimientos</span></div>)}</div> : <EmptyAccounts />)}{section !== 'Movimientos' && section !== 'Cuentas' && <EmptyAccounts />}</Panel>}</div></main>
    {open && <AddMovement accounts={accounts} month={month} close={() => setOpen(false)} saved={() => { setOpen(false); load() }} />}{accountOpen && <AddAccount close={() => setAccountOpen(false)} saved={() => { setAccountOpen(false); load() }} />}
  </div>
}
function Kpi({ label, value, positive }: { label: string; value: string; positive?: boolean }) { return <div className="rounded-2xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><b className={`mt-2 block text-2xl ${positive ? 'text-primary' : ''}`}>{value}</b></div> }
function Panel({ title, children }: { title: string; children: React.ReactNode }) { return <section className="rounded-2xl border border-border bg-card p-5 sm:p-6"><h3 className="font-semibold">{title}</h3>{children}</section> }
function MovementRow({ movement, account }: { movement: Movement; account: string }) { return <div className="flex items-center justify-between gap-3 border-t border-border py-4"><div><b className="text-sm">{movement.concepto}</b><p className="text-xs text-muted-foreground">{movement.fecha} · {movement.categoria} · {account}</p></div><b className={movement.importe > 0 ? 'text-primary' : ''}>{movement.importe > 0 ? '+' : ''}{money.format(Number(movement.importe))}</b></div> }
function Empty({ onAdd }: { onAdd: () => void }) { return <div className="flex flex-col items-center gap-3 py-12 text-center"><p className="text-muted-foreground">No hay movimientos en este mes.</p><button onClick={onAdd} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">Añadir el primero</button></div> }
function EmptyAccounts() { return <p className="py-10 text-center text-muted-foreground">Aún no hay datos para mostrar.</p> }
function AddAccount({ close, saved }: { close: () => void; saved: () => void }) { const [name, setName] = useState(''); const [type, setType] = useState('Efectivo'); const [goal, setGoal] = useState(''); const submit = async (e: React.FormEvent) => { e.preventDefault(); if (!name.trim()) return; const { error } = await supabase().from('cuentas').insert({ nombre: name.trim(), tipo: type, objetivo_ahorro: type === 'Ahorro' && goal ? Number(goal) : null }); if (!error) saved() }; return <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-border bg-card p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Nueva cuenta</h2><button type="button" onClick={close} aria-label="Cerrar"><X /></button></div><div className="mt-5 flex flex-col gap-4"><input required placeholder="Nombre de la cuenta" value={name} onChange={e => setName(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2" /><select value={type} onChange={e => setType(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2"><option>Efectivo</option><option>Banco</option><option>Tarjeta</option><option>Ahorro</option></select>{type === 'Ahorro' && <input type="number" min="0" step="0.01" placeholder="Objetivo de ahorro (opcional)" value={goal} onChange={e => setGoal(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2" />}<button type="submit" className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">Guardar cuenta</button></div></form></div> }
function AddMovement({ accounts, month, close, saved }: { accounts: Account[]; month: Date; close: () => void; saved: () => void }) { const [concept, setConcept] = useState(''); const [amount, setAmount] = useState(''); const [type, setType] = useState('Gasto'); const [account, setAccount] = useState(accounts[0]?.id || ''); const submit = async (e: React.FormEvent) => { e.preventDefault(); const value = Math.abs(Number(amount)); if (!concept || !value || !account) return; await supabase().from('movimientos').insert({ fecha: new Date(month.getFullYear(), month.getMonth(), Math.min(new Date().getDate(), new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate())).toISOString().slice(0, 10), concepto: concept, tipo: type, categoria: 'Otros', metodo_pago: 'Tarjeta', importe: type === 'Ingreso' ? value : -value, cuenta_id: account }); saved() }; return <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"><form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-border bg-card p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Nuevo movimiento</h2><button type="button" onClick={close} aria-label="Cerrar"><X /></button></div><div className="mt-5 flex flex-col gap-4"><input required placeholder="Concepto" value={concept} onChange={e => setConcept(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2" /><input required type="number" step="0.01" min="0.01" placeholder="Importe" value={amount} onChange={e => setAmount(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2" /><select value={type} onChange={e => setType(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2"><option>Gasto</option><option>Ingreso</option><option>Ahorro</option></select><select required value={account} onChange={e => setAccount(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2"><option value="">Selecciona una cuenta</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select><button disabled={!accounts.length} className="rounded-lg bg-primary py-2 text-primary-foreground disabled:opacity-50">Guardar movimiento</button>{!accounts.length && <p className="text-center text-sm text-muted-foreground">Crea una cuenta primero desde Cuentas.</p>}</div></form></div> }
