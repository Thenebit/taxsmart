import React, { useState } from 'react'
import { Icon, Alert, FileDropZone } from '../../../components/ui'
import { adminApi } from '../../../services/api'
import toast from 'react-hot-toast'

const AdminTaxLawsPage: React.FC = () => {
  const [form, setForm] = useState({ title: '', document_type: 'act', tax_type: 'VAT' })
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<{ extracted_length: number } | null>(null)

  const handleUpload = async () => {
    if (!file || !form.title) { toast.error('Fill all fields and select a file'); return }
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('title', form.title)
    fd.append('document_type', form.document_type)
    fd.append('tax_type', form.tax_type)
    try {
      const res = await adminApi.taxLaws.upload(fd) as { extracted_length: number }
      setResult(res)
      toast.success('Tax law document uploaded and indexed for AI!')
      setFile(null); setForm({ title: '', document_type: 'act', tax_type: 'VAT' })
    } catch { toast.error('Upload failed') }
    finally { setUploading(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">GRA Tax Laws</h1><p className="page-subtitle">Upload GRA standard documents. The system extracts content and indexes it for the AI Tax Assistant.</p></div>
      <Alert type="info">Uploaded documents are automatically parsed (Excel, CSV, PDF) and the extracted text is made available to TaxMate AI. This keeps the AI up-to-date with the latest GRA regulations.</Alert>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="font-bold">Upload Tax Law Document</h3>
          <div><label className="label">Document Title *</label>
            <input className="input-field" placeholder="e.g. Income Tax Act 2015 (Act 896)" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Document Type</label>
              <select className="input-field" value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value }))}>
                <option value="act">Act / Law</option>
                <option value="regulation">Regulation / LI</option>
                <option value="guideline">GRA Guideline</option>
                <option value="form">GRA Form</option>
                <option value="practice_note">Practice Note</option>
              </select>
            </div>
            <div><label className="label">Tax Type</label>
              <select className="input-field" value={form.tax_type} onChange={e => setForm(f => ({ ...f, tax_type: e.target.value }))}>
                {['VAT', 'CIT', 'PAYE', 'WHT', 'SSNIT', 'General'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <FileDropZone onFile={setFile} accept=".pdf,.xlsx,.xls,.csv,.doc,.docx"
            label={file ? `Selected: ${file.name}` : 'Drop GRA document here (PDF, Excel, CSV, Word)'} />
          <button className="btn-primary w-full justify-center" onClick={handleUpload} disabled={uploading || !file || !form.title}>
            {uploading ? <><Icon name="autorenew" size="sm" className="animate-spin" />Uploading & Extracting...</> : <><Icon name="cloud_upload" size="sm" />Upload & Index Document</>}
          </button>
          {result && (
            <div className="bg-green-50 dark:bg-green-500/10 rounded-xl p-4">
              <p className="text-sm font-semibold text-green-700 dark:text-green-400">✓ Document uploaded successfully!</p>
              <p className="text-xs text-green-600 mt-1">{result.extracted_length.toLocaleString()} characters extracted and indexed for AI</p>
            </div>
          )}
        </div>
        <div className="card p-6">
          <h3 className="font-bold mb-4">How It Works</h3>
          <div className="space-y-4">
            {[
              { n: 1, t: 'Upload Document', d: 'Upload any GRA document in PDF, Excel, CSV or Word format.' },
              { n: 2, t: 'Automatic Extraction', d: 'The system automatically reads and extracts all text content from the document.' },
              { n: 3, t: 'AI Indexing', d: 'Extracted content is indexed and made available to TaxMate AI for answering questions.' },
              { n: 4, t: 'Up-to-date AI', d: 'TaxMate AI now includes the new regulation in its knowledge base immediately.' },
            ].map(s => (
              <div key={s.n} className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm flex-shrink-0">{s.n}</div>
                <div><p className="font-semibold text-sm">{s.t}</p><p className="text-xs text-slate-500 mt-0.5">{s.d}</p></div>
              </div>
            ))}
          </div>
          <div className="mt-6 bg-amber-50 dark:bg-amber-500/10 rounded-xl p-4">
            <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold">Supported File Types</p>
            <p className="text-xs text-amber-600 mt-1">PDF, Excel (.xlsx, .xls), CSV, Word (.docx, .doc). Maximum 50MB per file.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
export default AdminTaxLawsPage
