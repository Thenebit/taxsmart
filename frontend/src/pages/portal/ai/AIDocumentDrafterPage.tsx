import React, { useState } from 'react'
import { Icon } from '../../../components/ui'
import { aiApi } from '../../../services/api'
import { useAppSelector } from '../../../store'
import toast from 'react-hot-toast'

const docTypes = [
  { id: 'objection', icon: 'gavel', title: 'Tax Objection Letter', desc: 'Formal objection to a GRA assessment you disagree with' },
  { id: 'wht_refund', icon: 'payments', title: 'WHT Refund Claim', desc: 'Request refund of excess withholding tax paid' },
  { id: 'ruling', icon: 'quiz', title: 'Advance Tax Ruling', desc: 'Request GRA clarification on a tax matter' },
  { id: 'clearance', icon: 'verified', title: 'Tax Clearance Request', desc: 'Request a tax clearance certificate from GRA' },
  { id: 'appeal', icon: 'balance', title: 'Appeal Letter', desc: 'Appeal GRA audit findings or penalty assessments' },
  { id: 'extension', icon: 'schedule', title: 'Filing Extension Request', desc: 'Request a filing deadline extension from GRA' },
]
const TONES = ['Formal & Professional', 'Firm & Assertive', 'Conciliatory & Cooperative']

const AIDocumentDrafterPage: React.FC = () => {
  const { user } = useAppSelector(s => s.auth)
  const [selType, setSelType] = useState<string | null>(null)
  const [tone, setTone] = useState(TONES[0])
  const [context, setContext] = useState('')
  const [generating, setGenerating] = useState(false)
  const [draft, setDraft] = useState('')

  const generate = async () => {
    if (!selType || !context.trim()) { toast.error('Select a document type and describe the situation'); return }
    setGenerating(true); setDraft('')
    try {
      const docInfo = docTypes.find(d => d.id === selType)
      const res = await aiApi.chat({
        messages: [{
          role: 'user',
          content: `Draft a ${docInfo?.title} for TaxSmart GH user ${user?.full_name || ''} (business: ${user?.business_name || 'Business Name'}, TIN: [TIN]).

Document type: ${selType}
Tone: ${tone}
Context: ${context}

Write a complete, formal letter addressed to The Commissioner General, Ghana Revenue Authority (GRA). Use proper Ghana business letter format. Include placeholders in [square brackets] for specific values like amounts, dates, reference numbers that the user needs to fill in.`
        }],
        session_id: null,
      }) as { response: string }
      setDraft(res.response)
    } catch (err: any) {
      if (err?.response?.status === 402) toast.error('AI features require a paid plan. Upgrade to use TaxMate AI.')
      else if (err?.response?.status === 503 || err?.message?.includes('OpenAI')) toast.error('AI service unavailable. Add your OpenAI API key to the .env file.')
      else toast.error('Could not generate document. Try again.')
    } finally { setGenerating(false) }
  }

  const copyDraft = () => { navigator.clipboard.writeText(draft); toast.success('Draft copied to clipboard') }
  const downloadDraft = () => {
    const blob = new Blob([draft], { type: 'text/plain' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `${selType || 'document'}_draft.txt`; a.click()
    toast.success('Draft downloaded')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">AI Document Drafter</h1><p className="page-subtitle">Generate GRA-compliant letters and documents with AI assistance</p></div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-5">
          <div className="card p-5">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4">1. Choose Document Type</h3>
            <div className="grid grid-cols-2 gap-3">
              {docTypes.map(d => (
                <button key={d.id} onClick={() => setSelType(d.id)}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${selType === d.id ? 'border-primary bg-primary/5 dark:bg-primary/10' : 'border-slate-200 dark:border-slate-700 hover:border-primary/50'}`}>
                  <Icon name={d.icon} size="sm" className={selType === d.id ? 'text-primary' : 'text-slate-500'}/>
                  <p className={`font-bold text-xs mt-2 ${selType === d.id ? 'text-primary' : 'text-slate-700 dark:text-slate-300'}`}>{d.title}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{d.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white">2. Configure</h3>
            <div><label className="label">Tone</label>
              <select className="input-field" value={tone} onChange={e => setTone(e.target.value)}>
                {TONES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div><label className="label">Describe Your Situation *</label>
              <textarea className="input-field resize-none" rows={5} placeholder="Describe the tax matter in detail. E.g.: GRA issued assessment reference GH-2026-001 for GHS 45,000 in additional VAT for Q3 2025. We dispute this because our export sales are zero-rated and should be excluded." value={context} onChange={e => setContext(e.target.value)}/>
            </div>
            <button className="btn-primary w-full justify-center" onClick={generate} disabled={!selType || !context.trim() || generating}>
              {generating ? <><Icon name="autorenew" size="sm" className="animate-spin"/>Generating document...</> : <><Icon name="auto_awesome" size="sm"/>Generate with AI</>}
            </button>
          </div>
        </div>

        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 dark:text-white">Generated Draft</h3>
            {draft && (
              <div className="flex gap-2">
                <button className="btn-secondary text-xs" onClick={copyDraft}><Icon name="content_copy" size="sm"/>Copy</button>
                <button className="btn-secondary text-xs" onClick={downloadDraft}><Icon name="download" size="sm"/>Download</button>
              </div>
            )}
          </div>
          {!draft ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8">
              <Icon name="description" size="xl" className="mb-3 opacity-40"/>
              <p className="font-semibold">Your draft will appear here</p>
              <p className="text-sm mt-1 text-center">Select a document type and describe your situation on the left</p>
            </div>
          ) : (
            <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded-xl p-4 overflow-y-auto">
              <pre className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-display leading-relaxed">{draft}</pre>
            </div>
          )}
          {draft && (
            <p className="text-xs text-slate-400 mt-3 text-center">Review the draft carefully. Fill in all [bracketed] placeholders before sending to GRA.</p>
          )}
        </div>
      </div>
    </div>
  )
}
export default AIDocumentDrafterPage
