import React, { useState, useEffect } from 'react'
import { Icon, Modal } from '../../../components/ui'
import { formatCurrency, calcPAYE } from '../../../utils/helpers'
import { employeeApi, taxApi } from '../../../services/api'
import { useTaxRates } from '../../../hooks/useTaxRates'
import toast from 'react-hot-toast'

// PAYE bands are loaded from useTaxRates hook below - no hardcoded values

const PAYEPage: React.FC = () => {
  const [employees, setEmployees] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [month, setMonth] = useState(new Date().toLocaleDateString('en-GH', { month: 'long', year: 'numeric' }))
  const [showAdd, setShowAdd] = useState(false)
  const [showPayslip, setShowPayslip] = useState<any | null>(null)
  const [form, setForm] = useState({ name: '', staff_id: '', tin: '', basic_salary: '', email: '', phone: '', ssnit_number: '' })
  const { rates } = useTaxRates()
  const payeBands = rates.filter((r: any) => r.category === 'PAYE')

  const load = async () => {
    setLoading(true)
    try { const d = await employeeApi.list() as any[]; setEmployees(Array.isArray(d) ? d : []) }
    catch { toast.error('Could not load employees') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const withCalc = employees.map(e => {
    const basic = Number(e.basic_salary) || 0
    const calc = calcPAYE(basic)
    return { ...e, gross: basic, paye: calc.tax, ssnit: calc.ssnit, net: calc.net }
  })

  const totals = (() => {
    let gross = 0, paye = 0, ssnit = 0, net = 0
    for (const e of withCalc) {
      gross += Number(e.gross) || 0
      paye += Number(e.paye) || 0
      ssnit += Number(e.ssnit) || 0
      net += Number(e.net) || 0
    }
    return { gross, paye, ssnit, net }
  })()

  const handleAdd = async () => {
    if (!form.name || !form.basic_salary) { toast.error('Name and basic salary required'); return }
    setSaving(true)
    try {
      await employeeApi.create({ ...form, basic_salary: parseFloat(form.basic_salary), employment_type: 'full_time', is_active: true })
      toast.success(`${form.name} added to payroll`)
      setShowAdd(false); setForm({ name: '', staff_id: '', tin: '', basic_salary: '', email: '', phone: '', ssnit_number: '' })
      load()
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Could not add employee') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="page-title">PAYE Processing</h1><p className="page-subtitle">2026 Ghana tax bands — employees loaded from database</p></div>
        <div className="flex items-center gap-3">
          <select className="input-field w-44" value={month} onChange={e => setMonth(e.target.value)}>
            {['January 2026','February 2026','March 2026','April 2026','May 2026','June 2026','July 2026','August 2026','September 2026','October 2026','November 2026','December 2026'].map(m => <option key={m}>{m}</option>)}
          </select>
          <button className="btn-primary" onClick={() => setShowAdd(true)}><Icon name="person_add" size="sm" />Add Employee</button>
        </div>
      </div>

      {/* Tax bands */}
      {payeBands.length > 0 && (
        <div className="card p-5">
          <h3 className="font-bold mb-3 text-slate-900 dark:text-white">2026 PAYE Tax Bands <span className="text-xs text-primary font-semibold">(from database)</span></h3>
          <div className="flex flex-wrap gap-2">
            {payeBands.map((b: any) => (
              <span key={b.key} className="badge-neutral text-xs">{b.name}: {b.rate}%</span>
            ))}
          </div>
        </div>
      )}

      {/* Summary */}
      {withCalc.length > 0 && (
        <div className="grid grid-cols-4 gap-4">
          {[['Total Gross', totals.gross, 'text-slate-900 dark:text-white'], ['Total PAYE', totals.paye, 'text-primary'], ['Total SSNIT', totals.ssnit, 'text-amber-600'], ['Total Net', totals.net, 'text-green-600']].map(([l, v, c]) => (
            <div key={String(l)} className="card p-4 text-center"><p className="text-xs text-slate-500 uppercase font-semibold mb-1">{l}</p><p className={`text-xl font-extrabold ${c}`}>{formatCurrency(Number(v))}</p></div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i=><div key={i} className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"/>)}</div>
      ) : withCalc.length === 0 ? (
        <div className="card p-16 text-center text-slate-400">
          <Icon name="people" size="xl" className="block mx-auto mb-3 opacity-40"/>
          <p className="font-semibold text-lg mb-1">No employees yet</p>
          <p className="text-sm mb-4">Add employees to start processing PAYE</p>
          <button className="btn-primary mx-auto" onClick={() => setShowAdd(true)}><Icon name="person_add" size="sm"/>Add First Employee</button>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
              <th className="table-header">Employee</th><th className="table-header">Staff ID</th>
              <th className="table-header">Gross (GHS)</th><th className="table-header">PAYE</th>
              <th className="table-header">SSNIT</th><th className="table-header">Net Pay</th>
              <th className="table-header">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {withCalc.map(e => (
                <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="table-cell"><p className="font-semibold">{e.name}</p>{!e.tin && <p className="text-xs text-amber-500">⚠ No TIN</p>}</td>
                  <td className="table-cell text-slate-500">{e.staff_id || '—'}</td>
                  <td className="table-cell font-semibold">{formatCurrency(e.gross)}</td>
                  <td className="table-cell text-primary font-semibold">{formatCurrency(e.paye)}</td>
                  <td className="table-cell text-amber-600 font-semibold">{formatCurrency(e.ssnit)}</td>
                  <td className="table-cell text-green-600 font-extrabold">{formatCurrency(e.net)}</td>
                  <td className="table-cell"><button className="btn-ghost text-xs" onClick={() => setShowPayslip(e)}><Icon name="receipt" size="sm"/>Payslip</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Employee Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Employee"
        footer={<><button className="btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button><button className="btn-primary" onClick={handleAdd} disabled={saving}>{saving ? 'Saving...' : 'Add Employee'}</button></>}>
        <div className="space-y-4 grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Full Name *</label><input className="input-field" placeholder="Kwame Asante" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}/></div>
          <div><label className="label">Staff ID</label><input className="input-field" placeholder="EMP-001" value={form.staff_id} onChange={e => setForm(f => ({ ...f, staff_id: e.target.value }))}/></div>
          <div><label className="label">TIN</label><input className="input-field" placeholder="P001234567" value={form.tin} onChange={e => setForm(f => ({ ...f, tin: e.target.value }))}/></div>
          <div><label className="label">Basic Salary (GHS/month) *</label><input className="input-field" type="number" placeholder="5000" value={form.basic_salary} onChange={e => setForm(f => ({ ...f, basic_salary: e.target.value }))}/></div>
          <div><label className="label">SSNIT Number</label><input className="input-field" placeholder="SSNIT-001234" value={form.ssnit_number} onChange={e => setForm(f => ({ ...f, ssnit_number: e.target.value }))}/></div>
          <div><label className="label">Email</label><input className="input-field" type="email" placeholder="kwame@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}/></div>
          <div><label className="label">Phone</label><input className="input-field" placeholder="+233 20 000 0000" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}/></div>
        </div>
      </Modal>

      {/* Payslip Modal */}
      <Modal open={!!showPayslip} onClose={() => setShowPayslip(null)} title={`Payslip — ${showPayslip?.name}`}
        footer={<><button className="btn-secondary" onClick={() => setShowPayslip(null)}>Close</button><button className="btn-primary" onClick={() => { toast.success('Payslip ready — connect printer or save as PDF'); window.print() }}>Print / Save PDF</button></>}>
        {showPayslip && (
          <div className="space-y-3">
            <div className="bg-primary/10 rounded-xl p-4 text-center"><p className="font-black text-primary">PAYSLIP — {month}</p></div>
            <div className="grid grid-cols-2 gap-3">
              {[['Employee', showPayslip.name], ['Staff ID', showPayslip.staff_id || '—'], ['TIN', showPayslip.tin || 'Not provided'], ['SSNIT No.', showPayslip.ssnit_number || 'Not provided']].map(([l, v]) => <div key={l}><p className="text-xs text-slate-500">{l}</p><p className="font-semibold">{v}</p></div>)}
            </div>
            <div className="space-y-2 border-t pt-3">
              {[['Gross Salary', showPayslip.gross, 'text-slate-900 dark:text-white'], ['PAYE Tax', showPayslip.paye, 'text-red-500'], ['SSNIT (5.5%)', showPayslip.ssnit, 'text-amber-600'], ['Net Pay', showPayslip.net, 'text-green-600 text-xl']].map(([l, v, c]) => (
                <div key={String(l)} className="flex justify-between"><span className="text-slate-500 text-sm">{l}</span><span className={`font-extrabold ${c}`}>{formatCurrency(Number(v))}</span></div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
export default PAYEPage
