import { useEffect, useMemo, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api'
const ADMIN_LOGIN = {
  identifier: 'test',
  password: 'test',
  securityKey: '20',
}
const SESSION_STORAGE_KEY = 'ats_session'
const CANDIDATE_STORAGE_KEY = 'ats_candidate_accounts'
const APPLICATION_STORAGE_PREFIX = 'ats_candidate_applications:'
const ROLES = {
  ADMIN: 'admin',
  RECRUITER: 'recruiter',
  HIRING_MANAGER: 'hiring_manager',
  CANDIDATE: 'candidate',
}
const ROLE_LABELS = {
  admin: '👨‍💼 Administrator',
  recruiter: '🎯 Recruiter',
  hiring_manager: '📋 Hiring Manager',
  candidate: '👤 Candidate',
}
const DEFAULT_CANDIDATES = [
  {
    name: 'Candidate',
    identifier: 'candidate',
    email: 'candidate@example.com',
    password: 'candidate',
    role: ROLES.CANDIDATE,
  },
]

const fallback = {
  jobs: [
    { id: 1, title: 'Senior Backend Engineer', status: 'open', team: 'Platform' },
    { id: 2, title: 'Product Designer', status: 'open', team: 'Experience' },
    { id: 3, title: 'Data Analyst', status: 'open', team: 'Insights' },
    { id: 4, title: 'QA Automation Lead', status: 'draft', team: 'Delivery' },
  ],
  applications: [
    { id: 1, job_id: 1, candidate_id: 22, status: 'shortlisted' },
    { id: 2, job_id: 2, candidate_id: 24, status: 'interviewing' },
    { id: 3, job_id: 3, candidate_id: 28, status: 'submitted' },
    { id: 4, job_id: 1, candidate_id: 29, status: 'reviewed' },
  ],
  interviews: [
    {
      id: 1,
      application_id: 2,
      interviewer_id: 7,
      scheduled_at: new Date().toISOString(),
      duration_minutes: 60,
      status: 'scheduled',
    },
    {
      id: 2,
      application_id: 4,
      interviewer_id: 5,
      scheduled_at: new Date(Date.now() + 86400000).toISOString(),
      duration_minutes: 45,
      status: 'scheduled',
    },
  ],
  audit: [
    { id: 1, action: 'job_created', timestamp: new Date().toISOString() },
    { id: 2, action: 'interview_scheduled', timestamp: new Date().toISOString() },
    { id: 3, action: 'application_status_updated', timestamp: new Date().toISOString() },
  ],
  users: [
    { id: 1, username: 'test', name: 'Admin', email: 'admin@example.com', is_staff: true },
    { id: 2, username: 'employee', name: 'Employee', email: 'employee@example.com', is_staff: false },
  ],
  notifications: [
    { id: 1, message: 'Offer approved for candidate #22', status: 'unread' },
    { id: 2, message: 'Interview rescheduled for Application #2', status: 'read' },
  ],
}

const tabs = [
  { id: 'overview', label: 'Pulse', description: 'Snapshot' },
  { id: 'jobs', label: 'Roles', description: 'Openings' },
  { id: 'applications', label: 'Flow', description: 'Candidates' },
  { id: 'interviews', label: 'Schedule', description: 'Interviews' },
  { id: 'notifications', label: 'Signals', description: 'Alerts' },
  { id: 'audit', label: 'Ledger', description: 'Audit' },
  { id: 'profile', label: 'Settings', description: 'Profile' },
]

const candidateTabIds = new Set(['overview', 'jobs', 'applications', 'notifications', 'profile'])
const recruiterTabIds = new Set(['overview', 'jobs', 'applications', 'interviews', 'notifications'])
const hiringManagerTabIds = new Set(['overview', 'jobs', 'applications', 'interviews', 'notifications', 'audit'])

const pipelineStages = [
  'submitted',
  'shortlisted',
  'interviewing',
  'reviewed',
  'hired',
  'rejected',
  'withdrawn',
]

const applicationStatusOptions = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'hired', label: 'Hired' },
]

function formatDate(value) {
  if (!value) return 'N/A'
  return new Date(value).toLocaleString()
}

function statusLabel(value) {
  if (!value) return 'Unknown'
  return value.replace(/_/g, ' ')
}

function applicationLabel(application) {
  const job = application.job_title || `Job #${application.job_id}`
  const candidate = application.candidate_name || `Candidate #${application.candidate_id}`
  return `${job} | ${candidate} | Application #${application.id}`
}

function statusTone(status) {
  const tones = {
    open: 'border-sage/40 bg-sage/15 text-sage',
    closed: 'border-ink/15 bg-ink/5 text-ink/60',
    draft: 'border-sun/50 bg-sun/20 text-ink/70',
    submitted: 'border-lagoon/40 bg-lagoon/15 text-lagoon',
    shortlisted: 'border-copper/40 bg-copper/15 text-copper',
    interviewing: 'border-sage/40 bg-sage/15 text-sage',
    reviewed: 'border-sun/50 bg-sun/20 text-ink/70',
    rejected: 'border-ink/15 bg-ink/5 text-ink/60',
    withdrawn: 'border-ink/15 bg-ink/5 text-ink/60',
    hired: 'border-sage/40 bg-sage/15 text-sage',
    scheduled: 'border-lagoon/40 bg-lagoon/15 text-lagoon',
    completed: 'border-sage/40 bg-sage/15 text-sage',
    canceled: 'border-ink/15 bg-ink/5 text-ink/60',
    unread: 'border-copper/40 bg-copper/15 text-copper',
    read: 'border-ink/15 bg-ink/5 text-ink/60',
  }
  return tones[status] || 'border-ink/15 bg-ink/5 text-ink/60'
}

function readJsonStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallbackValue
  } catch {
    return fallbackValue
  }
}

