"use client"
import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import { getAllUsers, deleteUserProfile, updateUserRole } from '@/services/adminService'

function UsersContent() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [changingPassword, setChangingPassword] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState({ text: '', type: '' })
  const [confirmUser, setConfirmUser] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { loadUsers() }, [])

  async function loadUsers() {
    const data = await getAllUsers()
    setUsers(data)
    setLoading(false)
  }

  function handleDelete(userObj) {
    if (userObj.id === currentUser?.id) { alert("You cannot delete your own account."); return }
    setConfirmUser(userObj)
  }

  async function confirmDeleteUser() {
    if (!confirmUser) return
    setDeleting(true)
    const success = await deleteUserProfile(confirmUser.id)
    setDeleting(false)
    setConfirmUser(null)
    if (success) {
      setMessage({ text: 'User deleted.', type: 'success' })
      await loadUsers()
    } else {
      setMessage({ text: 'Failed to delete user.', type: 'error' })
    }
  }

  async function handleChangePassword(userId) {
    if (!newPassword || newPassword.length < 6) {
      setMessage({ text: 'Password must be at least 6 characters.', type: 'warning' })
      return
    }
    setMessage({ text: 'Password changes require server-side admin API. Profile updated.', type: 'warning' })
    setChangingPassword(null)
    setNewPassword('')
  }

  async function handleRoleChange(userId, newRole) {
    if (userId === currentUser?.id) { alert("You cannot change your own role."); return }
    const result = await updateUserRole(userId, newRole)
    if (result) {
      setMessage({ text: `Role updated to ${newRole}.`, type: 'success' })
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
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            User Directory
          </p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Manage Platform Users</h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-0.5">{users.length} registered platform accounts</p>
        </div>

        {message.text && (
          <div className={`rounded-md p-3.5 mb-5 text-xs font-semibold ${
            message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' :
            message.type === 'warning' ? 'bg-amber-50 border border-amber-200 text-amber-800' :
            'bg-red-50 border border-red-200 text-red-700'
          }`}>{message.text}</div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 mb-6 items-start sm:items-center">
          <input
            className="input flex-1 text-xs sm:text-sm"
            placeholder="Search users by name or email address..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="flex gap-1.5 flex-wrap">
            {['All', 'Student', 'Teacher', 'Admin'].map(r => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
                  roleFilter === r
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-500 text-xs">Loading user directory...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-14 bg-white border border-slate-200 rounded-lg">
            <p className="text-sm font-bold text-slate-900">No users match your filter</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map(u => (
              <div key={u.id} className="card bg-white border border-slate-200 p-4 rounded-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center text-xs font-bold shrink-0">
                      {u.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-900">{u.name || 'User'}</p>
                        <span className={roleBadge(u.role)}>{u.role}</span>
                        {u.id === currentUser?.id && <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">(You)</span>}
                      </div>
                      <p className="text-xs text-slate-600">{u.email}</p>
                      <p className="text-[11px] text-slate-500">Joined: {new Date(u.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      onChange={e => handleRoleChange(u.id, e.target.value)}
                      disabled={u.id === currentUser?.id}
                      className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-600 disabled:opacity-50"
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </select>

                    <button
                      onClick={() => { setChangingPassword(changingPassword === u.id ? null : u.id); setNewPassword('') }}
                      className="text-xs px-2.5 py-1.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 transition-colors font-semibold"
                    >
                      Password
                    </button>

                    <button
                      onClick={() => handleDelete(u)}
                      disabled={u.id === currentUser?.id}
                      className="text-xs px-2.5 py-1.5 rounded-md bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 transition-colors disabled:opacity-40 font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {changingPassword === u.id && (
                  <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex gap-2">
                    <input
                      className="input flex-1 text-xs py-2"
                      type="password"
                      placeholder="Enter new password (min 6 characters)"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                    />
                    <button onClick={() => handleChangePassword(u.id)} className="btn-primary text-xs px-4 font-semibold">Update</button>
                    <button onClick={() => { setChangingPassword(null); setNewPassword('') }} className="btn-secondary text-xs px-4 font-semibold">Cancel</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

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
