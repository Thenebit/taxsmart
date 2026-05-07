import React, { useState, useEffect, useRef } from 'react'
import { Icon } from '../../../components/ui'
import { cmsApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface Asset { key: string; url: string; file_type?: string; file_size?: number; created_at?: string }

const AdminMediaPage: React.FC = () => {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadKey, setUploadKey] = useState('hero_image')
  const fileRef = useRef<HTMLInputElement>(null)

  const ASSET_KEYS = [
    { value: 'logo', label: 'Site Logo' },
    { value: 'hero_image', label: 'Hero Image (Landing Page)' },
    { value: 'about_banner', label: 'About Page Banner' },
    { value: 'favicon', label: 'Favicon' },
  ]

  const load = async () => {
    setLoading(true)
    try {
      const data = await cmsApi.getAssets() as Record<string, Asset>
      const list = Object.entries(data || {}).map(([assetKey, val]) => ({ key: assetKey, ...val as Omit<Asset, 'key'> }))
      setAssets(list)
    } catch { setAssets([]) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleUpload = async (file: File) => {
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('key', uploadKey)
      await cmsApi.uploadAsset(form)
      toast.success(`${ASSET_KEYS.find(k => k.value === uploadKey)?.label || uploadKey} uploaded`)
      load()
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Upload failed')
    } finally { setUploading(false) }
  }

  const handleDelete = async (key: string) => {
    if (!confirm(`Delete ${key}? This cannot be undone.`)) return
    try {
      await cmsApi.deleteAsset(key)
      toast.success(`${key} deleted`)
      setAssets(p => p.filter(a => a.key !== key))
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Delete failed')
    }
  }

  const isImage = (url: string) => /\.(jpg|jpeg|png|gif|webp|svg|ico)$/i.test(url)
  const isVideo = (url: string) => /\.(mp4|webm|mov)$/i.test(url)

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Media Manager</h1><p className="page-subtitle">Manage published images, logos and media files</p></div>

      {/* Upload */}
      <div className="card p-6">
        <h3 className="font-bold text-slate-900 dark:text-white mb-4">Upload Media</h3>
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-48">
            <label className="label">Asset Slot</label>
            <select className="input-field" value={uploadKey} onChange={e => setUploadKey(e.target.value)}>
              {ASSET_KEYS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
          </div>
          <button className="btn-primary" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <><Icon name="autorenew" size="sm" className="animate-spin"/>Uploading...</>
              : <><Icon name="upload" size="sm"/>Choose File & Upload</>}
          </button>
        </div>
        <input ref={fileRef} type="file" className="hidden"
          accept="image/*,video/*"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = '' }}/>
        <p className="text-xs text-slate-400 mt-3">Supports JPG, PNG, SVG, WebP, MP4. Logo recommended: 200×60px. Hero image: 1200×600px.</p>
      </div>

      {/* Asset grid */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-40 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse"/>)}
        </div>
      ) : assets.length === 0 ? (
        <div className="card p-12 text-center text-slate-400">
          <Icon name="image" size="xl" className="block mx-auto mb-3 opacity-40"/>
          <p className="font-semibold">No media uploaded yet</p>
          <p className="text-sm mt-1">Upload your logo, hero image and other assets above</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {assets.map(a => (
            <div key={a.key} className="card overflow-hidden group">
              <div className="relative h-40 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                {isImage(a.url) ? (
                  <img src={a.url} alt={a.key} className="w-full h-full object-contain p-2"/>
                ) : isVideo(a.url) ? (
                  <video src={a.url} className="w-full h-full object-cover" controls/>
                ) : (
                  <Icon name="insert_drive_file" size="xl" className="text-slate-400"/>
                )}
                {/* Overlay actions */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <a href={a.url} target="_blank" rel="noopener noreferrer"
                    className="w-9 h-9 bg-white rounded-xl flex items-center justify-center hover:bg-blue-50" title="View">
                    <Icon name="open_in_new" size="sm" className="text-primary"/>
                  </a>
                  <button onClick={() => handleDelete(a.key)}
                    className="w-9 h-9 bg-white rounded-xl flex items-center justify-center hover:bg-red-50" title="Delete">
                    <Icon name="delete" size="sm" className="text-red-500"/>
                  </button>
                </div>
              </div>
              <div className="p-3">
                <p className="font-semibold text-sm text-slate-900 dark:text-white capitalize">{a.key.replace(/_/g, ' ')}</p>
                <p className="text-xs text-slate-400 truncate">{a.url}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export default AdminMediaPage
