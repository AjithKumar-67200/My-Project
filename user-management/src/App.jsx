import { useState, useEffect } from 'react'
import Popup from './Popup'

const API = 'http://localhost:8080/api'

function getSavedUser() {
  try {
    const raw = localStorage.getItem('loggedUser')
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

function App() {
  const savedUser = getSavedUser()
  const [page, setPage] = useState(savedUser ? 'list' : 'login')
  const [msg, setMsg] = useState('')
  const [loggedUser, setLoggedUser] = useState(savedUser)

  // login form
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  // create user form
  const [fullName, setFullName] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [admin, setAdmin] = useState(false)

  // user list
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [pageNo, setPageNo] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  // popup: null | { type: 'view'|'edit'|'delete', user, form? }
  const [popup, setPopup] = useState(null)
  // confirm: null | 'save' | 'discard'
  const [confirm, setConfirm] = useState(null)

  useEffect(() => {
    if (!loggedUser) return

    async function checkSession() {
      try {
        const res = await fetch(API + '/users/' + loggedUser.id)
        if (!res.ok) {
          localStorage.removeItem('loggedUser')
          setLoggedUser(null)
          setPage('login')
          setMsg('Your account no longer exists. Please login again.')
          return
        }
        loadUsers(0, '')
      } catch (e) {
        loadUsers(0, '')
      }
    }

    checkSession()
  }, [])

  async function doLogin(e) {
    e.preventDefault()
    setMsg('')
    try {
      const res = await fetch(API + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Login failed')
      localStorage.setItem('loggedUser', JSON.stringify(data))
      setLoggedUser(data)
      setPage('list')
      loadUsers(0, '')
    } catch (err) {
      setMsg(err.message)
    }
  }

  async function doCreate(e) {
    e.preventDefault()
    setMsg('')
    try {
      const res = await fetch(API + '/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          username: newUsername,
          password: newPassword,
          email,
          phone,
          admin
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Create failed')
      setFullName('')
      setNewUsername('')
      setNewPassword('')
      setEmail('')
      setPhone('')
      setAdmin(false)
      setMsg('User saved. Please login.')
      setPage('login')
    } catch (err) {
      setMsg(err.message)
    }
  }

  async function loadUsers(p, s) {
    setMsg('')
    try {
      let url = API + '/users?page=' + p + '&size=5'
      if (s) url = url + '&search=' + encodeURIComponent(s)
      const res = await fetch(url)
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load users')
      setUsers(data.content || [])
      setTotalPages(data.totalPages || 0)
      setPageNo(p)
    } catch (err) {
      setMsg(err.message)
      setUsers([])
    }
  }

  async function openView(id) {
    try {
      const res = await fetch(API + '/users/' + id)
      const u = await res.json()
      if (!res.ok) throw new Error(u.message || 'Not found')
      setPopup({ type: 'view', user: u })
    } catch (err) {
      setMsg(err.message)
    }
  }

  async function openEdit(id) {
    try {
      const res = await fetch(API + '/users/' + id)
      const u = await res.json()
      if (!res.ok) throw new Error(u.message || 'Not found')
      setConfirm(null)
      setPopup({
        type: 'edit',
        user: u,
        form: {
          fullName: u.fullName,
          username: u.username,
          email: u.email,
          phone: u.phone || '',
          password: '',
          admin: u.admin
        }
      })
    } catch (err) {
      setMsg(err.message)
    }
  }

  function openDelete(u) {
    if (!loggedUser.admin) {
      setMsg('Only admin users can delete.')
      return
    }
    setConfirm(null)
    setPopup({ type: 'delete', user: u })
  }

  function closePopup() {
    setConfirm(null)
    setPopup(null)
  }

  function isEditChanged() {
    if (!popup || popup.type !== 'edit') return false
    const u = popup.user
    const f = popup.form
    return (
      f.fullName !== (u.fullName || '') ||
      f.username !== (u.username || '') ||
      f.email !== (u.email || '') ||
      f.phone !== (u.phone || '') ||
      f.admin !== u.admin ||
      (f.password && f.password.length > 0)
    )
  }

  function cancelEdit() {
    if (isEditChanged()) {
      setConfirm('discard')
      return
    }
    closePopup()
  }

  function askSave(e) {
    e.preventDefault()
    if (!isEditChanged()) {
      setMsg('No changes to save.')
      closePopup()
      return
    }
    setConfirm('save')
  }

  function updateForm(field, value) {
    setPopup({
      ...popup,
      form: { ...popup.form, [field]: value }
    })
  }

  async function doSaveEdit() {
    try {
      const body = { ...popup.form }
      if (!body.password) delete body.password
      const res = await fetch(API + '/users/' + popup.user.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Update failed')
      closePopup()
      setMsg('User updated.')
      loadUsers(pageNo, search)
    } catch (err) {
      setConfirm(null)
      setMsg(err.message)
    }
  }

  async function doDeleteConfirm() {
    const deletedId = popup.user.id
    try {
      const res = await fetch(API + '/users/' + deletedId, {
        method: 'DELETE',
        headers: { 'X-User-Id': String(loggedUser.id) }
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.message || 'Delete failed')
      }
      closePopup()

      // If you deleted yourself, clear session and go to login
      if (deletedId === loggedUser.id) {
        localStorage.removeItem('loggedUser')
        setLoggedUser(null)
        setPage('login')
        setMsg('Your account was deleted. Please login with another user.')
        return
      }

      setMsg('User deleted.')
      loadUsers(pageNo, search)
    } catch (err) {
      setMsg(err.message)
    }
  }

  async function doSendMail(id) {
    try {
      const res = await fetch(API + '/users/' + id + '/send-mail', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Mail failed')
      setMsg('Mail sent.')
    } catch (err) {
      setMsg(err.message)
    }
  }

  function logout() {
    localStorage.removeItem('loggedUser')
    setLoggedUser(null)
    setPage('login')
    setMsg('')
    setUsername('')
    setPassword('')
    setPopup(null)
    setConfirm(null)
  }

  // ---------- LOGIN PAGE ----------
  if (page === 'login') {
    return (
      <div className="wrap">
        <h1>User Management</h1>
        <div className="box">
          <h2>Login</h2>
          {msg && <p className="msg">{msg}</p>}
          <form onSubmit={doLogin}>
            <label>Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required />
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <br />
            <button type="submit">Login</button>
          </form>
          <p>
            No account?{' '}
            <button type="button" className="link" onClick={() => { setMsg(''); setPage('create') }}>
              Create User
            </button>
          </p>
        </div>
      </div>
    )
  }

  // ---------- CREATE USER PAGE ----------
  if (page === 'create') {
    return (
      <div className="wrap">
        <h1>User Management</h1>
        <div className="box">
          <h2>Create User</h2>
          {msg && <p className="msg">{msg}</p>}
          <form onSubmit={doCreate}>
            <label>Full Name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            <label>Username</label>
            <input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} required />
            <label>Password</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label>Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
            <label>
              <input type="checkbox" checked={admin} onChange={(e) => setAdmin(e.target.checked)} />
              {' '}Admin User
            </label>
            <br />
            <button type="submit">Save</button>
            <button type="button" onClick={() => { setMsg(''); setPage('login') }}>Cancel</button>
          </form>
        </div>
      </div>
    )
  }

  // ---------- USER LIST PAGE ----------
  return (
    <div className="wrap wide">
      <div className="top">
        <h1>User Management</h1>
        <span>
          Hello, {loggedUser.fullName || loggedUser.username}
          {loggedUser.admin ? ' (Admin)' : ''}
          <button type="button" onClick={logout} style={{ marginLeft: 10 }}>Logout</button>
        </span>
      </div>

      <div className="box">
        <h2>All Users</h2>
        {msg && <p className="msg">{msg}</p>}

        <div className="search">
          <input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" onClick={() => loadUsers(0, search)}>Search</button>
          <button type="button" onClick={() => { setSearch(''); loadUsers(0, '') }}>Clear</button>
        </div>

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Username</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="7">No users found</td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.fullName}</td>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>{u.phone || '-'}</td>
                  <td>{u.admin ? 'Admin' : 'User'}</td>
                  <td>
                    <button type="button" onClick={() => openView(u.id)}>View</button>
                    <button type="button" onClick={() => openEdit(u.id)}>Edit</button>
                    {loggedUser.admin && (
                      <button type="button" onClick={() => openDelete(u)}>Delete</button>
                    )}
                    <button type="button" onClick={() => doSendMail(u.id)}>Send Mail</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="pager">
          <button type="button" disabled={pageNo === 0} onClick={() => loadUsers(pageNo - 1, search)}>
            Prev
          </button>
          <span> Page {pageNo + 1} of {totalPages || 1} </span>
          <button type="button" disabled={pageNo >= totalPages - 1} onClick={() => loadUsers(pageNo + 1, search)}>
            Next
          </button>
        </div>
      </div>

      {popup && popup.type === 'view' && (
        <Popup title="View User" onClose={closePopup}>
          <label>Full Name</label>
          <input value={popup.user.fullName || ''} readOnly />
          <label>Username</label>
          <input value={popup.user.username || ''} readOnly />
          <label>Email</label>
          <input value={popup.user.email || ''} readOnly />
          <label>Phone</label>
          <input value={popup.user.phone || ''} readOnly />
          <label>Admin User</label>
          <input value={popup.user.admin ? 'Yes' : 'No'} readOnly />
          <br />
          <button type="button" onClick={closePopup}>Close</button>
        </Popup>
      )}

      {popup && popup.type === 'edit' && (
        <Popup title="Edit User" onClose={cancelEdit}>
          <form onSubmit={askSave}>
            <label>Full Name</label>
            <input
              value={popup.form.fullName}
              onChange={(e) => updateForm('fullName', e.target.value)}
              required
            />
            <label>Username</label>
            <input
              value={popup.form.username}
              onChange={(e) => updateForm('username', e.target.value)}
              required
            />
            <label>Email</label>
            <input
              type="email"
              value={popup.form.email}
              onChange={(e) => updateForm('email', e.target.value)}
              required
            />
            <label>Phone</label>
            <input
              value={popup.form.phone}
              onChange={(e) => updateForm('phone', e.target.value)}
            />
            <label>New Password (leave blank to keep current)</label>
            <input
              type="password"
              value={popup.form.password}
              onChange={(e) => updateForm('password', e.target.value)}
            />
            <label>
              <input
                type="checkbox"
                checked={popup.form.admin}
                onChange={(e) => updateForm('admin', e.target.checked)}
              />
              {' '}Admin User
            </label>
            <br />
            <button type="submit">Save</button>
            <button type="button" onClick={cancelEdit}>Cancel</button>
          </form>
        </Popup>
      )}

      {popup && popup.type === 'delete' && (
        <Popup title="Delete User" onClose={closePopup}>
          <p>
            Are you sure you want to delete user{' '}
            <b>{popup.user.fullName || popup.user.username}</b>?
          </p>
          <button type="button" className="btn-danger" onClick={doDeleteConfirm}>
            Delete
          </button>
          <button type="button" onClick={closePopup}>Cancel</button>
        </Popup>
      )}

      {/* Confirm Save - same style as delete */}
      {confirm === 'save' && (
        <Popup title="Confirm Save" onClose={() => setConfirm(null)}>
          <p>Are you sure you want to save the changes?</p>
          <button type="button" onClick={doSaveEdit}>Save</button>
          <button type="button" onClick={() => setConfirm(null)}>Cancel</button>
        </Popup>
      )}

      {/* Confirm Cancel/Discard - same style as delete */}
      {confirm === 'discard' && (
        <Popup title="Confirm Cancel" onClose={() => setConfirm(null)}>
          <p>You have unsaved changes. Discard them?</p>
          <button type="button" className="btn-danger" onClick={closePopup}>
            Discard
          </button>
          <button type="button" onClick={() => setConfirm(null)}>Keep Editing</button>
        </Popup>
      )}
    </div>
  )
}

export default App
