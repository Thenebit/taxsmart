import React, { useState, useRef, useEffect } from 'react'
import { cn } from '../../utils/helpers'

// ─── Icon ─────────────────────────────────────────────────────────────────────
export const Icon: React.FC<{ name: string; className?: string; size?: 'sm'|'md'|'lg'|'xl'; filled?: boolean }> = ({ name, className = '', size = 'md', filled }) => {
  const sizes = { sm: 'text-base', md: 'text-xl', lg: 'text-2xl', xl: 'text-4xl' }
  return <span className={cn('material-symbols-outlined select-none', sizes[size], filled && 'filled', className)}>{name}</span>
}

// ─── Button ───────────────────────────────────────────────────────────────────
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary'|'secondary'|'ghost'|'danger'
  size?: 'sm'|'md'|'lg'
  loading?: boolean
}
export const Button: React.FC<BtnProps> = ({ children, variant='primary', size='md', loading, className='', disabled, ...props }) => {
  const base = { primary:'btn-primary', secondary:'btn-secondary', ghost:'btn-ghost', danger:'btn-danger' }[variant]
  const sz = { sm:'text-xs px-3 py-1.5', md:'', lg:'text-base px-7 py-3' }[size]
  return (
    <button {...props} disabled={disabled || loading} className={cn(base, sz, className)}>
      {loading && <Icon name="autorenew" size="sm" className="animate-spin" />}
      {children}
    </button>
  )
}

// ─── Input ────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string; error?: string; icon?: string
}
export const Input: React.FC<InputProps> = ({ label, error, icon, className = '', ...props }) => (
  <div className="w-full">
    {label && <label className="label">{label}</label>}
    <div className="relative">
      {icon && <Icon name={icon} size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />}
      <input {...props} className={cn('input-field', icon && 'pl-9', error && 'border-red-400 focus:ring-red-200', className)} />
    </div>
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
)

// ─── Select ───────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string; error?: string; options: { value: string; label: string }[]
}
export const Select: React.FC<SelectProps> = ({ label, error, options, className='', ...props }) => (
  <div className="w-full">
    {label && <label className="label">{label}</label>}
    <select {...props} className={cn('input-field', className)}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
)

// ─── Textarea ─────────────────────────────────────────────────────────────────
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> { label?: string; error?: string }
export const Textarea: React.FC<TextareaProps> = ({ label, error, className='', ...props }) => (
  <div className="w-full">
    {label && <label className="label">{label}</label>}
    <textarea {...props} className={cn('input-field resize-none', className)} />
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
)

