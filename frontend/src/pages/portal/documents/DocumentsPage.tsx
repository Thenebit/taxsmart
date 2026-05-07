import React, { useState, useEffect, useRef } from 'react'
import { Icon } from '../../../components/ui'
import { documentApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface Doc { id: string; file_name: string; document_type: string; file_type: string; file_size: number; description?: string; created_at: string; url?: string }

const DOC_TYPES = ['general', 'vat_receipt', 'paye_record', 'cit_document', 'wht_certificate', 'bank_statement', 'invoice', 'contract', 'gra_correspondence']

const DocumentsPage: React.FC = () => {
  const [docs, setDocs] = useState<Doc[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [docType, setDocType] = useState('general')
  const [description, setDescription] = useState('')
  const [search, setSearch] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    try {
      const data = await documentApi.list() as Doc[]
      setDocs(Array.isArray(data) ? data : [])
    } catch { toast.error('Could not load documents') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleUpload = async (file: File) => {
    if (!file) return
    setUploading(true)
    try {
      await documentApi.upload(file, { document_type: docType, description })
      toast.success(`"${file.name}" uploaded successfully`)
      setDescription('')
      load()
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Upload failed. Please try again.'
      toast.error(msg)
    } finally { setUploading(false) }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleUpload(file)
  }

  const formatSize = (bytes: number) => {
    if (!bytes) return '—'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  const filtered = docs.filter(d =>
    d.file_name.toLowerCase().includes(search.toLowerCase()) ||
    (d.description || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div><h1 className="page-title">Documents</h1><p className="page-subtitle">Securely store GRA receipts, invoices, certificates and correspondence</p></div>
        <button className="btn-primary" onClick={() => fileRef.current?.click()}>
          <Icon name="upload_file" size="sm" />Upload Document
        </button>
      </div>

      {/* Upload zone */}
      <div className="card p-6 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary/40 transition-colors"
        onDragOver={e => e.preventDefault()} onDrop={handleDrop}>
        <div className="grid md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="label">Document Type</label>
            <select className="input-field" value={docType} onChange={e => setDocType(e.target.value)}>
              {DOC_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="label">Description (optional)</label>
            <input className="input-field" placeholder="e.g. VAT receipt for January 2026" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-center cursor-pointer" onClick={() => fileRef.current?.click()}>
          {uploading ? (
            <><div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-3" /><p className="font-semibold text-slate-600 dark:text-slate-400">Uploading...</p></>
          ) : (
            <><div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3"><Icon name="cloud_upload" size="xl" className="text-primary" /></div>
            <p className="font-bold text-slate-700 dark:text-slate-300">Click or drag & drop to upload</p>
            <p className="text-sm text-slate-400 mt-1">Supports PDF, Excel, Word, CSV, images — up to 50MB</p></>
          )}
        </div>
        <input ref={fileRef} type="file" className="hidden"
          accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.jpg,.jpeg,.png,.mp4"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = '' }} />
      </div>

      {/* Search */}
      <div className="relative">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
        <input className="input-field pl-10" placeholder="Search documents..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Documents list */}
      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center text-slate-400">
          <Icon name="folder_open" size="xl" className="block mx-auto mb-3 opacity-40" />
          <p className="font-semibold text-lg mb-1">{search ? 'No documents match your search' : 'No documents uploaded yet'}</p>
          <p className="text-sm">Upload GRA receipts, invoices, certificates and correspondence</p>
          <button className="btn-primary mt-4 mx-auto" onClick={() => fileRef.current?.click()}>Upload First Document</button>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map(d => (
            <div key={d.id} className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Icon name={d.file_type?.includes('pdf') ? 'picture_as_pdf' : d.file_type?.includes('image') ? 'image' : 'description'} size="sm" className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{d.file_name}</p>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="badge-neutral text-[10px]">{(d.document_type || 'general').replace(/_/g, ' ')}</span>
                  <span className="text-xs text-slate-400">{formatSize(d.file_size)}</span>
                  <span className="text-xs text-slate-400">{new Date(d.created_at).toLocaleDateString('en-GH', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>
                {d.description && <p className="text-xs text-slate-400 mt-0.5">{d.description}</p>}
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {d.url && (
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs px-3 py-1.5">
                    <Icon name="download" size="sm" />Download
                  </a>
                )}
                <button className="btn-secondary text-xs px-3 py-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                  onClick={async () => {
                    if (!confirm('Delete this document?')) return
                    try {
                      await documentApi.delete(d.id)
                      toast.success('Document deleted')
                      setDocs(p => p.filter(x => x.id !== d.id))
                    } catch { toast.error('Could not delete document') }
                  }}>
                  <Icon name="delete" size="sm" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default DocumentsPage
