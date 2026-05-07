/**
 * useTaxRates -- fetches dynamic Ghana tax rates from backend.
 * Falls back to hardcoded defaults if backend not connected.
 * Used across VAT wizard, PAYE calculator, WHT form, AI assistant, Tax Engine page.
 */
import { useState, useEffect } from 'react'
import { api } from '../services/api'

export interface TaxRate {
  id: string
  key: string
  name: string
  category: string
  rate: number
  unit: string
  description: string
  display_order: number
  updated_at: string | null
}

// Hardcoded fallback -- matches DB seeds so UI works without backend
const FALLBACK_RATES: TaxRate[] = [
  { id: '1', key: 'vat_standard', name: 'Standard VAT', category: 'VAT', rate: 15, unit: 'percent', description: 'Standard rate on taxable supplies', display_order: 1, updated_at: null },
  { id: '2', key: 'nhil', name: 'NHIL', category: 'NHIL', rate: 2.5, unit: 'percent', description: 'National Health Insurance Levy', display_order: 2, updated_at: null },
  { id: '3', key: 'getfl', name: 'GetFL', category: 'GetFL', rate: 1.0, unit: 'percent', description: 'Ghana Education Trust Fund Levy', display_order: 3, updated_at: null },
  { id: '4', key: 'covid19_levy', name: 'COVID-19 Health Recovery Levy', category: 'VAT', rate: 1.0, unit: 'percent', description: 'Applied alongside VAT', display_order: 4, updated_at: null },
  { id: '5', key: 'vat_flat_rate', name: 'VAT Flat Rate', category: 'VAT', rate: 3.0, unit: 'percent', description: 'For turnover under GHS 200,000', display_order: 5, updated_at: null },
  { id: '6', key: 'cit_standard', name: 'Corporate Income Tax', category: 'CIT', rate: 25.0, unit: 'percent', description: 'Standard rate on chargeable income', display_order: 6, updated_at: null },
  { id: '7', key: 'cit_sme', name: 'CIT - SME Rate', category: 'CIT', rate: 15.0, unit: 'percent', description: 'Qualifying SMEs', display_order: 7, updated_at: null },
  { id: '8', key: 'ssnit_employee', name: 'SSNIT Employee', category: 'SSNIT', rate: 5.5, unit: 'percent', description: 'From basic salary', display_order: 8, updated_at: null },
  { id: '9', key: 'ssnit_employer', name: 'SSNIT Employer', category: 'SSNIT', rate: 13.0, unit: 'percent', description: 'Based on basic salary', display_order: 9, updated_at: null },
  { id: '10', key: 'wht_services', name: 'WHT - Services (Resident)', category: 'WHT', rate: 7.5, unit: 'percent', description: 'Resident service suppliers', display_order: 10, updated_at: null },
  { id: '11', key: 'wht_management_fees', name: 'WHT - Management Fees (Resident)', category: 'WHT', rate: 15.0, unit: 'percent', description: 'Resident management fees', display_order: 11, updated_at: null },
  { id: '12', key: 'wht_management_fees_nr', name: 'WHT - Management Fees (Non-Resident)', category: 'WHT', rate: 20.0, unit: 'percent', description: 'Non-resident management fees', display_order: 12, updated_at: null },
  { id: '13', key: 'wht_goods', name: 'WHT - Goods (Resident)', category: 'WHT', rate: 3.0, unit: 'percent', description: 'Resident goods suppliers', display_order: 13, updated_at: null },
  { id: '14', key: 'wht_rent', name: 'WHT - Rent', category: 'WHT', rate: 8.0, unit: 'percent', description: 'Rental payments', display_order: 14, updated_at: null },
  { id: '15', key: 'wht_dividends', name: 'WHT - Dividends', category: 'WHT', rate: 8.0, unit: 'percent', description: 'Dividend payments', display_order: 15, updated_at: null },
  { id: '16', key: 'wht_interest', name: 'WHT - Interest', category: 'WHT', rate: 8.0, unit: 'percent', description: 'Interest payments', display_order: 16, updated_at: null },
  { id: '17', key: 'paye_band1', name: 'PAYE Band 1', category: 'PAYE', rate: 0, unit: 'percent', description: 'GHS 0 to 402 per month', display_order: 17, updated_at: null },
  { id: '18', key: 'paye_band2', name: 'PAYE Band 2', category: 'PAYE', rate: 5, unit: 'percent', description: 'GHS 403 to 510 per month', display_order: 18, updated_at: null },
  { id: '19', key: 'paye_band3', name: 'PAYE Band 3', category: 'PAYE', rate: 10, unit: 'percent', description: 'GHS 511 to 840 per month', display_order: 19, updated_at: null },
  { id: '20', key: 'paye_band4', name: 'PAYE Band 4', category: 'PAYE', rate: 17.5, unit: 'percent', description: 'GHS 841 to 1,000 per month', display_order: 20, updated_at: null },
  { id: '21', key: 'paye_band5', name: 'PAYE Band 5', category: 'PAYE', rate: 25, unit: 'percent', description: 'GHS 1,001 to 10,000 per month', display_order: 21, updated_at: null },
  { id: '22', key: 'paye_band6', name: 'PAYE Band 6', category: 'PAYE', rate: 30, unit: 'percent', description: 'Above GHS 10,000 per month', display_order: 22, updated_at: null },
]

// Cache so we only fetch once per session
let _cachedRates: TaxRate[] | null = null
let _fetchPromise: Promise<TaxRate[]> | null = null

async function fetchRates(): Promise<TaxRate[]> {
  if (_cachedRates) return _cachedRates
  if (_fetchPromise) return _fetchPromise
  _fetchPromise = api.get<TaxRate[]>('/tax-rates/')
    .then(rates => { _cachedRates = rates; return rates })
    .catch(() => FALLBACK_RATES)
  return _fetchPromise
}

export function useTaxRates(category?: string) {
  const [rates, setRates] = useState<TaxRate[]>(FALLBACK_RATES)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRates().then(all => {
      const filtered = category ? all.filter(r => r.category === category) : all
      setRates(filtered)
      setLoading(false)
    })
  }, [category])

  // Helper: get rate value by key (falls back to hardcoded)
  const getRate = (key: string): number => {
    const found = rates.find(r => r.key === key)
    if (found) return found.rate
    const fallback = FALLBACK_RATES.find(r => r.key === key)
    return fallback ? fallback.rate : 0
  }

  // Helper: compute total VAT effective rate
  const totalVATRate = (): number => {
    return (getRate('vat_standard') + getRate('nhil') + getRate('getRate') + getRate('covid19_levy')) / 100
  }

  // Grouped by category
  const byCategory = rates.reduce((acc, r) => {
    if (!acc[r.category]) acc[r.category] = []
    acc[r.category].push(r)
    return acc
  }, {} as Record<string, TaxRate[]>)

  // Invalidate cache (call after admin updates a rate)
  const invalidateCache = () => {
    _cachedRates = null
    _fetchPromise = null
    fetchRates().then(all => {
      const filtered = category ? all.filter(r => r.category === category) : all
      setRates(filtered)
    })
  }

  return { rates, loading, getRate, byCategory, invalidateCache }
}

export { FALLBACK_RATES }
