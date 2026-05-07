import React, { useState, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { taxApi, transactionApi } from '../../../services/api'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

const HealthCheckPage: React.FC = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [issues, setIssues] = useState<any[]>([])
  const [score, setScore] = useState<number | null>(null)
  const [lastScan, setLastScan] = useState<string | null>(null)
  const [hasData, setHasData] = useState(false)

  const runScan = async () => {
    setScanning(true)
    const detected: any[] = []
    try {
      const [filings, txns] = await Promise.allSettled([
        taxApi.list() as Promise<any[]>,
        transactionApi.list({ limit: 200 }) as Promise<any[]>
      ])
      const f = filings.status === 'fulfilled' && Array.isArray(filings.value) ? filings.value : []
      const t = txns.status === 'fulfilled' && Array.isArray(txns.value) ? txns.value : []
      const totalItems = f.length + t.length
      setHasData(totalItems > 0)

      if (totalItems === 0) {
        // No data yet - don't show a score, just show a helpful message
        detected.push({
          id: 'no-data',
          title: 'No Data to Analyse Yet',
          sev: 'info',
          cat: 'Getting Started',
          desc: 'Add your income, expenses and tax filings to get a real compliance health score. The score is calculated from your actual data.',
          action: 'Add Transactions',
          path: '/accounting'
        })
        setScore(null)
        setIssues(detected)
        setLastScan(new Date().toLocaleString())
        setScanning(false)
        setLoading(false)
        return
      }

      // Check for overdue filings
      f.filter((x: any) => x.status === 'OVERDUE' || x.status === 'overdue').forEach((x: any) => {
        detected.push({ id: `overdue-${x.id}`, title: `${x.tax_type} ${x.period} Overdue`, sev: 'critical', cat: x.tax_type, desc: `Tax filing for ${x.period} is overdue. Penalties may be accruing.`, action: 'File Now', path: `/${(x.tax_type||'').toLowerCase()}` })
      })

      // Check for due-soon filings
      f.filter((x: any) => { if (x.status !== 'DUE' && x.status !== 'due') return false; const days = (new Date(x.due_date).getTime() - Date.now()) / 86400000; return days > 0 && days <= 14 }).forEach((x: any) => {
        const days = Math.ceil((new Date(x.due_date).getTime() - Date.now()) / 86400000)
        detected.push({ id: `due-${x.id}`, title: `${x.tax_type} ${x.period} Due in ${days} days`, sev: 'high', cat: x.tax_type, desc: `Filing due in ${days} day${days !== 1 ? 's' : ''}. File now to avoid penalties.`, action: 'File Now', path: `/${(x.tax_type||'').toLowerCase()}` })
      })

      // Uncategorised transactions
      const uncategorised = t.filter((x: any) => !x.category || x.category === 'Uncategorised')
      if (uncategorised.length > 0) detected.push({ id: 'uncategorised', title: `${uncategorised.length} Uncategorised Transactions`, sev: 'medium', cat: 'Accounting', desc: 'Transactions need categories for accurate tax computation.', action: 'Review', path: '/accounting' })

      if (detected.length === 0) detected.push({ id: 'all-ok', title: 'All Checks Passed', sev: 'ok', cat: 'System', desc: 'Your tax records are up to date. Keep filing on time to maintain compliance.', action: 'View Reports', path: '/reports' })

      const critical = detected.filter(d => d.sev === 'critical').length
      const high = detected.filter(d => d.sev === 'high').length
      const medium = detected.filter(d => d.sev === 'medium').length
      setScore(Math.max(0, 100 - critical * 25 - high * 15 - medium * 5))
      setIssues(detected)
      setLastScan(new Date().toLocaleString())
    } catch { toast.error('Scan failed') }
    setScanning(false)
    setLoading(false)
  }

  useEffect(() => { runScan() }, [])

  const sevColor = (s: string) => ({ critical: 'text-red-500 bg-red-50 dark:bg-red-500/10', high: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10', medium: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10', info: 'text-slate-500 bg-slate-50 dark:bg-slate-800', ok: 'text-green-500 bg-green-50 dark:bg-green-500/10' }[s] || 'text-slate-500 bg-slate-50')
  const sevIcon = (s: string) => ({ critical: 'error', high: 'warning', medium: 'info', info: 'info', ok: 'check_circle' }[s] || 'info')
  const r = 54, circ = 2 * Math.PI * r
  const dashOff = score !== null ? circ - (score / 100) * circ : circ
  const scoreColor = score === null ? '#94a3b8' : score >= 80 ? '#16a34a' : score >= 60 ? '#d97706' : '#dc2626'

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="page-title">Compliance Health Check</h1>
          <p className="page-subtitle">{lastScan ? `Last scan: ${lastScan}` : 'Scanning your compliance position...'}</p>
        </div>
        <button className="btn-primary" onClick={runScan} disabled={scanning}>
          {scanning ? <><Icon name="autorenew" size="sm" className="animate-spin"/>Scanning...</> : <><Icon name="refresh" size="sm"/>Re-scan</>}
        </button>
      </div>

      {loading || scanning ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-4"/>
          <p className="font-semibold text-slate-600 dark:text-slate-400">Scanning your tax records...</p>
        </div>
      ) : !hasData ? (
        <div className="card p-12 text-center">
          <span className="material-symbols-outlined text-4xl text-slate-300 block mb-4">analytics</span>
          <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">No Data to Score Yet</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto mb-6">
            Your compliance score is calculated from your actual transactions and tax filings. Add some data first to get a meaningful score.
          </p>
          <div className="flex gap-3 justify-center">
            <button className="btn-secondary" onClick={() => navigate('/accounting')}><Icon name="add" size="sm"/>Add Transactions</button>
            <button className="btn-primary" onClick={() => navigate('/vat')}><Icon name="receipt_long" size="sm"/>File a Return</button>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-4 gap-6">
          <div className="card p-6 flex flex-col items-center">
            <h3 className="font-bold mb-4 text-slate-900 dark:text-white">Compliance Score</h3>
            <div className="relative mb-3">
              <svg width="140" height="140" viewBox="0 0 140 140">
                <circle cx="70" cy="70" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10"/>
                <circle cx="70" cy="70" r={r} fill="none" stroke={scoreColor} strokeWidth="10"
                  strokeDasharray={circ} strokeDashoffset={dashOff} strokeLinecap="round" transform="rotate(-90 70 70)"/>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold" style={{ color: scoreColor }}>{score ?? '—'}</span>
                <span className="text-xs text-slate-400">/ 100</span>
              </div>
            </div>
            <span className={`text-xs px-3 py-1.5 rounded-full font-bold ${score !== null && score >= 80 ? 'bg-green-100 text-green-700' : score !== null && score >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
              {score !== null && score >= 80 ? 'Good Standing' : score !== null && score >= 60 ? 'Needs Attention' : 'Critical Issues'}
            </span>
            <p className="text-xs text-slate-400 text-center mt-3">Based on your actual filings and transactions</p>
          </div>
          <div className="lg:col-span-3 space-y-3">
            {issues.map(issue => (
              <div key={issue.id} className={`card p-4 border-l-4 ${issue.sev === 'critical' ? 'border-red-500' : issue.sev === 'high' ? 'border-amber-500' : issue.sev === 'ok' ? 'border-green-500' : 'border-blue-400'}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${sevColor(issue.sev)}`}>
                    <Icon name={sevIcon(issue.sev)} size="sm" filled/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="font-bold text-slate-900 dark:text-white text-sm">{issue.title}</p>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{issue.desc}</p>
                  </div>
                  {issue.action && issue.sev !== 'ok' && issue.sev !== 'info' && (
                    <button className="btn-primary text-xs flex-shrink-0" onClick={() => navigate(issue.path)}>{issue.action}</button>
                  )}
                  {issue.sev === 'info' && (
                    <button className="btn-secondary text-xs flex-shrink-0" onClick={() => navigate(issue.path)}>{issue.action}</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
export default HealthCheckPage
