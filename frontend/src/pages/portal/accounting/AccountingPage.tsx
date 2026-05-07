import React, { useState, useEffect, useRef } from 'react'
import { Icon, Modal, Input } from '../../../components/ui'
import { formatCurrency, formatDate } from '../../../utils/helpers'
import { transactionApi } from '../../../services/api'
import toast from 'react-hot-toast'

type TxnType = { id: string; date: string; description: string; amount: number; type: 'INCOME' | 'EXPENSE' | string; category: string; vat_amount: number; status: string }

const CATEGORIES = ['Sales', 'Services', 'Export Sales', 'Rent', 'Utilities', 'Salaries', 'Professional Fees', 'IT & Software', 'Cost of Sales', 'Marketing', 'Transport', 'Bank Charges', 'Other']
const statusStyle = (s: string) => ({ posted: 'badge-success', POSTED: 'badge-success', reconciled: 'badge-primary', pending: 'badge-warning', voided: 'badge-danger' }[s] || 'badge-neutral')

const AccountingPage: React.FC = () => {
  const [txns, setTxns] = useState<TxnType[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [filter, setFilter] = useState<'all' | 'INCOME' | 'EXPENSE'>('all')
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), description: '', amount: '', type: 'INCOME' as 'INCOME' | 'EXPENSE', category: 'Sales', vat_applicable: false })
  const importRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    try {
      const data = await transactionApi.list({ limit: 100 }) as TxnType[]
      setTxns(Array.isArray(data) ? data : [])
    } catch { toast.error('Could not load transactions') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const income = txns.filter(t => (t.type + '').toUpperCase() === 'INCOME').reduce((s, t) => s + t.amount, 0)
  const expense = txns.filter(t => (t.type + '').toUpperCase() === 'EXPENSE').reduce((s, t) => s + t.amount, 0)
  const filtered = txns.filter(t => (filter === 'all' || (t.type + '').toUpperCase() === filter) && (!search || t.description.toLowerCase().includes(search.toLowerCase())))

  const handleAdd = async () => {
    if (!form.date || !form.description || !form.amount) { toast.error('Date, description and amount are required'); return }
    setSaving(true)
    try {
      await transactionApi.create({ date: form.date, description: form.description, amount: parseFloat(form.amount), type: form.type, category: form.category, vat_applicable: form.vat_applicable })
      toast.success('Transaction saved to database')
      setShowAdd(false)
      setForm({ date: new Date().toISOString().slice(0, 10), description: '', amount: '', type: 'INCOME', category: 'Sales', vat_applicable: false })
      load()
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      toast.error(e.response?.data?.detail || 'Could not save transaction')
    } finally { setSaving(false) }
  }

  const handleImport = async (file: File) => {
    setImporting(true)
    try {
      await transactionApi.import(file)
      toast.success(`"${file.name}" imported successfully`)
      setShowImport(false)
      load()
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      toast.error(e.response?.data?.detail || 'Import failed — check file format')
    } finally { setImporting(false) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this transaction?')) return
    try { await transactionApi.delete(id); setTxns(p => p.filter(t => t.id !== id)); toast.success('Transaction deleted') }
    catch { toast.error('Could not delete') }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="page-title">Accounting</h1><p className="page-subtitle">All income, expenses and financial records from your database</p></div>
        <div className="flex gap-3">
          <button className="btn-secondary" onClick={() => setShowImport(true)}><Icon name="upload" size="sm" />Import</button>
          <button className="btn-secondary" onClick={() => transactionApi.exportCsv()}><Icon name="download" size="sm" />Export CSV</button>
          <button className="btn-primary" onClick={() => setShowAdd(true)}><Icon name="add" size="sm" />Add Transaction</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-5"><p className="text-xs font-semibold text-slate-500 uppercase mb-2">Total Income</p><p className="text-2xl font-extrabold text-green-600">{loading ? '...' : formatCurrency(income)}</p></div>
        <div className="card p-5"><p className="text-xs font-semibold text-slate-500 uppercase mb-2">Total Expenses</p><p className="text-2xl font-extrabold text-red-500">{loading ? '...' : formatCurrency(expense)}</p></div>
        <div className="card p-5"><p className="text-xs font-semibold text-slate-500 uppercase mb-2">Net Position</p><p className={`text-2xl font-extrabold ${income - expense >= 0 ? 'text-primary' : 'text-red-600'}`}>{loading ? '...' : formatCurrency(income - expense)}</p></div>
      </div>

      <div className="card">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48"><Icon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input-field pl-9" placeholder="Search transactions..." value={search} onChange={e => setSearch(e.target.value)} /></div>
          <div className="flex gap-2">
            {(['all', 'INCOME', 'EXPENSE'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} className={`tab-btn ${filter === f ? 'active' : ''}`}>{f === 'all' ? 'All' : f === 'INCOME' ? 'Income' : 'Expenses'}</button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="p-8 space-y-3">{[1, 2, 3, 4].map(i => <div key={i} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />)}</div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <Icon name="receipt_long" size="xl" className="block mx-auto mb-3 opacity-40" />
            <p className="font-semibold text-lg mb-1">No transactions yet</p>
            <p className="text-sm mb-4">Add your first transaction or import from CSV/Excel</p>
            <div className="flex justify-center gap-3">
              <button className="btn-secondary text-sm" onClick={() => setShowImport(true)}><Icon name="upload" size="sm" />Import CSV</button>
              <button className="btn-primary text-sm" onClick={() => setShowAdd(true)}><Icon name="add" size="sm" />Add Transaction</button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
                <th className="table-header">Date</th><th className="table-header">Description</th>
                <th className="table-header">Category</th><th className="table-header">Status</th>
                <th className="table-header">VAT</th><th className="table-header text-right">Amount</th>
                <th className="table-header w-10"></th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="table-cell text-slate-500">{formatDate(t.date)}</td>
                    <td className="table-cell font-semibold">{t.description}</td>
                    <td className="table-cell text-slate-500">{t.category || '—'}</td>
                    <td className="table-cell"><span className={statusStyle(t.status)}>{t.status || 'posted'}</span></td>
                    <td className="table-cell text-slate-500">{t.vat_amount > 0 ? formatCurrency(t.vat_amount) : '—'}</td>
                    <td className={`table-cell font-bold text-right ${(t.type + '').toUpperCase() === 'INCOME' ? 'text-green-600' : 'text-red-500'}`}>
                      {(t.type + '').toUpperCase() === 'INCOME' ? '+' : '-'}{formatCurrency(t.amount)}
                    </td>
                    <td className="table-cell">
                      <button className="btn-ghost p-1 text-red-400 hover:text-red-600" onClick={() => handleDelete(t.id)} title="Delete"><Icon name="delete" size="sm" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && txns.length > 0 && <div className="p-4 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-500">Showing {filtered.length} of {txns.length} transactions</div>}
      </div>

      {/* Add Transaction Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Transaction"
        footer={<><button className="btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button><button className="btn-primary" onClick={handleAdd} disabled={saving}>{saving ? 'Saving...' : 'Save Transaction'}</button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Date *" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            <div><label className="label">Type</label><select className="input-field" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as 'INCOME' | 'EXPENSE' }))}>
              <option value="INCOME">Income</option><option value="EXPENSE">Expense</option>
            </select></div>
          </div>
          <Input label="Description *" placeholder="e.g. Sales Revenue — January 2026" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Amount (GHS) *" type="number" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            <div><label className="label">Category</label><select className="input-field" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select></div>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="vat" className="w-4 h-4 accent-primary" checked={form.vat_applicable} onChange={e => setForm(f => ({ ...f, vat_applicable: e.target.checked }))} />
            <label htmlFor="vat" className="text-sm font-semibold cursor-pointer">VAT Applicable (15%)</label>
            {form.vat_applicable && form.amount && <span className="text-xs text-primary font-bold">+{formatCurrency(parseFloat(form.amount) * 0.15)}</span>}
          </div>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal open={showImport} onClose={() => setShowImport(false)} title="Import Transactions"
        footer={<><button className="btn-secondary" onClick={() => setShowImport(false)}>Cancel</button></>}>
        <div className="space-y-4">
          <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center"
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleImport(f) }}>
            {importing ? (
              <><div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" /><p className="font-semibold text-slate-600 dark:text-slate-400">Importing...</p></>
            ) : (
              <><Icon name="cloud_upload" size="xl" className="text-slate-300 block mx-auto mb-3" />
              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Drag & drop or click to select</p>
              <p className="text-sm text-slate-400 mb-4">Supports CSV and Excel (.xlsx, .xls)</p>
              <button className="btn-primary text-sm mx-auto" onClick={() => importRef.current?.click()}>
                <Icon name="folder_open" size="sm" />Choose File
              </button>
              <input ref={importRef} type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={e => { const f = e.target.files?.[0]; if (f) handleImport(f); e.target.value = '' }} /></>
            )}
          </div>
          <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl p-4">
            <p className="text-sm font-bold text-blue-700 dark:text-blue-400 mb-2">Required CSV columns:</p>
            <p className="text-xs text-blue-600 dark:text-blue-300 font-mono">date, description, amount, type (INCOME/EXPENSE), category, vat_applicable (true/false)</p>
            <button className="text-xs text-primary font-bold underline mt-2 block" onClick={() => transactionApi.downloadTemplate()}>
              Download Template CSV
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
export default AccountingPage
