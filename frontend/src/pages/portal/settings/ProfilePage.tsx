import React,{useState} from 'react'
import {Input,Icon} from '../../../components/ui'
import {useAppDispatch,useAppSelector} from '../../../store'
import {logoutUser,setUser} from '../../../store/slices/authSlice'
import {userApi} from '../../../services/api'
import {useNavigate} from 'react-router-dom'
import toast from 'react-hot-toast'
const ProfilePage:React.FC=()=>{
  const dispatch=useAppDispatch()
  const navigate=useNavigate()
  const {user}=useAppSelector(s=>s.auth)
  const [showLogout,setShowLogout]=useState(false)
  const [form,setForm]=useState({full_name:user?.full_name||'',phone:''})
  const [pwForm,setPwForm]=useState({current_password:'',new_password:'',confirm:''})
  const handleSave=async()=>{
    try{await userApi.updateProfile(form);toast.success('Profile updated')}
    catch{toast.error('Failed to update profile')}
  }
  const handlePw=async()=>{
    if(pwForm.new_password!==pwForm.confirm){toast.error('Passwords do not match');return}
    try{await userApi.changePassword({current_password:pwForm.current_password,new_password:pwForm.new_password});toast.success('Password changed');setPwForm({current_password:'',new_password:'',confirm:''})}
    catch(err:unknown){const e=err as {response?:{data?:{detail?:string}}};toast.error(e.response?.data?.detail||'Failed')}
  }
  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div><h1 className="page-title">My Profile</h1><p className="page-subtitle">Personal details and account management</p></div>
      <div className="card p-6">
        <div className="flex items-center gap-6 mb-6">
          <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center text-white text-2xl font-extrabold flex-shrink-0">
            {user?.full_name?.split(' ').map(n=>n[0]).join('').slice(0,2)||'KM'}
          </div>
          <div><h2 className="text-xl font-extrabold">{user?.full_name}</h2><p className="text-sm text-slate-500">{user?.email}</p><span className="badge-primary mt-2 inline-flex capitalize">{user?.role?.replace(/_/g,' ')}</span></div>
          <button className="btn-secondary ml-auto text-xs py-2" onClick={()=>toast('Opening upload...')}><Icon name="photo_camera" size="sm"/>Change Photo</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Full Name" value={form.full_name} onChange={e=>setForm(f=>({...f,full_name:e.target.value}))}/>
          <Input label="Email Address" type="email" value={user?.email||''} readOnly/>
          <Input label="Phone Number" placeholder="+233 20 000 0000" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/>
          <div><label className="label">Role</label><input className="input-field capitalize" value={user?.role?.replace(/_/g,' ')||''} readOnly/></div>
        </div>
        <div className="flex justify-end mt-4"><button className="btn-primary" onClick={handleSave}>Save Profile</button></div>
      </div>
      <div className="card p-6 space-y-4">
        <h3 className="font-bold">Change Password</h3>
        <Input label="Current Password" type="password" placeholder="********" value={pwForm.current_password} onChange={e=>setPwForm(f=>({...f,current_password:e.target.value}))}/>
        <Input label="New Password" type="password" placeholder="********" value={pwForm.new_password} onChange={e=>setPwForm(f=>({...f,new_password:e.target.value}))}/>
        <Input label="Confirm New Password" type="password" placeholder="********" value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))}/>
        <div className="flex justify-end"><button className="btn-primary" onClick={handlePw}>Update Password</button></div>
      </div>
      <div className="card p-6 border border-red-200 dark:border-red-500/30">
        <h3 className="font-bold text-red-600 mb-4">Danger Zone</h3>
        <div className="flex items-center justify-between">
          <div><p className="font-semibold text-sm">Sign Out</p><p className="text-xs text-slate-400">Sign out of your TaxSmart GH account</p></div>
          <button className="btn-danger text-xs py-2 px-4" onClick={()=>setShowLogout(true)}>Sign Out</button>
        </div>
      </div>
      {showLogout&&(
        <div className="modal-overlay" onClick={()=>setShowLogout(false)}>
          <div className="modal-content max-w-sm mx-4" onClick={e=>e.stopPropagation()}>
            <div className="p-6 text-center space-y-4">
              <Icon name="logout" className="text-slate-400 block mx-auto" size="xl"/>
              <h2 className="text-lg font-bold">Sign out?</h2>
              <p className="text-sm text-slate-500">You'll need to sign back in to access your account.</p>
              <div className="flex gap-3 justify-center">
                <button className="btn-secondary" onClick={()=>setShowLogout(false)}>Cancel</button>
                <button className="btn-danger" onClick={()=>dispatch(logoutUser()).then(()=>navigate('/login'))}>Sign Out</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
export default ProfilePage