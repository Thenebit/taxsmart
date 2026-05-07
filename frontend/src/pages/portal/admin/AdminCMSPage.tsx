import React,{useState,useEffect} from 'react'
import {Icon,Alert,FileDropZone} from '../../../components/ui'
import {adminApi,cmsApi} from '../../../services/api'
import toast from 'react-hot-toast'

type CMSItem={key:string;section:string;content_type:string;value:string;metadata:any}
const sections=['landing','about','contact','footer']
const sectionLabels:Record<string,string>={landing:'Landing Page',about:'About Page',contact:'Contact Page',footer:'Footer'}

const AdminCMSPage:React.FC=()=>{
  const [items,setItems]=useState<CMSItem[]>([])
  const [sel,setSel]=useState('landing')
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState<string|null>(null)
  const [uploading,setUploading]=useState(false)
  const [localEdits,setLocalEdits]=useState<Record<string,string>>({})

  useEffect(()=>{
    adminApi.cms.getAll().then((d:any)=>{
      const arr=Object.entries(d).map(([key,val]:any)=>({key,...val}))
      setItems(arr as CMSItem[])
    }).catch(()=>{}).finally(()=>setLoading(false))
  },[])

  const sectionItems=items.filter(i=>i.section===sel)

  const handleSave=async(item:CMSItem)=>{
    setSaving(item.key)
    try{
      await adminApi.cms.update({key:item.key,value:localEdits[item.key]??item.value,section:item.section,content_type:item.content_type})
      setItems(p=>p.map(i=>i.key===item.key?{...i,value:localEdits[item.key]??i.value}:i))
      toast.success(`"${item.key}" updated`)
    }catch{toast.error('Failed to save')}
    finally{setSaving(null)}
  }

  const handleAssetUpload=async(key:string,file:File)=>{
    setUploading(true)
    try{
      await adminApi.cms.uploadAsset(key,file)
      toast.success(`Asset "${key}" uploaded`)
    }catch{toast.error('Upload failed')}
    finally{setUploading(false)}
  }

  const getValue=(item:CMSItem)=>localEdits[item.key]??item.value

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Content Manager</h1><p className="page-subtitle">Edit all dynamic content across the website -- changes go live immediately</p></div>
      <Alert type="info">All changes are reflected on the live website immediately after saving. Admin actions are logged in the audit trail.</Alert>
      <div className="flex gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        {sections.map(s=>(
          <button key={s} onClick={()=>setSel(s)} className={`tab-btn ${sel===s?'active':''}`}>{sectionLabels[s]||s}</button>
        ))}
        <button onClick={()=>setSel('assets')} className={`tab-btn ${sel==='assets'?'active':''}`}>🖼 Assets & Media</button>
      </div>

      {sel==='assets'?(
        <div className="space-y-4">
          <div className="card p-6">
            <h3 className="font-bold mb-4">Upload Site Assets</h3>
            <p className="text-sm text-slate-500 mb-6">Upload images and media that appear on the website. Use the key names below to replace specific assets.</p>
            <div className="grid grid-cols-2 gap-6">
              {[{key:'logo',label:'Site Logo',hint:'PNG/SVG, transparent background'},{key:'hero_image',label:'Hero Section Image',hint:'Recommended: 800×600px'},{key:'about_team_photo',label:'About Page - Team Photo',hint:'Any aspect ratio works'},{key:'about_video',label:'About Page - Video',hint:'MP4 format'},{key:'contact_map',label:'Contact Page - Map/Office Image',hint:'Any image showing your location'}].map(a=>(
                <div key={a.key} className="border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                  <p className="font-semibold text-sm mb-1">{a.label}</p>
                  <p className="text-xs text-slate-400 mb-3">Key: <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">{a.key}</code> - {a.hint}</p>
                  <FileDropZone onFile={f=>handleAssetUpload(a.key,f)} label={`Upload ${a.label}`}/>
                </div>
              ))}
            </div>
          </div>
        </div>
      ):(
        <div className="space-y-4">
          {loading?(
            <div className="card p-12 text-center"><div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto"/></div>
          ):sectionItems.length===0?(
            <div className="card p-12 text-center text-slate-400"><p>No content items for this section yet.</p></div>
          ):sectionItems.map(item=>(
            <div key={item.key} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <code className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-primary font-mono">{item.key}</code>
                  <span className="text-xs text-slate-400 ml-2 capitalize">{item.content_type}</span>
                </div>
                <button className="btn-primary text-xs py-1.5 px-4" onClick={()=>handleSave(item)} disabled={saving===item.key}>
                  {saving===item.key?<><Icon name="autorenew" size="sm" className="animate-spin"/>Saving...</>:<><Icon name="save" size="sm"/>Save</>}
                </button>
              </div>
              {item.content_type==='html'?(
                <textarea className="input-field h-48 resize-none font-mono text-xs"
                  value={getValue(item)} onChange={e=>setLocalEdits(p=>({...p,[item.key]:e.target.value}))}/>
              ):(
                <input className="input-field" value={getValue(item)} onChange={e=>setLocalEdits(p=>({...p,[item.key]:e.target.value}))}/>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export default AdminCMSPage