function readCandidateAccounts() {
  const stored = readJsonStorage(CANDIDATE_STORAGE_KEY, [])
  return [...DEFAULT_CANDIDATES, ...stored]
}

function saveCandidateAccount(account) {
  const stored = readJsonStorage(CANDIDATE_STORAGE_KEY, [])
  localStorage.setItem(CANDIDATE_STORAGE_KEY, JSON.stringify([...stored, account]))
}

function applicationStorageKey(session) {
  return `${APPLICATION_STORAGE_PREFIX}${session?.identifier || 'guest'}`
}

let csrfToken = ''

function requiresCsrf(method) {
  return !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method.toUpperCase())
}

async function getCsrfToken() {
  if (csrfToken) return csrfToken

  const response = await fetch(`${API_BASE}/csrf/`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })
  const payload = await response.json()
  csrfToken = payload?.csrfToken || ''
  return csrfToken
}

async function apiRequest(path, options = {}) {
  const method = options.method || 'GET'
  const session = readJsonStorage(SESSION_STORAGE_KEY, null)
  const config = {
    method,
    headers: {
      Accept: 'application/json',
      ...(session?.identifier ? { 'X-ATS-User': session.identifier } : {}),
      ...(session?.role ? { 'X-ATS-Role': session.role } : {}),
      ...(options.headers || {}),
    },
    credentials: 'include',
  }

  if (requiresCsrf(method)) {
    const token = await getCsrfToken()
    if (token) {
      config.headers['X-CSRFToken'] = token
    }
  }

  if (options.body) {
    config.headers['Content-Type'] = 'application/json'
    config.body = JSON.stringify(options.body)
  }

  const response = await fetch(`${API_BASE}${path}`, config)
  const text = await response.text()
  let payload = null

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const message = payload?.error || payload?.detail || `Request failed (${response.status})`
    throw new Error(message)
  }

  return payload
}

