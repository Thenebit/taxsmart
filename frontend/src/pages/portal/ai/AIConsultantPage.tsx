import React, { useState, useRef, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { useAppSelector } from '../../../store'
import { aiApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface Msg { id: string; role: 'user' | 'assistant'; content: string; timestamp: Date }

const QUICK_PROMPTS = [
  'What is the VAT rate in Ghana 2026?',
  'How do I calculate PAYE for GHS 8,000 gross?',
  'CIT installment deadlines for 2026?',
  'Which expenses are allowable deductions for CIT?',
  'How does WHT on services work?',
  'What is the SSNIT contribution rate?',
]

const WELCOME = `Welcome! I am TaxMate, your AI Tax Consultant for Ghana.

I answer questions about:
• VAT, NHIL and GETFund (2026 rates)
• PAYE tax bands and payroll calculations
• Corporate Income Tax (CIT) — deductions, installments
• Withholding Tax (WHT) — types, rates, certificates
• SSNIT contributions — employer and employee
• GRA filing deadlines and procedures
• GRA correspondence and compliance

What would you like to know?`

const AIConsultantPage: React.FC = () => {
  const { user } = useAppSelector(s => s.auth)
  const [messages, setMessages] = useState<Msg[]>([
    { id: '0', role: 'assistant', content: WELCOME, timestamp: new Date() }
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, typing])

  const sendMessage = async (text?: string) => {
    const content = text || input.trim()
    if (!content || typing) return
    setInput('')
    const userMsg: Msg = { id: Date.now().toString(), role: 'user', content, timestamp: new Date() }
    setMessages(p => [...p, userMsg])
    setTyping(true)
    try {
      const res = await aiApi.chat({
        messages: [...messages.map(m => ({ role: m.role, content: m.content })), { role: 'user', content }],
        session_id: sessionId,
      }) as { response: string; session_id?: string }
      if (res.session_id) setSessionId(res.session_id)
      setMessages(p => [...p, { id: (Date.now() + 1).toString(), role: 'assistant', content: res.response, timestamp: new Date() }])
    } catch (err: any) {
      let errMsg = ''
      if (err?.response?.status === 402) {
        errMsg = 'AI Tax Consultant requires a Freelancer plan or above.\n\nUpgrade your subscription at /subscription to access TaxMate AI.'
      } else if (err?.response?.status === 503 || err?.response?.data?.detail?.includes('OpenAI')) {
        errMsg = 'AI service is temporarily unavailable.\n\nThe admin needs to add the OPENAI_API_KEY to the .env file for AI features to work.'
      } else {
        errMsg = 'TaxMate is currently offline. Please try again shortly.'
      }
      setMessages(p => [...p, { id: (Date.now() + 1).toString(), role: 'assistant', content: errMsg, timestamp: new Date() }])
    } finally { setTyping(false) }
  }

  return (
    <div className="flex flex-col animate-fade-in" style={{ height: 'calc(100vh - 9rem)' }}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="page-title">AI Tax Consultant</h1>
          <p className="page-subtitle">TaxMate — Trained on 2026 Ghana tax laws. Answers only tax and accounting questions.</p>
        </div>
        <button className="btn-secondary text-xs py-2" onClick={() => {
          setMessages([{ id: '0', role: 'assistant', content: WELCOME, timestamp: new Date() }])
          setSessionId(null)
          toast.success('New conversation started')
        }}>
          <Icon name="refresh" size="sm"/>New Chat
        </button>
      </div>

      <div className="card flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                  <Icon name="smart_toy" className="text-white" size="sm"/>
                </div>
              )}
              <div className={`max-w-2xl rounded-2xl px-4 py-3 ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-sm' : 'bg-slate-50 dark:bg-slate-800 rounded-tl-sm'}`}>
                <pre className="text-sm leading-relaxed whitespace-pre-wrap font-display">{msg.content}</pre>
                <p className={`text-xs mt-2 ${msg.role === 'user' ? 'text-white/70' : 'text-slate-400'}`}>
                  {msg.timestamp.toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0 font-bold text-sm text-slate-700 dark:text-slate-200">
                  {user?.full_name?.charAt(0) || 'U'}
                </div>
              )}
            </div>
          ))}
          {typing && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center"><Icon name="smart_toy" className="text-white" size="sm"/></div>
              <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1 items-center">
                {[0, 150, 300].map(d => <div key={d} className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }}/>)}
              </div>
            </div>
          )}
          <div ref={bottomRef}/>
        </div>

        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map(p => (
              <button key={p} onClick={() => sendMessage(p)}
                className="flex-shrink-0 text-xs px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-primary/10 hover:text-primary rounded-full text-slate-600 dark:text-slate-400 transition-colors">
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex gap-3">
            <input className="input-field flex-1"
              placeholder="Ask anything about Ghana tax law, GRA filings, deadlines..."
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
              disabled={typing}/>
            <button className="btn-primary px-4" onClick={() => sendMessage()} disabled={!input.trim() || typing}>
              <Icon name="send" size="sm"/>
            </button>
          </div>
          <p className="text-xs text-slate-400 text-center mt-2">AI responses are for guidance only. Verify with a certified Ghana tax professional for complex matters.</p>
        </div>
      </div>
    </div>
  )
}
export default AIConsultantPage
