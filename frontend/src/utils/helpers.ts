export const formatCurrency = (n: number, c = 'GHS') => `${c} ${n.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const formatDate = (d?: string | null) => { if (!d) return '-'; return new Date(d).toLocaleDateString('en-GH', { day: '2-digit', month: 'short', year: 'numeric' }) }
export const formatDateTime = (d: string) => new Date(d).toLocaleString('en-GH', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const cn = (...args: (string | boolean | undefined | null)[]) => args.filter(Boolean).join(' ')
export const truncate = (s: string, n: number) => s.length > n ? s.slice(0, n) + '...' : s
export const calcPAYE = (gross: number) => {
  const ssnit = gross * 0.055
  const chargeable = gross - ssnit
  let tax = 0, rem = chargeable
  const bands: [number, number][] = [[402, 0], [108, 0.05], [330, 0.10], [160, 0.175], [9000, 0.25], [Infinity, 0.30]]
  for (const [limit, rate] of bands) { const t = Math.min(rem, limit); tax += t * rate; rem -= t; if (rem <= 0) break }
  return { gross, ssnit, chargeable, tax: Math.max(0, tax), net: gross - ssnit - Math.max(0, tax), employerSsnit: gross * 0.13 }
}
export const calcVAT = (amount: number) => ({ outputVAT: amount * 0.15, nhil: amount * 0.025, getfl: amount * 0.01, covid: amount * 0.01, total: amount * 0.185 })

// Dynamic VAT calculation using rates from backend (falls back to defaults)
export const calcVATDynamic = (amount: number, rates: { name: string; rate: number; active: boolean }[]) => {
  const result: Record<string, number> = {}
  let total = 0
  const activeRates = rates.filter(r => r.active)
  for (const r of activeRates) {
    const levy = amount * r.rate / 100
    result[r.name] = levy
    total += levy
  }
  return { breakdown: result, total, effectiveRate: activeRates.reduce((s, r) => s + r.rate, 0) }
}

// Dynamic PAYE calculation using bands from backend
export const calcPAYEDynamic = (gross: number, bands: { min: number; max: number | null; rate: number }[], ssnitRate = 5.5) => {
  const ssnit = gross * (ssnitRate / 100)
  const chargeable = gross - ssnit
  let tax = 0, rem = chargeable
  for (const band of bands) {
    const limit = band.max !== null ? band.max - band.min : Infinity
    const taxable = Math.min(rem, limit)
    tax += taxable * (band.rate / 100)
    rem -= taxable
    if (rem <= 0) break
  }
  return { gross, ssnit, chargeable, tax: Math.max(0, tax), net: gross - ssnit - Math.max(0, tax) }
}