function ProfileScreen() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    current_password: '',
    new_password: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const data = await apiRequest('/accounts/profile/')
      setProfile(data)
      setForm({
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || '',
        current_password: '',
        new_password: '',
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.current_password && form.new_password) {
      setError('Current password required when setting a new password')
      return
    }

    if (form.new_password && form.new_password.length < 6) {
      setError('New password must be at least 6 characters')
      return
    }

    const payload = {
      first_name: form.first_name,
      last_name: form.last_name,
      email: form.email,
    }

    if (form.current_password) {
      payload.current_password = form.current_password
    }

    if (form.new_password) {
      payload.new_password = form.new_password
    }

    try {
      setUpdating(true)
      await apiRequest('/accounts/profile/update/', {
        method: 'POST',
        body: payload,
      })
      setSuccess('Profile updated successfully!')
      setForm((current) => ({
        ...current,
        current_password: '',
        new_password: '',
      }))
      await fetchProfile()
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return (
      <section className="space-y-6 animate-rise">
        <div className="panel p-6 text-center text-sm text-ink/60">Loading profile...</div>
      </section>
    )
  }

  return (
    <section className="space-y-6 animate-rise">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Account management</p>
        <h2 className="text-2xl font-display text-ink sm:text-3xl">Profile settings</h2>
      </div>

      {error && (
        <div className="rounded-2xl border border-copper/30 bg-copper/10 px-4 py-3 text-sm text-ink/80">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-2xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink/80">
          {success}
        </div>
      )}

      <div className="panel p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs uppercase tracking-[0.2em] text-ink/60 mb-2">First name</label>
              <input
                type="text"
                className="input-field w-full"
                value={form.first_name}
                onChange={(e) => handleChange('first_name', e.target.value)}
                placeholder="Your first name"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.2em] text-ink/60 mb-2">Last name</label>
              <input
                type="text"
                className="input-field w-full"
                value={form.last_name}
                onChange={(e) => handleChange('last_name', e.target.value)}
                placeholder="Your last name"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.2em] text-ink/60 mb-2">Email address</label>
            <input
              type="email"
              className="input-field w-full"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="your@email.com"
            />
          </div>

          <div className="border-t border-dune/20 pt-4 mt-4">
            <p className="text-sm font-semibold text-ink mb-4">Change password (optional)</p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs uppercase tracking-[0.2em] text-ink/60 mb-2">
                  Current password
                </label>
                <input
                  type="password"
                  className="input-field w-full"
                  value={form.current_password}
                  onChange={(e) => handleChange('current_password', e.target.value)}
                  placeholder="Enter current password"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.2em] text-ink/60 mb-2">New password</label>
                <input
                  type="password"
                  className="input-field w-full"
                  value={form.new_password}
                  onChange={(e) => handleChange('new_password', e.target.value)}
                  placeholder="Leave blank to keep current password"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <button type="submit" className="btn-primary" disabled={updating}>
              {updating ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [selectedRole, setSelectedRole] = useState(ROLES.CANDIDATE)
  const [form, setForm] = useState({
    name: '',
    identifier: '',
    email: '',
    password: '',
    securityKey: '',
  })
  const [authError, setAuthError] = useState('')

  const isAdmin = selectedRole === ROLES.ADMIN

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setAuthError('')

    const identifier = form.identifier.trim()
    const email = form.email.trim()
    const password = form.password.trim()
    const securityKey = form.securityKey.trim()

    if (mode === 'login' && isAdmin) {
      if (
        identifier === ADMIN_LOGIN.identifier &&
        password === ADMIN_LOGIN.password &&
        securityKey === ADMIN_LOGIN.securityKey
      ) {
        onAuthenticated({
          role: ROLES.ADMIN,
          name: 'Administrator',
          identifier: ADMIN_LOGIN.identifier,
        })
        return
      }
      setAuthError('Admin credentials or security key are invalid.')
      return
    }

    if (mode === 'login') {
      const candidate = readCandidateAccounts().find(
        (item) =>
          (item.identifier === identifier || item.email === identifier || item.email === email) &&
          item.password === password,
      )
      if (candidate) {
        onAuthenticated({
          role: selectedRole,
          name: candidate.name || candidate.identifier,
          identifier: candidate.identifier,
          email: candidate.email,
        })
        return
      }
      setAuthError(`${ROLE_LABELS[selectedRole]} credentials are invalid.`)
      return
    }

    if (isAdmin) {
      setAuthError('Admin access is fixed. Use the admin login.')
      return
    }

    if (!form.name.trim() || !identifier || !email || !password) {
      setAuthError('Name, username, email, and password are required.')
      return
    }

    const exists = readCandidateAccounts().some(
      (item) => item.identifier === identifier || item.email === email,
    )
    if (exists) {
      setAuthError('That username or email already exists.')
      return
    }

    const account = {
      name: form.name.trim(),
      identifier,
      email,
      password,
      role: selectedRole,
    }
    saveCandidateAccount(account)
    onAuthenticated({
      role: selectedRole,
      name: account.name,
      identifier: account.identifier,
      email: account.email,
    })
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-16 h-72 w-72 rounded-full bg-copper/30 blur-[110px] animate-pulseGlow" />
        <div className="absolute right-[-140px] top-[-60px] h-80 w-80 rounded-full bg-lagoon/25 blur-[130px] animate-drift" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-sun/35 blur-[110px] animate-pulseGlow" />
        <div className="absolute inset-0 bg-grid opacity-[0.18]" />
      </div>
      <div className="gradient-bar animate-shimmer" />

      <main className="relative z-10 mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="space-y-5">
          <span className="badge border-dune/50 bg-white/80 text-ink/60">ATS Access</span>
          <h1 className="text-4xl font-display text-ink sm:text-5xl">Hiring Command Studio</h1>
          <p className="max-w-lg text-sm text-ink/60 sm:text-base">
            Select your role and sign in to access the recruitment management platform. Each role has dedicated features for hiring operations.
          </p>
          <div className="grid max-w-xl gap-3 sm:grid-cols-2">
            <div className="card">
              <p className="text-xs uppercase tracking-[0.2em] text-ink/50">Admin</p>
              <p className="mt-2 text-sm text-ink/70">Full system access. Username: test, Password: test, Key: 20.</p>
            </div>
            <div className="card">
              <p className="text-xs uppercase tracking-[0.2em] text-ink/50">Other Roles</p>
              <p className="mt-2 text-sm text-ink/70">Create an account or use default credentials with role selection.</p>
            </div>
          </div>
        </section>

        <section className="panel-strong p-5 sm:p-7">
          <div className="flex rounded-full border border-dune/50 bg-mist/70 p-1">
            {['login', 'signup'].map((item) => (
              <button
                key={item}
                className={`flex-1 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] transition ${
                  mode === item ? 'bg-ink text-white shadow-soft' : 'text-ink/60'
                }`}
                onClick={() => {
                  setMode(item)
                  setForm({ name: '', identifier: '', email: '', password: '', securityKey: '' })
                }}
                type="button"
              >
                {item === 'login' ? 'Login' : 'Sign up'}
              </button>
            ))}
          </div>

          <div className="mt-5">
            <label className="text-xs uppercase tracking-[0.2em] text-ink/60">Select Role</label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-dune/50 bg-white/75 px-4 py-3 text-sm font-semibold text-ink transition hover:border-dune focus:border-ink focus:outline-none"
            >
              {Object.entries(ROLE_LABELS).map(([role, label]) => (
                <option key={role} value={role}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {mode === 'signup' && !isAdmin && (
              <input
                className="input-field"
                placeholder="Full name"
                value={form.name}
                onChange={(event) => updateForm('name', event.target.value)}
              />
            )}
            <input
              className="input-field"
              placeholder={isAdmin ? 'Admin username' : 'Username or email'}
              value={form.identifier}
              onChange={(event) => updateForm('identifier', event.target.value)}
            />
            {mode === 'signup' && !isAdmin && (
              <input
                className="input-field"
                placeholder="Email"
                type="email"
                value={form.email}
                onChange={(event) => updateForm('email', event.target.value)}
              />
            )}
            <input
              className="input-field"
              placeholder="Password"
              type="password"
              value={form.password}
              onChange={(event) => updateForm('password', event.target.value)}
            />
            {isAdmin && (
              <input
                className="input-field"
                placeholder="Security key"
                type="password"
                value={form.securityKey}
                onChange={(event) => updateForm('securityKey', event.target.value)}
              />
            )}
            {authError && (
              <div className="rounded-2xl border border-copper/30 bg-copper/10 px-4 py-3 text-sm text-ink/80">
                {authError}
              </div>
            )}
            <button className="btn-primary w-full" type="submit">
              {mode === 'login' ? 'Enter Dashboard' : `Create ${ROLE_LABELS[selectedRole]} Account`}
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}

function App() {
  const [session, setSession] = useState(() => readJsonStorage(SESSION_STORAGE_KEY, null))
  const [activeTab, setActiveTab] = useState('overview')
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [notifications, setNotifications] = useState([])
  const [audit, setAudit] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [showJobModal, setShowJobModal] = useState(false)
  const [showInterviewModal, setShowInterviewModal] = useState(false)
  const [appStatusUpdates, setAppStatusUpdates] = useState({})
  const [jobForm, setJobForm] = useState({
    title: '',
    description: '',
    requirements: '',
    status: 'draft',
  })
  const [interviewForm, setInterviewForm] = useState({
    application_id: '',
    interviewer_id: '',
    scheduled_at: '',
    duration_minutes: 60,
  })
  const [myApplicationIds, setMyApplicationIds] = useState(() =>
    readJsonStorage(applicationStorageKey(readJsonStorage(SESSION_STORAGE_KEY, null)), []),
  )
  const [roles, setRoles] = useState([])
  const [showUserManagementModal, setShowUserManagementModal] = useState(false)
  const [selectedUserForEdit, setSelectedUserForEdit] = useState(null)

  const isAdmin = session?.role === ROLES.ADMIN
  const isRecruiter = session?.role === ROLES.RECRUITER
  const isHiringManager = session?.role === ROLES.HIRING_MANAGER
  const isCandidate = session?.role === ROLES.CANDIDATE
  
  const visibleTabs = useMemo(() => {
    if (isAdmin) return tabs
    if (isHiringManager) return tabs.filter((tab) => hiringManagerTabIds.has(tab.id))
    if (isRecruiter) return tabs.filter((tab) => recruiterTabIds.has(tab.id))
    return tabs.filter((tab) => candidateTabIds.has(tab.id))
  }, [isAdmin, isRecruiter, isHiringManager, isCandidate])

  const loadData = async (showLoader = true) => {
    if (showLoader) setLoading(true)
    setError('')
    setMessage('')

    try {
      const [jobsData, applicationsData, interviewsData, notificationsData, auditData, usersData, rolesData] =
        await Promise.all([
          apiRequest('/jobs/?page=1&page_size=8'),
          apiRequest('/applications/?page=1&page_size=100'),
          apiRequest('/interviews/?page=1&page_size=6'),
          apiRequest('/notifications/?page=1&page_size=6'),
          apiRequest('/audit/?page=1&page_size=6'),
          apiRequest('/accounts/users/?page=1&page_size=100'),
          apiRequest('/accounts/roles/'),
        ])

      setJobs(jobsData?.results || [])
      setApplications(applicationsData?.results || [])
      setInterviews(interviewsData?.results || [])
      setNotifications(notificationsData?.results || [])
      setAudit(auditData?.results || [])
      setUsers(usersData?.results || [])
      setRoles(rolesData?.results || [])
    } catch {
      setJobs(fallback.jobs)
      setApplications(fallback.applications)
      setInterviews(fallback.interviews)
      setNotifications(fallback.notifications)
      setAudit(fallback.audit)
      setUsers(fallback.users)
      setError('Live API unavailable. Showing demo data.')
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      setMyApplicationIds(readJsonStorage(applicationStorageKey(session), []))
      loadData(true)
    } else {
      setLoading(false)
    }
  }, [session])

  useEffect(() => {
    if (!visibleTabs.some((tab) => tab.id === activeTab)) {
      setActiveTab('overview')
    }
  }, [activeTab, visibleTabs])

  const visibleJobs = useMemo(
    () => (isAdmin ? jobs : jobs.filter((job) => job.status === 'open')),
    [isAdmin, jobs],
  )
  const visibleApplications = useMemo(
    () =>
      isAdmin
        ? applications
        : applications.filter((application) => myApplicationIds.includes(application.id)),
    [applications, isAdmin, myApplicationIds],
  )
  const schedulableApplications = useMemo(
    () =>
      applications.filter(
        (application) => ['submitted', 'shortlisted', 'interviewing'].includes(application.status),
      ),
    [applications],
  )
  const selectedApplication = useMemo(
    () =>
      schedulableApplications.find(
        (application) => String(application.id) === String(interviewForm.application_id),
      ),
    [interviewForm.application_id, schedulableApplications],
  )
  const availableInterviewers = useMemo(
    () =>
      users.filter((user) => {
        if (!selectedApplication) return true
        return user.id !== selectedApplication.candidate_id
      }),
    [selectedApplication, users],
  )

  useEffect(() => {
    if (
      interviewForm.interviewer_id &&
      !availableInterviewers.some((user) => String(user.id) === String(interviewForm.interviewer_id))
    ) {
      setInterviewForm((current) => ({ ...current, interviewer_id: '' }))
    }
  }, [availableInterviewers, interviewForm.interviewer_id])

  const pipeline = useMemo(() => {
    const counts = Object.fromEntries(pipelineStages.map((stage) => [stage, 0]))
    visibleApplications.forEach((app) => {
      if (counts[app.status] !== undefined) {
        counts[app.status] += 1
      }
    })
    return counts
  }, [visibleApplications])

  const upcomingInterviews = [...interviews]
    .filter((item) => item.scheduled_at)
    .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))
    .slice(0, 4)

  const openRoles = jobs.filter((job) => job.status === 'open').length
  const unreadNotifications = notifications.filter((note) => note.status === 'unread').length
  const recentAudit = audit.slice(0, 4)

  const handleRefresh = () => loadData(false)

  const handleOpenScheduleModal = () => {
    const firstApplication = schedulableApplications[0]
    const firstInterviewer = firstApplication
      ? users.find((user) => user.id !== firstApplication.candidate_id)
      : users[0]
    setInterviewForm((current) => ({
      ...current,
      application_id: firstApplication ? String(firstApplication.id) : '',
      interviewer_id: firstInterviewer ? String(firstInterviewer.id) : '',
    }))
    setShowInterviewModal(true)
  }

  const handleAuthenticated = (profile) => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(profile))
    setSession(profile)
    setActiveTab('overview')
    setMessage(`Signed in as ${profile.role === 'admin' ? 'admin' : 'employee'}.`)
  }

  const handleLogout = () => {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    setSession(null)
    setActiveTab('overview')
    setMessage('')
    setError('')
  }

  const handleCreateJob = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')

    try {
      await apiRequest('/jobs/create/', { method: 'POST', body: jobForm })
      setMessage('Job created successfully.')
      setShowJobModal(false)
      setJobForm({ title: '', description: '', requirements: '', status: 'draft' })
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to create job.')
    } finally {
      setBusy(false)
    }
  }

  const handleJobStatus = async (jobId, status) => {
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/jobs/${jobId}/update/`, { method: 'POST', body: { status } })
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update job.')
    } finally {
      setBusy(false)
    }
  }

  const handleJobDelete = async (jobId) => {
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/jobs/${jobId}/delete/`, { method: 'POST' })
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to delete job.')
    } finally {
      setBusy(false)
    }
  }

  const handleApplyToJob = async (jobId) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const application = await apiRequest('/applications/apply/', {
        method: 'POST',
        body: { job_id: jobId },
      })
      const nextIds = Array.from(new Set([...myApplicationIds, application.id]))
      setMyApplicationIds(nextIds)
      localStorage.setItem(applicationStorageKey(session), JSON.stringify(nextIds))
      setMessage('Application submitted.')
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to apply for this job.')
    } finally {
      setBusy(false)
    }
  }

  const handleScrape = async () => {
    setBusy(true)
    setError('')
    try {
      await apiRequest('/jobs/scrape/', { method: 'POST' })
      setMessage('Scrape task queued.')
    } catch (err) {
      setError(err.message || 'Unable to start scrape.')
    } finally {
      setBusy(false)
    }
  }

  const handleApplicationStatus = async (applicationId, status) => {
    setBusy(true)
    setError('')
    try {
      await apiRequest('/applications/status/', {
        method: 'POST',
        body: { application_id: applicationId, status },
      })
      setAppStatusUpdates((prev) => {
        const next = { ...prev }
        delete next[applicationId]
        return next
      })
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update application.')
    } finally {
      setBusy(false)
    }
  }

  const handleWithdraw = async (applicationId) => {
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/applications/${applicationId}/withdraw/`, { method: 'POST' })
      if (!isAdmin) {
        const nextIds = myApplicationIds.filter((id) => id !== applicationId)
        setMyApplicationIds(nextIds)
        localStorage.setItem(applicationStorageKey(session), JSON.stringify(nextIds))
      }
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to withdraw application.')
    } finally {
      setBusy(false)
    }
  }

  const handleAppStatusChange = (applicationId, value) => {
    setAppStatusUpdates((prev) => ({ ...prev, [applicationId]: value }))
  }

  const handleInterviewAction = async (interviewId, action) => {
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/interviews/${interviewId}/${action}/`, { method: 'POST' })
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update interview.')
    } finally {
      setBusy(false)
    }
  }

  const handleScheduleInterview = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      if (!interviewForm.application_id) {
        throw new Error('Select an application first.')
      }
      if (!interviewForm.interviewer_id) {
        throw new Error('Select an interviewer first.')
      }
      if (!interviewForm.scheduled_at) {
        throw new Error('Select an interview date and time.')
      }
      const scheduledAt = new Date(interviewForm.scheduled_at).toISOString()
      await apiRequest('/interviews/schedule/', {
        method: 'POST',
        body: {
          application_id: Number(interviewForm.application_id),
          interviewer_id: Number(interviewForm.interviewer_id),
          scheduled_at: scheduledAt,
          duration_minutes: Number(interviewForm.duration_minutes),
        },
      })
      setMessage('Interview scheduled.')
      setShowInterviewModal(false)
      setInterviewForm({
        application_id: '',
        interviewer_id: '',
        scheduled_at: '',
        duration_minutes: 60,
      })
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to schedule interview.')
    } finally {
      setBusy(false)
    }
  }

  const handleMarkRead = async (notificationId) => {
    setBusy(true)
    setError('')
    try {
      await apiRequest('/notifications/read/', {
        method: 'POST',
        body: { notification_id: notificationId },
      })
      await loadData(false)
    } catch (err) {
      setError(err.message || 'Unable to update notification.')
    } finally {
      setBusy(false)
    }
  }

  if (!session) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-16 h-72 w-72 rounded-full bg-copper/30 blur-[110px] animate-pulseGlow" />
        <div className="absolute right-[-140px] top-[-60px] h-80 w-80 rounded-full bg-lagoon/25 blur-[130px] animate-drift" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-sun/35 blur-[110px] animate-pulseGlow" />
        <div className="absolute inset-0 bg-grid opacity-[0.18]" />
      </div>

      <div className="gradient-bar animate-shimmer" />

      <header className="relative z-10 border-b border-dune/40 bg-mist/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.45em] text-ink/50">ATS Signal Deck</p>
            <h1 className="text-3xl font-display text-ink sm:text-4xl">
              {isAdmin ? 'Administration dashboard' : 'Employee career portal'}
            </h1>
            <p className="max-w-xl text-sm text-ink/60">
              {isAdmin
                ? 'Manage roles, candidates, interviews, notifications, and audit activity.'
                : 'Explore open roles, submit applications, and track your own hiring updates.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink/60">
            <span className="badge border-dune/50 bg-white/80 text-ink/60">
              {session.name} | {isAdmin ? 'Admin' : 'Non-admin'}
            </span>
            <span className="badge border-dune/50 bg-white/80 text-ink/60">API {API_BASE}</span>
            <span className="badge border-lagoon/30 bg-lagoon/10 text-lagoon">
              {loading ? 'Syncing' : 'Live'}
            </span>
            <span className="badge border-dune/50 bg-white/70 text-ink/60">{openRoles} open roles</span>
            <button className="btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="order-2 lg:order-1">
            <div className="space-y-4 lg:sticky lg:top-6">
              <div className="panel p-4">
                <p className="text-[11px] uppercase tracking-[0.3em] text-ink/50">Navigation</p>
                <div className="mt-3 grid gap-2">
                  {visibleTabs.map((tab) => (
                    <button
                      key={tab.id}
                      className={`flex items-center justify-between rounded-2xl border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
                        activeTab === tab.id
                          ? 'border-ink bg-ink text-mist shadow-soft'
                          : 'border-transparent bg-white/70 text-ink/70 hover:border-dune/60'
                      }`}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      <span className="flex flex-col items-start text-left">
                        <span>{tab.label}</span>
                        <span
                          className={`text-[10px] tracking-[0.15em] ${
                            activeTab === tab.id ? 'text-mist/60' : 'text-ink/50'
                          }`}
                        >
                          {tab.description}
                        </span>
                      </span>
                      <span className="text-[10px] opacity-60">+</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="panel p-4">
                <p className="text-[11px] uppercase tracking-[0.3em] text-ink/50">Quick actions</p>
                <div className="mt-3 grid gap-2">
                  {isAdmin && (
                    <>
                      <button
                        className="btn-ghost flex w-full items-center justify-between"
                        onClick={() => setShowJobModal(true)}
                      >
                        New job
                        <span className="h-2 w-2 rounded-full bg-copper" />
                      </button>
                      <button
                        className="btn-ghost flex w-full items-center justify-between"
                        onClick={handleOpenScheduleModal}
                      >
                        Schedule
                        <span className="h-2 w-2 rounded-full bg-lagoon" />
                      </button>
                      <button
                        className="btn-ghost flex w-full items-center justify-between"
                        onClick={handleScrape}
                        disabled={busy}
                      >
                        Scrape boards
                        <span className="h-2 w-2 rounded-full bg-sun" />
                      </button>
                    </>
                  )}
                  {!isAdmin && (
                    <button
                      className="btn-ghost flex w-full items-center justify-between"
                      onClick={() => setActiveTab('jobs')}
                    >
                      Browse jobs
                      <span className="h-2 w-2 rounded-full bg-sage" />
                    </button>
                  )}
                  <button
                    className="btn-ghost flex w-full items-center justify-between"
                    onClick={handleRefresh}
                    disabled={busy}
                  >
                    Refresh data
                    <span className="h-2 w-2 rounded-full bg-ink/60" />
                  </button>
                </div>
              </div>

              <div className="panel p-4">
                <p className="text-[11px] uppercase tracking-[0.3em] text-ink/50">Today</p>
                <div className="mt-4 space-y-3 text-sm text-ink/70">
                  <div className="flex items-center justify-between">
                    <span>Open roles</span>
                    <span className="font-semibold text-ink">{openRoles}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{isAdmin ? 'Active candidates' : 'My applications'}</span>
                    <span className="font-semibold text-ink">{visibleApplications.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Upcoming interviews</span>
                    <span className="font-semibold text-ink">{upcomingInterviews.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Unread signals</span>
                    <span className="font-semibold text-ink">{unreadNotifications}</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <div className="order-1 lg:order-2">
            {error && (
              <div className="mb-6 rounded-3xl border border-copper/30 bg-copper/10 px-4 py-3 text-sm text-ink/80">
                {error}
              </div>
            )}
            {message && (
              <div className="mb-6 rounded-3xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink/80">
                {message}
              </div>
            )}

            {activeTab === 'overview' && (
              <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] animate-rise">
                <div className="panel-strong p-6 sm:p-8">
                  <span className="badge border-dune/50 bg-cloud/80 text-ink/60">Signal readiness</span>
                  <h2 className="mt-4 text-3xl font-display text-ink text-glow sm:text-4xl lg:text-5xl">
                    {isAdmin
                      ? 'Recruiting clarity with live signal and faster decisions.'
                      : 'Find open roles and keep your applications moving.'}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm text-ink/60 sm:text-base">
                    {isAdmin
                      ? 'Track the hiring pipeline, coordinate interviews, and keep stakeholders aligned with one calm, structured view.'
                      : 'Review available jobs, submit applications, and watch updates from one calm workspace.'}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button className="btn-primary" onClick={() => setActiveTab('jobs')}>
                      Open roles
                    </button>
                    <button className="btn-secondary" onClick={() => setActiveTab('applications')}>
                      {isAdmin ? 'Review applications' : 'My applications'}
                    </button>
                  </div>
                  <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-dune/40 bg-mist/70 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-ink/50">Open roles</p>
                      <p className="mt-2 text-3xl font-display text-ink">{openRoles}</p>
                    </div>
                    <div className="rounded-2xl border border-dune/40 bg-mist/70 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-ink/50">
                        {isAdmin ? 'Active candidates' : 'My applications'}
                      </p>
                      <p className="mt-2 text-3xl font-display text-ink">{visibleApplications.length}</p>
                    </div>
                    <div className="rounded-2xl border border-dune/40 bg-mist/70 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-ink/50">Interviews</p>
                      <p className="mt-2 text-3xl font-display text-ink">{interviews.length}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4" style={{ animationDelay: '120ms' }}>
                  <div className="card">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Pipeline pulse</p>
                      <button
                        className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/60 hover:text-ink"
                        onClick={() => setActiveTab('applications')}
                      >
                        View
                      </button>
                    </div>
                    <div className="mt-4 space-y-3">
                      {pipelineStages.map((stage) => {
                        const value = pipeline[stage]
                        return (
                          <div key={stage} className="flex items-center gap-3">
                            <span className="w-28 text-xs uppercase tracking-[0.2em] text-ink/60">
                              {statusLabel(stage)}
                            </span>
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-mist">
                              <div
                                className="h-2 rounded-full bg-copper"
                                style={{ width: `${Math.min(value * 18, 100)}%` }}
                              />
                            </div>
                            <span className="text-sm text-ink/70">{value}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Upcoming interviews</p>
                      {isAdmin && (
                        <button
                          className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/60 hover:text-ink"
                          onClick={() => setActiveTab('interviews')}
                        >
                          Schedule
                        </button>
                      )}
                    </div>
                    <div className="mt-4 space-y-3">
                      {upcomingInterviews.length === 0 && (
                        <p className="text-sm text-ink/50">No interviews scheduled yet.</p>
                      )}
                      {upcomingInterviews.map((item) => (
                        <div key={item.id} className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-ink/70">Application #{item.application_id}</p>
                            <p className="text-xs text-ink/50">{formatDate(item.scheduled_at)}</p>
                          </div>
                          <span className={`badge ${statusTone(item.status)}`}>{statusLabel(item.status)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Recent audit</p>
                      <button
                        className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/60 hover:text-ink"
                        onClick={() => setActiveTab('audit')}
                      >
                        View
                      </button>
                    </div>
                    <div className="mt-4 space-y-3">
                      {recentAudit.length === 0 && <p className="text-sm text-ink/50">No audit entries yet.</p>}
                      {recentAudit.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm text-ink/70">{item.action}</p>
                            <p className="text-xs text-ink/50">{formatDate(item.timestamp)}</p>
                          </div>
                          <span className="text-xs uppercase tracking-[0.2em] text-ink/40">log</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'jobs' && (
              <section className="space-y-6 animate-rise">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Open roles</p>
                    <h2 className="text-2xl font-display text-ink sm:text-3xl">
                      {isAdmin ? 'Live hiring board' : 'Available jobs'}
                    </h2>
                  </div>
                  {isAdmin && (
                    <div className="flex flex-wrap gap-2">
                      <button className="btn-primary" onClick={() => setShowJobModal(true)}>
                        Create job
                      </button>
                      <button className="btn-ghost" onClick={handleScrape} disabled={busy}>
                        Scrape boards
                      </button>
                    </div>
                  )}
                </div>
                {visibleJobs.length === 0 ? (
                  <div className="panel p-6 text-sm text-ink/60">No roles available yet.</div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleJobs.map((job) => (
                      <div key={job.id} className="card min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-ink/60">
                              {job.team || 'Talent'}
                            </p>
                            <h3 className="mt-2 break-words text-lg font-display text-ink sm:text-xl">
                              {job.title}
                            </h3>
                          </div>
                          <span className={`badge ${statusTone(job.status)}`}>{statusLabel(job.status)}</span>
                        </div>
                        <p className="mt-3 text-sm text-ink/50">Req #{job.id}</p>
                        {isAdmin ? (
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button className="btn-ghost" onClick={() => handleJobStatus(job.id, 'open')} disabled={busy}>
                              Open
                            </button>
                            <button className="btn-ghost" onClick={() => handleJobStatus(job.id, 'closed')} disabled={busy}>
                              Close
                            </button>
                            <button className="btn-danger" onClick={() => handleJobDelete(job.id)} disabled={busy}>
                              Delete
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn-primary mt-4 w-full"
                            onClick={() => handleApplyToJob(job.id)}
                            disabled={busy}
                          >
                            Apply now
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'applications' && (
              <section className="space-y-6 animate-rise">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Candidate flow</p>
                  <h2 className="text-2xl font-display text-ink sm:text-3xl">
                    {isAdmin ? 'Applications pipeline' : 'My applications'}
                  </h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-dune/40 bg-white/70 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-ink/50">Submitted</p>
                    <p className="mt-2 text-2xl font-display text-ink">{pipeline.submitted}</p>
                  </div>
                  <div className="rounded-2xl border border-dune/40 bg-white/70 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-ink/50">Interviewing</p>
                    <p className="mt-2 text-2xl font-display text-ink">{pipeline.interviewing}</p>
                  </div>
                  <div className="rounded-2xl border border-dune/40 bg-white/70 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-ink/50">Hired</p>
                    <p className="mt-2 text-2xl font-display text-ink">{pipeline.hired}</p>
                  </div>
                </div>
                {visibleApplications.length === 0 ? (
                  <div className="panel p-6 text-sm text-ink/60">
                    {isAdmin ? 'No applications yet.' : 'No applications submitted from this account yet.'}
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {visibleApplications.map((app) => (
                      <div key={app.id} className="card">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-ink/60">{app.job_title || `Job #${app.job_id}`}</p>
                            <h3 className="mt-2 text-lg font-display text-ink sm:text-xl">
                              {app.candidate_name || `Candidate #${app.candidate_id}`}
                            </h3>
                            <p className="mt-2 text-xs text-ink/50">
                              Updated {formatDate(app.updated_at || app.submission_date)}
                            </p>
                          </div>
                          <span className={`badge ${statusTone(app.status)}`}>{statusLabel(app.status)}</span>
                        </div>
                        {isAdmin ? (
                          <div className="mt-4 grid gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                className="select-field flex-1 text-xs uppercase tracking-[0.2em]"
                                value={appStatusUpdates[app.id] || app.status}
                                onChange={(event) => handleAppStatusChange(app.id, event.target.value)}
                              >
                                {applicationStatusOptions.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                className="btn-ghost"
                                onClick={() => handleApplicationStatus(app.id, appStatusUpdates[app.id] || app.status)}
                                disabled={busy}
                              >
                                Apply
                              </button>
                            </div>
                            <button className="btn-secondary w-full" onClick={() => handleWithdraw(app.id)} disabled={busy}>
                              Withdraw
                            </button>
                          </div>
                        ) : (
                          <button className="btn-secondary mt-4 w-full" onClick={() => handleWithdraw(app.id)} disabled={busy}>
                            Withdraw application
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'interviews' && (
              <section className="space-y-6 animate-rise">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Schedule control</p>
                    <h2 className="text-2xl font-display text-ink sm:text-3xl">Interviews calendar</h2>
                  </div>
                  <button className="btn-primary" onClick={handleOpenScheduleModal}>
                    Schedule interview
                  </button>
                </div>
                {interviews.length === 0 ? (
                  <div className="panel p-6 text-sm text-ink/60">No interviews scheduled yet.</div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {interviews.map((interview) => (
                      <div key={interview.id} className="card">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-ink/60">
                              Application #{interview.application_id}
                            </p>
                            <h3 className="mt-2 text-lg font-display text-ink sm:text-xl">
                              {formatDate(interview.scheduled_at)}
                            </h3>
                            <p className="mt-1 text-sm text-ink/60">
                              {interview.duration_minutes} minutes | Interviewer #{interview.interviewer_id}
                            </p>
                          </div>
                          <span className={`badge ${statusTone(interview.status)}`}>{statusLabel(interview.status)}</span>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            className="btn-ghost"
                            onClick={() => handleInterviewAction(interview.id, 'complete')}
                            disabled={busy}
                          >
                            Complete
                          </button>
                          <button
                            className="btn-danger"
                            onClick={() => handleInterviewAction(interview.id, 'cancel')}
                            disabled={busy}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'notifications' && (
              <section className="space-y-6 animate-rise">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Signals</p>
                  <h2 className="text-2xl font-display text-ink sm:text-3xl">Notifications</h2>
                </div>
                {notifications.length === 0 ? (
                  <div className="panel p-6 text-sm text-ink/60">No notifications right now.</div>
                ) : (
                  <div className="grid gap-4">
                    {notifications.map((note) => (
                      <div key={note.id} className="card">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm text-ink/70">{note.message}</p>
                          <span className={`badge ${statusTone(note.status)}`}>{statusLabel(note.status)}</span>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-xs uppercase tracking-[0.2em] text-ink/50">Signal</span>
                          <button className="btn-ghost" onClick={() => handleMarkRead(note.id)} disabled={busy}>
                            Mark read
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'audit' && (
              <section className="space-y-6 animate-rise">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-ink/60">Compliance</p>
                  <h2 className="text-2xl font-display text-ink sm:text-3xl">Audit log</h2>
                </div>
                {audit.length === 0 ? (
                  <div className="panel p-6 text-sm text-ink/60">No audit entries yet.</div>
                ) : (
                  <div className="grid gap-4">
                    {audit.map((item) => (
                      <div key={item.id} className="card">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm text-ink/70">{item.action}</p>
                            <p className="text-xs uppercase tracking-[0.2em] text-ink/50">
                              {formatDate(item.timestamp)}
                            </p>
                          </div>
                          <span className="text-xs uppercase tracking-[0.2em] text-ink/40">audit</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'profile' && <ProfileScreen />}
          </div>
        </div>
      </main>

      {showJobModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 sm:p-6">
          <div className="panel-strong w-full max-w-lg p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-display text-ink">Create new job</h3>
              <button className="text-sm font-semibold text-ink/60" onClick={() => setShowJobModal(false)}>
                Close
              </button>
            </div>
            <form className="mt-5 space-y-4" onSubmit={handleCreateJob}>
              <input
                className="input-field"
                placeholder="Job title"
                value={jobForm.title}
                onChange={(event) => setJobForm({ ...jobForm, title: event.target.value })}
              />
              <textarea
                className="input-field"
                rows={3}
                placeholder="Description"
                value={jobForm.description}
                onChange={(event) => setJobForm({ ...jobForm, description: event.target.value })}
              />
              <textarea
                className="input-field"
                rows={3}
                placeholder="Requirements"
                value={jobForm.requirements}
                onChange={(event) => setJobForm({ ...jobForm, requirements: event.target.value })}
              />
              <select
                className="select-field"
                value={jobForm.status}
                onChange={(event) => setJobForm({ ...jobForm, status: event.target.value })}
              >
                <option value="draft">Draft</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
              <button className="btn-primary w-full" type="submit" disabled={busy}>
                Create job
              </button>
            </form>
          </div>
        </div>
      )}

      {showInterviewModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 sm:p-6">
          <div className="panel-strong w-full max-w-lg p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-display text-ink">Schedule interview</h3>
              <button
                className="text-sm font-semibold text-ink/60"
                onClick={() => setShowInterviewModal(false)}
              >
                Close
              </button>
            </div>
            <form className="mt-5 space-y-4" onSubmit={handleScheduleInterview}>
              <select
                className="select-field"
                value={interviewForm.application_id}
                onChange={(event) =>
                  setInterviewForm({ ...interviewForm, application_id: event.target.value, interviewer_id: '' })
                }
              >
                <option value="">Select job application</option>
                {schedulableApplications.map((application) => (
                  <option key={application.id} value={application.id}>
                    {applicationLabel(application)}
                  </option>
                ))}
              </select>
              {selectedApplication && (
                <div className="rounded-2xl border border-dune/40 bg-mist/70 px-4 py-3 text-sm text-ink/70">
                  Employee: {selectedApplication.candidate_name || `#${selectedApplication.candidate_id}`}
                </div>
              )}
              <select
                className="select-field"
                value={interviewForm.interviewer_id}
                onChange={(event) =>
                  setInterviewForm({ ...interviewForm, interviewer_id: event.target.value })
                }
              >
                <option value="">Select interviewer</option>
                {availableInterviewers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name || user.username} {user.is_staff ? '(Admin)' : ''}
                  </option>
                ))}
              </select>
              <input
                className="input-field"
                type="datetime-local"
                value={interviewForm.scheduled_at}
                onChange={(event) =>
                  setInterviewForm({ ...interviewForm, scheduled_at: event.target.value })
                }
              />
              <input
                className="input-field"
                type="number"
                placeholder="Duration (minutes)"
                value={interviewForm.duration_minutes}
                onChange={(event) =>
                  setInterviewForm({ ...interviewForm, duration_minutes: event.target.value })
                }
              />
              <button className="btn-primary w-full" type="submit" disabled={busy}>
                Schedule interview
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