// ─── Toggle ───────────────────────────────────────────────────────────────────
export const Toggle: React.FC<{ checked: boolean; onChange: () => void; label?: string; description?: string }> = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between">
    {(label || description) && (
      <div>
        {label && <p className="font-semibold text-sm text-slate-900 dark:text-white">{label}</p>}
        {description && <p className="text-xs text-slate-400">{description}</p>}
      </div>
    )}
    <button onClick={onChange} className={cn('relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0', checked ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600')}>
      <div className={cn('absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200', checked ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  </div>
)

// ─── Alert ────────────────────────────────────────────────────────────────────
interface AlertProps { type?: 'info'|'success'|'warning'|'error'; title?: string; children: React.ReactNode; onClose?: () => void; className?: string }
export const Alert: React.FC<AlertProps> = ({ type='info', title, children, onClose, className='' }) => {
  const styles = { info:'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300', success:'bg-green-50 dark:bg-green-500/10 border-green-200 text-green-700', warning:'bg-amber-50 dark:bg-amber-500/10 border-amber-200 text-amber-700', error:'bg-red-50 dark:bg-red-500/10 border-red-200 text-red-700' }
  const icons = { info:'info', success:'check_circle', warning:'warning', error:'error' }
  return (
    <div className={cn('flex gap-3 rounded-xl border p-4', styles[type], className)}>
      <Icon name={icons[type]} size="sm" className="mt-0.5 flex-shrink-0" filled />
      <div className="flex-1 min-w-0">
        {title && <p className="font-bold text-sm mb-0.5">{title}</p>}
        <div className="text-sm">{children}</div>
      </div>
      {onClose && <button onClick={onClose} className="flex-shrink-0 opacity-60 hover:opacity-100"><Icon name="close" size="sm" /></button>}
    </div>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────
interface ModalProps { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; size?: 'sm'|'md'|'lg'|'xl' }
export const Modal: React.FC<ModalProps> = ({ open, onClose, title, children, footer, size='md' }) => {
  if (!open) return null
  const widths = { sm:'max-w-sm', md:'max-w-lg', lg:'max-w-2xl', xl:'max-w-4xl' }
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={cn('modal-content mx-4 w-full', widths[size])} onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{title}</h2>
          <button onClick={onClose} className="btn-ghost p-1"><Icon name="close" /></button>
        </div>
        <div className="p-6">{children}</div>
        {footer && <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex gap-3 justify-end">{footer}</div>}
      </div>
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
export const StatCard: React.FC<{ label: string; value: string|number; icon: string; change?: string; positive?: boolean; color?: string }> = ({ label, value, icon, change, positive, color='text-primary' }) => (
  <div className="card p-5">
    <div className="flex items-center justify-between mb-3">
      <span className={cn('material-symbols-outlined text-xl', color)}>{icon}</span>
      {change && <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full', positive !== false ? 'text-green-700 bg-green-50 dark:bg-green-500/10' : 'text-red-600 bg-red-50')}>{change}</span>}
    </div>
    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">{label}</p>
    <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{value}</p>
  </div>
)

// ─── Table ────────────────────────────────────────────────────────────────────
export const Table: React.FC<{ headers: string[]; children: React.ReactNode; emptyText?: string }> = ({ headers, children, emptyText = 'No data found' }) => (
  <div className="overflow-x-auto">
    <table className="w-full">
      <thead className="bg-slate-50 dark:bg-slate-800/50">
        <tr>{headers.map(h => <th key={h} className="table-header">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{children}</tbody>
    </table>
  </div>
)

// ─── Badge ────────────────────────────────────────────────────────────────────
export const Badge: React.FC<{ children: React.ReactNode; variant?: 'success'|'warning'|'danger'|'info'|'primary'|'neutral' }> = ({ children, variant='neutral' }) => (
  <span className={`badge-${variant}`}>{children}</span>
)

// ─── Steps ────────────────────────────────────────────────────────────────────
export const Steps: React.FC<{ steps: string[]; current: number }> = ({ steps, current }) => (
  <div className="flex items-center mb-8">
    {steps.map((s, i) => (
      <React.Fragment key={s}>
        <div className="flex flex-col items-center">
          <div className={cn('step-dot', i < current ? 'completed' : i === current ? 'active' : 'pending')}>
            {i < current ? <Icon name="check" size="sm" /> : i + 1}
          </div>
          <span className={cn('text-xs mt-1 font-semibold hidden sm:block', i <= current ? 'text-primary' : 'text-slate-400')}>{s}</span>
        </div>
        {i < steps.length - 1 && <div className={cn('flex-1 h-0.5 mx-2 mb-5', i < current ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-700')} />}
      </React.Fragment>
    ))}
  </div>
)

// ─── Dropdown ─────────────────────────────────────────────────────────────────
interface DropdownItem { label: string; icon?: string; onClick: () => void; danger?: boolean; divider?: boolean }
export const Dropdown: React.FC<{ trigger: React.ReactNode; items: DropdownItem[]; align?: 'left'|'right' }> = ({ trigger, items, align='right' }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  return (
    <div className="relative" ref={ref}>
      <div onClick={() => setOpen(p => !p)}>{trigger}</div>
      {open && (
        <div className={cn('absolute top-full mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-fade-in', align === 'right' ? 'right-0' : 'left-0')}>
          {items.map((item, i) => item.divider
            ? <div key={i} className="my-1 border-t border-slate-100 dark:border-slate-800" />
            : (
              <button key={item.label} onClick={() => { item.onClick(); setOpen(false) }}
                className={cn('w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors', item.danger ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800')}>
                {item.icon && <Icon name={item.icon} size="sm" className={item.danger ? 'text-red-500' : 'text-slate-400'} />}
                {item.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export const EmptyState: React.FC<{ icon: string; title: string; description?: string; action?: React.ReactNode }> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <Icon name={icon} className="text-slate-300 dark:text-slate-600 mb-4" size="xl" />
    <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">{title}</p>
    {description && <p className="text-sm text-slate-400 mb-4 max-w-xs">{description}</p>}
    {action}
  </div>
)

// ─── Loading Spinner ──────────────────────────────────────────────────────────
export const Spinner: React.FC<{ size?: 'sm'|'md'|'lg' }> = ({ size='md' }) => {
  const sz = { sm:'w-4 h-4', md:'w-8 h-8', lg:'w-12 h-12' }[size]
  return <div className={cn('border-2 border-primary/20 border-t-primary rounded-full animate-spin', sz)} />
}

export const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center h-full py-20"><Spinner size="lg" /></div>
)

// ─── File Drop Zone ───────────────────────────────────────────────────────────
export const FileDropZone: React.FC<{ onFile: (f: File) => void; accept?: string; label?: string }> = ({ onFile, accept, label='Drop file here or click to browse' }) => {
  const ref = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  return (
    <div
      className={cn('border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors', dragging ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-700 hover:border-primary/50')}
      onClick={() => ref.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
    >
      <Icon name="cloud_upload" className="text-slate-400 mb-3 mx-auto block" size="xl" />
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</p>
      <p className="text-xs text-slate-400 mt-1">PDF, Excel, CSV, Images (max 50MB)</p>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f) }} />
    </div>
  )
}
