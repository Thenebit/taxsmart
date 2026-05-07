import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { adminApi } from '../../../services/api'

interface ThemeColors {
  primary: string
  primary_dark: string
  secondary: string
  accent: string
  success: string
  warning: string
  danger: string
  bg_light: string
  bg_dark: string
  text_light: string
  text_dark: string
}

const DEFAULT_COLORS: ThemeColors = {
  primary: '#135bec',
  primary_dark: '#1039b8',
  secondary: '#7c3aed',
  accent: '#06b6d4',
  success: '#16a34a',
  warning: '#d97706',
  danger: '#dc2626',
  bg_light: '#f8fafc',
  bg_dark: '#020617',
  text_light: '#0f172a',
  text_dark: '#f1f5f9',
}

const PRESETS = [
  { name: 'TaxSmart Blue', colors: { ...DEFAULT_COLORS } },
  { name: 'Emerald Green', colors: { ...DEFAULT_COLORS, primary: '#059669', primary_dark: '#047857', secondary: '#0891b2', accent: '#f59e0b' } },
  { name: 'Royal Purple', colors: { ...DEFAULT_COLORS, primary: '#7c3aed', primary_dark: '#6d28d9', secondary: '#db2777', accent: '#06b6d4' } },
  { name: 'Sunset Orange', colors: { ...DEFAULT_COLORS, primary: '#ea580c', primary_dark: '#c2410c', secondary: '#d97706', accent: '#7c3aed' } },
  { name: 'Ghana Gold', colors: { ...DEFAULT_COLORS, primary: '#b45309', primary_dark: '#92400e', secondary: '#166534', accent: '#b91c1c' } },
  { name: 'Midnight Dark', colors: { ...DEFAULT_COLORS, primary: '#6366f1', primary_dark: '#4f46e5', secondary: '#8b5cf6', accent: '#ec4899' } },
]

