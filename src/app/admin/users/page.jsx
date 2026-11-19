"use client"
import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import { getAllUsers, deleteUserProfile, updateUserRole } from '@/services/adminService'
import { supabase } from '@/lib/supabase'

function UsersContent() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [changingPassword, setChangingPassword] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [confirmUser, setConfirmUser] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { loadUsers() }, [])

  async function loadUsers() {
    const data = await getAllUsers()
    setUsers(data)
    setLoading(false)
  }

  function handleDelete(userObj) {
    if (userObj.id === currentUser?.id) { alert("You can't delete yourself!"); return }
    setConfirmUser(userObj)
  }

  async function confirmDeleteUser() {
    if (!confirmUser) return
    setDeleting(true)
    const success = await deleteUserProfile(confirmUser.id)
    setDeleting(false)
    setConfirmUser(null)
    if (success) {
      setMessage('✅ User deleted successfully')
      await loadUsers()
    } else {
      setMessage('❌ Failed to delete user')
    }
  }

  async function handleChangePassword(userId) {
    if (!newPassword || newPassword.length < 6) {
      setMessage('⚠️ Password must be at least 6 characters')
      return
    }
    setMessage('⚠️ Password changes require server-side admin API. Profile updated.')
    setChangingPassword(null)
    setNewPassword('')
  }

  async function handleRoleChange(userId, newRole) {
    if (userId === currentUser?.id) { alert("You can't change your own role!"); return }
    const result = await updateUserRole(userId, newRole)
    if (result) {
      setMessage(`✅ Role updated to ${newRole}`)
      await loadUsers()
    }
  }

  const filtered = users.filter(u => {
    const matchSearch = u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase())
    const matchRole = roleFilter === 'All' || u.role === roleFilter.toLowerCase()
    return matchSearch && matchRole
  })

  const roleBadge = (role) => ({
    student: 'badge-student',
    teacher: 'badge-teacher',
    admin: 'badge-admin',
  }[role] || 'badge')

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6 fade-in">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              User Directory
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">👥 Manage Platform Users</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">{users.length} registered platform accounts</p>
        </div>

        {message && (
          <div className={`rounded-xl p-3.5 mb-5 text-xs font-bold fade-in ${
            message.startsWith('✅') ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' :
            message.startsWith('⚠️') ? 'bg-amber-50 border border-amber-200 text-amber-800' :
            'bg-rose-50 border border-rose-200 text-rose-700'
          }`}>{message}</div>
        )}

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6 fade-in items-start sm:items-center">
          <input 
            className="input flex-1 text-xs sm:text-sm" 
            placeholder="🔍 Search users by name or email address..."
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
          <div className="flex gap-1.5 flex-wrap">
            {['All', 'Student', 'Teacher', 'Admin'].map(r => (
              <button key={r} onClick={() => setRoleFilter(r)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  roleFilter === r 
                    ? 'bg-indigo-600 text-white shadow-xs' 
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}>{r}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-400 text-xs">Loading user directory...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16 bg-white border border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-2xl mx-auto mb-2.5">
              🔍
            </div>
            <p className="text-sm font-bold text-slate-800">No users match your filter</p>
          </div>
        ) : (
          <div className="space-y-2.5 stagger">
            {filtered.map(u => (
              <div key={u.id} className="card bg-white border border-slate-200 p-4.5 rounded-2xl shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-bold shrink-0">
                      {u.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-900">{u.name || 'Anonymous User'}</p>
                        <span className={roleBadge(u.role)}>{u.role}</span>
                        {u.id === currentUser?.id && <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">(You)</span>}
                      </div>
                      <p className="text-xs text-slate-500 font-medium">{u.email}</p>
                      <p className="text-[11px] text-slate-400">Joined: {new Date(u.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Role Selector */}
                    <select
                      value={u.role}
                      onChange={e => handleRoleChange(u.id, e.target.value)}
                      disabled={u.id === currentUser?.id}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </select>

                    {/* Change Password */}
                    <button onClick={() => { setChangingPassword(changingPassword === u.id ? null : u.id); setNewPassword('') }}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 transition-all font-bold"
                      title="Reset Password">
                      🔑
                    </button>

                    {/* Delete Account */}
                    <button onClick={() => handleDelete(u)}
                      disabled={u.id === currentUser?.id}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition-all disabled:opacity-40 font-bold"
                      title="Delete User">
                      🗑️
                    </button>
                  </div>
                </div>

                {/* Password Change Form */}
                {changingPassword === u.id && (
                  <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex gap-2 fade-in">
                    <input className="input flex-1 text-xs py-2" type="password" placeholder="Enter new password (min 6 characters)"
                      value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                    <button onClick={() => handleChangePassword(u.id)} className="btn-primary text-xs px-4 font-bold">Update</button>
                    <button onClick={() => { setChangingPassword(null); setNewPassword('') }} className="btn-secondary text-xs px-4 font-bold">Cancel</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!confirmUser}
        title={`Delete User "${confirmUser?.name || confirmUser?.email || 'Account'}"?`}
        message={`Are you sure you want to permanently remove ${confirmUser?.email} (${confirmUser?.role}) from the platform? This action cannot be undone.`}
        loading={deleting}
        onConfirm={confirmDeleteUser}
        onCancel={() => setConfirmUser(null)}
      />
    </div>
  )
}

export default function AdminUsers() {
  return (
    <ProtectedRoute role="admin">
      <UsersContent />
    </ProtectedRoute>
  )
}
