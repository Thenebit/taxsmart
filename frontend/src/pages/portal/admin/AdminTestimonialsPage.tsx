import React,{useState,useEffect} from 'react'
import {Icon,Modal,Input,Textarea} from '../../../components/ui'
import {adminApi} from '../../../services/api'
import toast from 'react-hot-toast'
interface T{id:string;name:string;role:string;content:string;rating:number;is_active:boolean;display_order:number}
const AdminTestimonialsPage:React.FC=()=>{
  const [items,setItems]=useState<T[]>([])
  const [showModal,setShowModal]=useState(false)
  const [editing,setEditing]=useState<T|null>(null)
  const [form,setForm]=useState({name:'',role:'',content:'',rating:5,is_active:true,display_order:0})
  useEffect(()=>{adminApi.testimonials.list().then((d:any)=>{if(Array.isArray(d))setItems(d)}).catch(()=>{})},[])
  const openNew=()=>{setEditing(null);setForm({name:'',role:'',content:'',rating:5,is_active:true,display_order:items.length});setShowModal(true)}
  const openEdit=(t:T)=>{setEditing(t);setForm({name:t.name,role:t.role,content:t.content,rating:t.rating,is_active:t.is_active,display_order:t.display_order});setShowModal(true)}
  const handleSave=async()=>{
    try{
      if(editing){await adminApi.testimonials.update(editing.id,form);setItems(p=>p.map(t=>t.id===editing.id?{...t,...form}:t));toast.success('Updated')}
      else{await adminApi.testimonials.create(form);toast.success('Created');adminApi.testimonials.list().then((d:any)=>{if(Array.isArray(d))setItems(d)})}
    }catch{toast.error('Failed to save')}
    setShowModal(false)
  }
  const handleDelete=async(id:string)=>{
    try{await adminApi.testimonials.delete(id);setItems(p=>p.filter(t=>t.id!==id));toast.success('Deleted')}
    catch{toast.error('Failed to delete')}
  }
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between"><div><h1 className="page-title">Testimonials</h1><p className="page-subtitle">Manage customer testimonials shown on the landing page carousel</p></div>
        <button className="btn-primary" onClick={openNew}><Icon name="add" size="sm"/>Add Testimonial</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map(t=>(
          <div key={t.id} className="card p-5">
            <div className="flex gap-1 mb-3">{Array.from({length:t.rating}).map((_,i)=><span key={i} className="material-symbols-outlined text-amber-400 text-sm filled">star</span>)}</div>
            <p className="text-sm text-slate-700 dark:text-slate-300 italic mb-4 line-clamp-3">"{t.content}"</p>
            <div className="flex items-center justify-between">
              <div><p className="font-bold text-sm">{t.name}</p><p className="text-xs text-slate-400">{t.role}</p></div>
              <div className="flex gap-2">
                <span className={t.is_active?'badge-success':'badge-neutral'}>{t.is_active?'Active':'Hidden'}</span>
                <button className="btn-ghost p-1" onClick={()=>openEdit(t)}><Icon name="edit" size="sm"/></button>
                <button className="btn-ghost p-1 text-red-500 hover:text-red-600" onClick={()=>handleDelete(t.id)}><Icon name="delete" size="sm"/></button>
              </div>
            </div>
          </div>
        ))}
        {items.length===0&&<div className="col-span-3 card p-12 text-center text-slate-400"><Icon name="format_quote" size="xl" className="block mx-auto mb-3"/><p>No testimonials yet. Add your first one!</p></div>}
      </div>
      <Modal open={showModal} onClose={()=>setShowModal(false)} title={editing?'Edit Testimonial':'Add Testimonial'}
        footer={<><button className="btn-secondary" onClick={()=>setShowModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Save</button></>}>
        <div className="space-y-4">
          <Input label="Customer Name *" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/>
          <Input label="Role / Business" placeholder="e.g. Freelance Designer, Accra" value={form.role} onChange={e=>setForm(f=>({...f,role:e.target.value}))}/>
          <div><label className="label">Testimonial *</label><textarea className="input-field h-24 resize-none" value={form.content} onChange={e=>setForm(f=>({...f,content:e.target.value}))}/></div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="label">Rating</label><select className="input-field" value={form.rating} onChange={e=>setForm(f=>({...f,rating:parseInt(e.target.value)}))}>{[5,4,3,2,1].map(r=><option key={r} value={r}>{"★".repeat(r)}</option>)}</select></div>
            <div><label className="label">Display Order</label><input type="number" className="input-field" value={form.display_order} onChange={e=>setForm(f=>({...f,display_order:parseInt(e.target.value)||0}))}/></div>
            <div className="flex flex-col justify-end"><label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-primary" checked={form.is_active} onChange={e=>setForm(f=>({...f,is_active:e.target.checked}))}/><span className="text-sm font-semibold">Active/Visible</span></label></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
export default AdminTestimonialsPage