const ColorSwatch: React.FC<{ label: string; colorKey: keyof ThemeColors; value: string; onChange: (key: keyof ThemeColors, val: string) => void }> = ({ label, colorKey, value, onChange }) => (
  <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg shadow-sm border border-slate-200 dark:border-slate-600 cursor-pointer overflow-hidden relative">
        <input type="color" value={value} onChange={e => onChange(colorKey, e.target.value)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        <div className="w-full h-full" style={{ background: value }} />
      </div>
      <div>
        <p className="text-sm font-bold text-slate-900 dark:text-white">{label}</p>
        <p className="text-xs text-slate-400 font-mono">{value}</p>
      </div>
    </div>
    <input type="text" value={value} onChange={e => onChange(colorKey, e.target.value)}
      className="w-24 px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-primary/50"
      placeholder="#000000" />
  </div>
)

const AdminThemePage: React.FC = () => {
  const [colors, setColors] = useState<ThemeColors>(DEFAULT_COLORS)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [preview, setPreview] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const data = await adminApi.getTheme() as Partial<ThemeColors>
        if (data && Object.keys(data).length > 0) {
          setColors(prev => ({ ...prev, ...data }))
        }
      } catch {
        // Use defaults if no theme saved yet
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const applyPreview = (c: ThemeColors) => {
    const root = document.documentElement
    root.style.setProperty('--color-primary', c.primary)
    root.style.setProperty('--color-primary-dark', c.primary_dark)
    root.style.setProperty('--color-secondary', c.secondary)
    root.style.setProperty('--color-accent', c.accent)
  }

  const handleChange = (key: keyof ThemeColors, val: string) => {
    const next = { ...colors, [key]: val }
    setColors(next)
    if (preview) applyPreview(next)
  }

  const handlePreset = (preset: typeof PRESETS[0]) => {
    setColors(preset.colors)
    if (preview) applyPreview(preset.colors)
    toast.success(`Preset "${preset.name}" applied — click Save to make it permanent`)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await adminApi.saveTheme(colors)
      applyPreview(colors)
      toast.success('Theme saved! Users will see the new colors on next page load.')
    } catch {
      toast.error('Failed to save theme. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setColors(DEFAULT_COLORS)
    if (preview) applyPreview(DEFAULT_COLORS)
    toast.success('Reset to TaxSmart defaults')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="material-symbols-outlined text-3xl text-slate-300 animate-spin">autorenew</span>
      </div>
    )
  }

  const colorGroups = [
    {
      title: 'Brand Colors',
      desc: 'Primary colors used for buttons, links and key UI elements',
      items: [
        { label: 'Primary Color', key: 'primary' as keyof ThemeColors },
        { label: 'Primary Dark (hover)', key: 'primary_dark' as keyof ThemeColors },
        { label: 'Secondary Color', key: 'secondary' as keyof ThemeColors },
        { label: 'Accent Color', key: 'accent' as keyof ThemeColors },
      ]
    },
    {
      title: 'Status Colors',
      desc: 'Used for success messages, warnings, and errors',
      items: [
        { label: 'Success Green', key: 'success' as keyof ThemeColors },
        { label: 'Warning Amber', key: 'warning' as keyof ThemeColors },
        { label: 'Danger Red', key: 'danger' as keyof ThemeColors },
      ]
    },
    {
      title: 'Background & Text',
      desc: 'Page background and text colors for light and dark modes',
      items: [
        { label: 'Light Mode Background', key: 'bg_light' as keyof ThemeColors },
        { label: 'Dark Mode Background', key: 'bg_dark' as keyof ThemeColors },
        { label: 'Light Mode Text', key: 'text_light' as keyof ThemeColors },
        { label: 'Dark Mode Text', key: 'text_dark' as keyof ThemeColors },
      ]
    }
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Theme & Colors</h1>
          <p className="page-subtitle">Customise the platform's visual identity without editing code</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <div className={`w-10 h-6 rounded-full transition-colors ${preview ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'} relative`}
              onClick={() => { setPreview(p => { if (!p) applyPreview(colors); return !p }) }}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${preview ? 'left-5' : 'left-1'}`} />
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Live Preview</span>
          </label>
          <button onClick={handleReset} className="btn-secondary text-xs">
            <span className="material-symbols-outlined text-sm">restart_alt</span>Reset to Defaults
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span>Saving...</>
              : <><span className="material-symbols-outlined text-sm">save</span>Save Theme</>}
          </button>
        </div>
      </div>

      {/* Color presets */}
      <div className="card p-6">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">Quick Presets</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Choose a pre-designed color scheme and customise from there</p>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {PRESETS.map(p => (
            <button key={p.name} onClick={() => handlePreset(p)}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border-2 border-transparent hover:border-primary/40 hover:bg-primary/5 transition-all text-center">
              <div className="flex gap-1">
                {['primary', 'secondary', 'accent'].map(k => (
                  <div key={k} className="w-4 h-4 rounded-full shadow-sm" style={{ background: (p.colors as Record<string, string>)[k] }} />
                ))}
              </div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 leading-tight">{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Color groups */}
      {colorGroups.map(group => (
        <div key={group.title} className="card p-6">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">{group.title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{group.desc}</p>
          <div className="space-y-3">
            {group.items.map(item => (
              <ColorSwatch key={item.key} label={item.label} colorKey={item.key} value={colors[item.key]} onChange={handleChange} />
            ))}
          </div>
        </div>
      ))}

      {/* Generated CSS preview */}
      <div className="card p-6">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">Generated CSS Variables</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">These CSS variables are injected into the page when you save</p>
        <pre className="bg-slate-950 text-green-400 text-xs p-4 rounded-xl overflow-x-auto font-mono leading-relaxed">
{`:root {
${Object.entries(colors).map(([k, v]) => `  --color-${k.replace(/_/g, '-')}: ${v};`).join('\n')}
}`}
        </pre>
      </div>
    </div>
  )
}

export default AdminThemePage
