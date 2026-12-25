import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeDollarSign,
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Download,
  Ellipsis,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import AuthScreen from './AuthScreen.jsx'
import { apiRequest } from './api.js'
import RecordDialog from './RecordDialog.jsx'

const currentDate = new Date()
const avatarColors = ['lilac', 'peach', 'mint', 'blue', 'butter']

function formatTransactionDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const dateKey = (item) => `${item.getFullYear()}-${item.getMonth()}-${item.getDate()}`
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(date)
  if (dateKey(date) === dateKey(now)) return `Today, ${time}`
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (dateKey(date) === dateKey(yesterday)) return `Yesterday, ${time}`
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
}

function transactionForDashboard(transaction, index) {
  const name = transaction.customerName || 'Customer'
  return {
    id: transaction.id,
    name,
    initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join(''),
    color: avatarColors[index % avatarColors.length],
    email: transaction.customerEmail || 'No email',
    customerId: transaction.customerId,
    invoiceId: transaction.invoiceId,
    date: formatTransactionDate(transaction.createdAt),
    createdAt: transaction.createdAt,
    amount: transaction.amount,
    status: transaction.status,
    method: transaction.method,
  }
}

const statusOptions = ['Pending', 'Paid', 'Overdue', 'Void'].map((value) => ({ value, label: value }))

function editorFields(type, record) {
  if (type === 'customer') {
    return [
      { name: 'name', label: 'Customer name', autoFocus: true },
      { name: 'email', label: 'Email address', type: 'email', optional: true },
    ]
  }
  if (type === 'invoice') {
    return record
      ? [
        { name: 'amount', label: 'Amount', type: 'number', min: '0.01', step: '0.01' },
        { name: 'dueDate', label: 'Due date', type: 'date', optional: true },
        { name: 'status', label: 'Status', type: 'select', options: statusOptions },
      ]
      : [
        { name: 'customerName', label: 'Customer name', autoFocus: true },
        { name: 'email', label: 'Email address', type: 'email', optional: true },
        { name: 'amount', label: 'Amount', type: 'number', min: '0.01', step: '0.01' },
        { name: 'dueDate', label: 'Due date', type: 'date', optional: true },
      ]
  }
  if (type === 'transaction') {
    return [
      ...(!record ? [
        { name: 'customerName', label: 'Customer name', autoFocus: true },
        { name: 'email', label: 'Email address', type: 'email', optional: true },
      ] : []),
      { name: 'amount', label: 'Amount', type: 'number', min: '0.01', step: '0.01' },
      { name: 'method', label: 'Payment method' },
      { name: 'status', label: 'Status', type: 'select', options: statusOptions },
    ]
  }
  if (type === 'accountCard') {
    return [
      { name: 'name', label: 'Display name', autoFocus: true },
      { name: 'type', label: 'Type', type: 'select', options: ['Checking', 'Savings', 'Credit card', 'Debit card'].map((value) => ({ value, label: value })) },
      { name: 'institution', label: 'Institution', optional: true },
      { name: 'lastFour', label: 'Last four digits', optional: true, maxLength: 4, help: 'Never enter a full card or bank account number.' },
      { name: 'balance', label: 'Balance', type: 'number', min: '-1000000000', step: '0.01' },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused'].map((value) => ({ value, label: value })) },
    ]
  }
  if (type === 'workspace') return [{ name: 'name', label: 'Workspace name', autoFocus: true }]
  return [
    { name: 'name', label: 'Your name', autoFocus: true },
    { name: 'email', label: 'Email address', type: 'email' },
  ]
}

function editorTitle(type, record) {
  const titles = {
    customer: record ? 'Edit customer' : 'Add customer',
    invoice: record ? `Edit ${record.invoiceNumber}` : 'Create an invoice',
    transaction: record ? 'Edit transaction' : 'Add transaction',
    accountCard: record ? 'Edit account or card' : 'Add account or card',
    workspace: 'Edit workspace',
    profile: 'Edit profile',
  }
  return titles[type]
}

function buildChartData(transactions, period) {
  const today = new Date()
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const isYear = period === 'This year'
  const periodDays = period === 'Last 7 days' ? 7 : 30
  const start = isYear
    ? new Date(today.getFullYear(), 0, 1)
    : new Date(dayStart.getTime() - (periodDays - 1) * 86400000)
  const end = isYear
    ? new Date(today.getFullYear() + 1, 0, 1)
    : new Date(dayStart.getTime() + 86400000)
  const previousStart = isYear
    ? new Date(today.getFullYear() - 1, 0, 1)
    : new Date(start.getTime() - periodDays * 86400000)
  const bucketCount = isYear ? 12 : period === 'Last 7 days' ? 7 : 15
  const buckets = Array(bucketCount).fill(0)
  let total = 0
  let previousTotal = 0
  const range = end.getTime() - start.getTime()

  for (const transaction of transactions) {
    if (transaction.status === 'Void') continue
    const date = new Date(transaction.createdAt)
    if (Number.isNaN(date.getTime())) continue
    if (date >= start && date < end) {
      total += transaction.amount
      const bucket = Math.min(bucketCount - 1, Math.floor(((date.getTime() - start.getTime()) / range) * bucketCount))
      buckets[bucket] += transaction.amount
    } else if (date >= previousStart && date < start) {
      previousTotal += transaction.amount
    }
  }

  const scale = Math.max(...buckets)
  const max = Math.max(scale, 1)
  const points = buckets.map((amount, index) => {
    const x = (index / Math.max(bucketCount - 1, 1)) * 455
    const y = 124 - (amount / max) * 118
    return `${x},${y}`
  }).join(' ')
  const labels = Array.from({ length: 7 }, (_, index) => {
    const bucket = Math.round((index / 6) * (bucketCount - 1))
    const date = new Date(start.getTime() + ((bucket + 0.5) / bucketCount) * range)
    return new Intl.DateTimeFormat('en-US', { month: 'short', ...(isYear ? {} : { day: 'numeric' }) }).format(date)
  })
  const change = previousTotal > 0
    ? `${total >= previousTotal ? '+' : ''}${(((total - previousTotal) / previousTotal) * 100).toFixed(1)}%`
    : total > 0 ? 'New activity' : '—'

  return { total, change, points, labels, scale }
}

const navGroups = [
  {
    label: 'WORKSPACE',
    items: [
      { label: 'Overview', icon: LayoutDashboard },
      { label: 'Transactions', icon: ArrowDownLeft, count: '12' },
      { label: 'Invoices', icon: FileText },
      { label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'MANAGE',
    items: [
      { label: 'Cards & accounts', icon: CreditCard },
      { label: 'Reports', icon: Activity },
    ],
  },
]

const todayDate = new Intl.DateTimeFormat('en', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
}).format(currentDate)
const currentYear = currentDate.getFullYear()

const money = (amount) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount)

function App() {
  const [period, setPeriod] = useState('Last 30 days')
  const [transactions, setTransactions] = useState([])
  const [invoices, setInvoices] = useState([])
  const [customers, setCustomers] = useState([])
  const [accountsCards, setAccountsCards] = useState([])
  const [workspace, setWorkspace] = useState({ name: 'Goodwell Studio' })
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => sessionStorage.getItem('northstar-token'))
  const [authReady, setAuthReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [connectionError, setConnectionError] = useState('')
  const [authError, setAuthError] = useState('')
  const [query, setQuery] = useState('')
  const [activeNav, setActiveNav] = useState('Overview')
  const [recordEditor, setRecordEditor] = useState(null)
  const [infoPanel, setInfoPanel] = useState('')
  const [reportFilters, setReportFilters] = useState(() => {
    const today = new Date()
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29)
    const format = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    return { from: format(start), to: format(today), status: 'All' }
  })
  const [reportSummary, setReportSummary] = useState(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')

  async function loadDashboardData(accessToken) {
    const [transactionResult, invoiceResult, customerResult, accountCardResult, workspaceResult] = await Promise.all([
      apiRequest('/transactions', { token: accessToken }),
      apiRequest('/invoices', { token: accessToken }),
      apiRequest('/customers', { token: accessToken }),
      apiRequest('/accounts-cards', { token: accessToken }),
      apiRequest('/workspace', { token: accessToken }),
    ])
    setTransactions(transactionResult.transactions.map(transactionForDashboard))
    setInvoices(invoiceResult.invoices)
    setCustomers(customerResult.customers)
    setAccountsCards(accountCardResult.accountsCards)
    setWorkspace(workspaceResult.workspace)
  }

  useEffect(() => {
    let active = true
    async function restoreSession() {
      if (!token) {
        setAuthReady(true)
        setLoading(false)
        return
      }

      try {
        const result = await apiRequest('/auth/me', { token })
        if (!active) return
        setUser(result.user)
        await loadDashboardData(token)
      } catch (error) {
        if (!active) return
        if (error.status === 401) {
          sessionStorage.removeItem('northstar-token')
          setToken(null)
          setAuthError('Your session expired. Please sign in again.')
        } else {
          setConnectionError(error.message)
        }
      } finally {
        if (active) {
          setAuthReady(true)
          setLoading(false)
        }
      }
    }

    restoreSession()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (activeNav !== 'Reports' || !token) return undefined
    let active = true
    const search = new URLSearchParams(reportFilters)
    setReportLoading(true)
    apiRequest(`/reports/summary?${search.toString()}`, { token })
      .then((result) => { if (active) setReportSummary(result) })
      .catch((error) => { if (active) handleRequestError(error) })
      .finally(() => { if (active) setReportLoading(false) })
    return () => { active = false }
  }, [activeNav, reportFilters, token])

  const visibleTransactions = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) return transactions
    return transactions.filter((item) =>
      `${item.name} ${item.email} ${item.status} ${item.method}`.toLowerCase().includes(search),
    )
  }, [query, transactions])

  const currentChart = useMemo(() => buildChartData(transactions, period), [transactions, period])
  const activeTransactions = transactions.filter((item) => item.status !== 'Void')
  const totalVolume = activeTransactions.reduce((sum, item) => sum + item.amount, 0)
  const paidVolume = activeTransactions.filter((item) => item.status === 'Paid').reduce((sum, item) => sum + item.amount, 0)
  const pendingVolume = activeTransactions.filter((item) => item.status === 'Pending').reduce((sum, item) => sum + item.amount, 0)
  const outstandingInvoices = invoices.filter((invoice) => ['Pending', 'Overdue'].includes(invoice.status))
  const outstandingTotal = outstandingInvoices.reduce((sum, invoice) => sum + invoice.amount, 0)
  const showOverview = activeNav === 'Overview'
  const reportTransactions = transactions.filter((item) => {
    const date = new Date(item.createdAt).toISOString().slice(0, 10)
    return (!reportFilters.from || date >= reportFilters.from) && (!reportFilters.to || date <= reportFilters.to) &&
      (reportFilters.status === 'All' || item.status === reportFilters.status)
  })
  const reportInvoices = invoices.filter((item) => {
    const date = new Date(item.createdAt).toISOString().slice(0, 10)
    return (!reportFilters.from || date >= reportFilters.from) && (!reportFilters.to || date <= reportFilters.to) &&
      (reportFilters.status === 'All' || item.status === reportFilters.status)
  })

  function notify(message) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }

  async function authenticate(mode, credentials) {
    setAuthError('')
    setConnectionError('')
    const result = await apiRequest(`/auth/${mode === 'register' ? 'register' : 'login'}`, {
      method: 'POST',
      body: credentials,
    })
    sessionStorage.setItem('northstar-token', result.token)
    setToken(result.token)
    setUser(result.user)
    setLoading(true)
    try {
      await loadDashboardData(result.token)
    } catch (error) {
      setConnectionError(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function refreshDashboard() {
    if (!token) return
    setConnectionError('')
    setLoading(true)
    try {
      await loadDashboardData(token)
    } catch (error) {
      handleRequestError(error)
    } finally {
      setLoading(false)
    }
  }

  function signOut() {
    sessionStorage.removeItem('northstar-token')
    setToken(null)
    setUser(null)
    setTransactions([])
    setInvoices([])
    setCustomers([])
    setAccountsCards([])
    setActiveNav('Overview')
    setAuthError('')
    setConnectionError('')
  }

  function handleRequestError(error) {
    if (error.status === 401) {
      signOut()
      setAuthError('Your session expired. Please sign in again.')
      return
    }
    setConnectionError(error.message)
  }

  async function saveRecord(values) {
    const { type, record } = recordEditor
    const routes = {
      customer: '/customers',
      invoice: '/invoices',
      transaction: '/transactions',
      accountCard: '/accounts-cards',
      workspace: '/workspace',
      profile: '/auth/me',
    }
    const collection = routes[type]
    const path = type === 'workspace'
      ? collection
      : type === 'profile'
        ? collection
        : record ? `${collection}/${record.id}` : collection
    const hasCollectionRoute = ['customer', 'invoice', 'transaction', 'accountCard'].includes(type)
    const method = hasCollectionRoute && !record ? 'POST' : 'PATCH'
    const result = await apiRequest(path, { method, body: values, token })
    if (type === 'profile') setUser(result.user)
    if (type === 'workspace') setWorkspace(result.workspace)
    setRecordEditor(null)
    notify(`${type === 'accountCard' ? 'Account or card' : type[0].toUpperCase() + type.slice(1)} saved.`)
    setConnectionError('')
    try {
      await loadDashboardData(token)
    } catch (error) {
      handleRequestError(error)
    }
  }

  async function deleteRecord(type, record) {
    const labels = {
      customer: `Delete ${record.name}?`,
      transaction: `Delete this ${money(record.amount)} transaction?`,
      accountCard: `Delete ${record.name}?`,
    }
    if (!window.confirm(`${labels[type]} This cannot be undone.`)) return
    const collections = { customer: 'customers', transaction: 'transactions', accountCard: 'accounts-cards' }
    try {
      await apiRequest(`/${collections[type]}/${record.id}`, { method: 'DELETE', token })
      if (type === 'customer') setCustomers((current) => current.filter((item) => item.id !== record.id))
      if (type === 'transaction') setTransactions((current) => current.filter((item) => item.id !== record.id))
      if (type === 'accountCard') setAccountsCards((current) => current.filter((item) => item.id !== record.id))
      notify('Record deleted.')
      setConnectionError('')
      try {
        await loadDashboardData(token)
      } catch (error) {
        handleRequestError(error)
      }
    } catch (error) {
      if (error.status === 401) handleRequestError(error)
      else notify(error.message)
    }
  }

  function downloadCsv(filename, rows) {
    const csv = rows.map((row) => row.map((value) => {
      const text = String(value ?? '')
      const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text
      return `"${safeText.replaceAll('"', '""')}"`
    }).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  function openPrimaryAction() {
    if (activeNav === 'Reports') return exportReport()
    const type = {
      Overview: 'invoice',
      Transactions: 'transaction',
      Invoices: 'invoice',
      Customers: 'customer',
      'Cards & accounts': 'accountCard',
    }[activeNav]
    if (type) setRecordEditor({ type, record: null })
  }

  const primaryActionLabel = {
    Overview: 'Create invoice',
    Transactions: 'Add transaction',
    Invoices: 'Create invoice',
    Customers: 'Add customer',
    'Cards & accounts': 'Add account or card',
    Reports: 'Export report',
  }[activeNav] || 'Create invoice'

  function exportTransactions() {
    const rows = [
      ['Customer', 'Email', 'Date', 'Amount', 'Status', 'Payment method'],
      ...visibleTransactions.map((item) => [
        item.name,
        item.email,
        item.date,
        item.amount,
        item.status,
        item.method,
      ]),
    ]
    downloadCsv('northstar-transactions.csv', rows)
    notify('Your report has been downloaded.')
  }

  function exportReport() {
    const rows = [
      ['Record type', 'Reference', 'Customer', 'Date', 'Status', 'Amount'],
      ...reportTransactions.map((item) => ['Transaction', item.invoiceId || item.id, item.name, item.createdAt, item.status, item.amount]),
      ...reportInvoices.map((item) => ['Invoice', item.invoiceNumber, item.customerName, item.createdAt, item.status, item.amount]),
    ]
    downloadCsv('northstar-report.csv', rows)
    notify('Filtered report downloaded.')
  }

  async function checkBackendStatus() {
    try {
      const result = await apiRequest('/health')
      setInfoPanel(result.status === 'ok' ? 'statusOnline' : 'statusOffline')
    } catch {
      setInfoPanel('statusOffline')
    }
  }

  if (!authReady) {
    return <main className="auth-page"><p className="auth-loading">Connecting to your business account…</p></main>
  }

  if (!user) {
    return <AuthScreen onAuthenticate={authenticate} initialError={authError || connectionError} />
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <button className="brand" onClick={() => setActiveNav('Overview')} aria-label="Go to overview">
          <span className="brand-mark"><span /><span /><span /><span /></span>
          <span className="brand-name">northstar<span>.</span></span>
        </button>

        <button className="workspace-switcher" onClick={() => setRecordEditor({ type: 'workspace', record: workspace })}>
          <span className="workspace-icon"><Building2 size={17} /></span>
          <span className="workspace-copy"><strong>{workspace.name}</strong><small>Business account · Edit</small></span>
          <ChevronDown size={15} className="workspace-chevron" />
        </button>

        <nav className="side-nav" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p className="nav-label">{group.label}</p>
              {group.items.map(({ label, icon: Icon, count }) => (
                <button
                  key={label}
                  className={`nav-item ${activeNav === label ? 'nav-item-active' : ''}`}
                  onClick={() => { setActiveNav(label); setMenuOpen(false) }}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                  {count && <span className="nav-count">{label === 'Transactions' ? transactions.length : count}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-card-icon"><Sparkles size={16} /></div>
            <p className="plan-title">Business insights</p>
            <p className="plan-description">Review your saved business activity in reports.</p>
            <button className="plan-button" onClick={() => { setActiveNav('Reports'); setMenuOpen(false) }}>
              View reports <ArrowRight size={14} />
            </button>
          </div>
          <button className="nav-item" onClick={() => setInfoPanel('help')}>
            <CircleHelp size={18} strokeWidth={1.8} /><span>Help & support</span>
          </button>
          <button className="profile-button" onClick={() => setRecordEditor({ type: 'profile', record: user })} title="Edit profile">
            <span className="avatar profile-avatar">{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')}</span>
            <span className="profile-copy"><strong>{user.name}</strong><small>Edit profile</small></span>
            <Pencil size={15} />
          </button>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu-button icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
            <Menu size={19} />
          </button>
          <div className="breadcrumbs"><span>{workspace.name}</span><span className="breadcrumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <span className="topbar-date"><CalendarDays size={15} /> {todayDate}</span>
            <button className="icon-button notification-button" onClick={() => setInfoPanel('notifications')} aria-label="Notifications">
              <Bell size={18} /><span className="notification-dot" />
            </button>
            <button className="topbar-logout" onClick={signOut}>
              <LogOut size={15} />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="status-pulse" /> YOUR BUSINESS AT A GLANCE</div>
              <h1>{activeNav === 'Overview' ? `Good morning, ${user.name.split(/\s+/)[0]}` : activeNav}</h1>
              <p>Here’s what’s happening with your business today.</p>
            </div>
            <button className="button button-primary" onClick={openPrimaryAction}>
              {activeNav === 'Reports' ? <Download size={16} /> : <Plus size={17} strokeWidth={2.2} />} {primaryActionLabel}
            </button>
          </section>

          {connectionError && (
            <div className="connection-banner" role="alert">
              <span>{connectionError}</span>
              <button onClick={refreshDashboard} disabled={loading}>{loading ? 'Retrying…' : 'Retry'}</button>
            </div>
          )}

          {showOverview && <section className="metric-grid" aria-label="Business performance">
            <article className="metric-card metric-card-featured">
              <div className="metric-topline"><span>Transaction volume</span><span className="metric-icon metric-icon-dark"><Wallet size={17} /></span></div>
              <div className="metric-value">{money(totalVolume)}</div>
              <div className="metric-bottom"><span>{transactions.length} transactions</span><span>all time</span></div>
              <div className="balance-decoration balance-decoration-one" />
              <div className="balance-decoration balance-decoration-two" />
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span>Paid transactions</span><span className="metric-icon"><ArrowDownLeft size={17} /></span></div>
              <div className="metric-value">{money(paidVolume)}</div>
              <div className="metric-bottom"><span>{transactions.filter((item) => item.status === 'Paid').length} paid</span><span>all time</span></div>
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span>Pending transactions</span><span className="metric-icon metric-icon-soft"><ArrowDownRight size={17} /></span></div>
              <div className="metric-value">{money(pendingVolume)}</div>
              <div className="metric-bottom"><span>{transactions.filter((item) => item.status === 'Pending').length} pending</span><span>awaiting payment</span></div>
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span>Invoices due</span><span className="metric-icon metric-icon-warm"><FileText size={16} /></span></div>
              <div className="metric-value">{money(outstandingTotal)}</div>
              <div className="metric-bottom"><span className="due-label"><span /> {outstandingInvoices.length} invoices</span><span>need your attention</span></div>
              <button className="metric-link" onClick={() => setActiveNav('Invoices')}>
                View invoices <ArrowRight size={14} />
              </button>
            </article>
          </section>}

          {showOverview && <section className="insights-grid">
            <article className="panel revenue-panel">
              <div className="panel-heading">
                <div><h2>Transaction volume</h2><p>Recorded transactions over time</p></div>
                <label className="select-wrap">
                  <span className="sr-only">Chart time period</span>
                  <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                    {['Last 7 days', 'Last 30 days', 'This year'].map((key) => <option key={key}>{key}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </div>
              <div className="chart-summary"><strong>{money(currentChart.total)}</strong>{currentChart.change !== '—' && <span className="trend">{currentChart.change}</span>}<small>compared to previous period</small></div>
              <div className="chart" role="img" aria-label={`Transaction volume for ${period.toLowerCase()}`}>
                <div className="chart-y-labels"><span>{money(currentChart.scale)}</span><span>{money(currentChart.scale * .75)}</span><span>{money(currentChart.scale * .5)}</span><span>{money(currentChart.scale * .25)}</span><span>$0</span></div>
                <svg className="chart-svg" viewBox="0 0 455 145" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#438a70" stopOpacity=".18" />
                      <stop offset="100%" stopColor="#438a70" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="10" x2="455" y2="10" className="chart-gridline" />
                  <line x1="0" y1="42" x2="455" y2="42" className="chart-gridline" />
                  <line x1="0" y1="75" x2="455" y2="75" className="chart-gridline" />
                  <line x1="0" y1="108" x2="455" y2="108" className="chart-gridline" />
                  <polygon points={`0,145 ${currentChart.points} 455,145`} fill="url(#chartFill)" />
                  <polyline points={currentChart.points} className="chart-line" vectorEffect="non-scaling-stroke" />
                  <circle cx="455" cy={currentChart.points.split(' ').at(-1).split(',')[1]} r="4" className="chart-last-dot" vectorEffect="non-scaling-stroke" />
                </svg>
                <div className="chart-x-labels">{currentChart.labels.map((label) => <span key={label}>{label}</span>)}</div>
              </div>
            </article>

            <article className="panel activity-panel">
              <div className="panel-heading">
                <div><h2>Recent activity</h2><p>Your latest recorded transactions</p></div>
                <button className="subtle-icon-button" onClick={() => setActiveNav('Transactions')} aria-label="View all activity"><Ellipsis size={19} /></button>
              </div>
              <div className="activity-list">
                {transactions.slice(0, 4).map((item) => {
                  const Icon = item.status === 'Paid' ? ArrowDownLeft : item.status === 'Overdue' ? BadgeDollarSign : CreditCard
                  const label = item.status === 'Paid' ? 'Payment received' : item.status === 'Overdue' ? 'Payment overdue' : item.status === 'Void' ? 'Invoice voided' : 'Payment pending'
                  return (
                    <div className="activity-item" key={item.id}>
                      <span className={`activity-icon activity-icon-${item.status === 'Paid' ? 'green' : item.status === 'Overdue' ? 'amber' : 'blue'}`}><Icon size={16} /></span>
                      <div className="activity-copy"><strong>{label}</strong><span>{item.name} · {item.method}</span></div>
                      <div className="activity-amount"><strong>{money(item.amount)}</strong><span>{item.date}</span></div>
                    </div>
                  )
                })}
                {transactions.length === 0 && <p className="activity-empty">No transactions yet. Create an invoice to get started.</p>}
              </div>
              <button className="panel-footer-link" onClick={() => setActiveNav('Transactions')}>See all activity <ArrowRight size={14} /></button>
            </article>
          </section>}

          {(showOverview || activeNav === 'Transactions') && <section className="panel transactions-panel">
            <div className="table-heading">
              <div><h2>{activeNav === 'Transactions' ? 'Transactions' : 'Recent transactions'}</h2><p>Your latest payments and invoices</p></div>
              <div className="table-actions">
                <label className="search-box">
                  <Search size={16} />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions" aria-label="Search transactions" />
                  {query && <button onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>}
                </label>
                <button className="button button-secondary export-button" onClick={exportTransactions}><Download size={15} /> <span>Export</span></button>
                <button className="button button-secondary all-button" onClick={() => setActiveNav('Transactions')}>See all <ArrowRight size={15} /></button>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Customer</th><th>Date</th><th>Payment method</th><th>Status</th><th className="amount-header">Amount</th><th>Actions</th></tr></thead>
                <tbody>
                  {visibleTransactions.map((item) => (
                    <tr key={item.id}>
                      <td><div className="customer-cell"><span className={`customer-avatar avatar-${item.color}`}>{item.initials}</span><span><strong>{item.name}</strong><small>{item.email}</small></span></div></td>
                      <td className="date-cell">{item.date}</td>
                      <td className="method-cell"><span className="payment-icon"><CreditCard size={15} /></span>{item.method}</td>
                      <td><span className={`status-badge status-${item.status.toLowerCase()}`}><i />{item.status}</span></td>
                      <td className="amount-cell">{money(item.amount)}</td>
                      <td><div className="row-actions">
                        <button className="table-action-button" onClick={() => setRecordEditor({ type: 'transaction', record: item })} aria-label={`Edit transaction for ${item.name}`} title="Edit transaction"><Pencil size={14} /></button>
                        {!item.invoiceId && <button className="table-action-button table-action-danger" onClick={() => deleteRecord('transaction', item)} aria-label={`Delete transaction for ${item.name}`} title="Delete transaction"><Trash2 size={14} /></button>}
                      </div></td>
                    </tr>
                  ))}
                  {visibleTransactions.length === 0 && <tr><td className="empty-state" colSpan="6">{query ? `No transactions match “${query}”. Try another search.` : 'No transactions yet. Create an invoice or add a transaction to get started.'}</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="table-pagination"><span>Showing <strong>{visibleTransactions.length}</strong> of <strong>{transactions.length}</strong> transactions</span></div>
          </section>}

          {activeNav === 'Invoices' && <section className="panel transactions-panel">
            <div className="table-heading"><div><h2>Invoices</h2><p>Invoices created for your customers</p></div></div>
            <div className="table-scroll"><table>
              <thead><tr><th>Invoice</th><th>Customer</th><th>Due date</th><th>Status</th><th className="amount-header">Amount</th><th>Actions</th></tr></thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>{invoice.invoiceNumber}</td><td>{invoice.customerName}</td>
                    <td className="date-cell">{invoice.dueDate || '—'}</td>
                    <td><span className={`status-badge status-${invoice.status.toLowerCase()}`}><i />{invoice.status}</span></td>
                    <td className="amount-cell">{money(invoice.amount)}</td>
                    <td><button className="table-action-button" onClick={() => setRecordEditor({ type: 'invoice', record: invoice })} aria-label={`Edit invoice ${invoice.invoiceNumber}`} title="Edit invoice"><Pencil size={14} /></button></td>
                  </tr>
                ))}
                {invoices.length === 0 && <tr><td className="empty-state" colSpan="6">No invoices yet. Create your first invoice.</td></tr>}
              </tbody>
            </table></div>
          </section>}

          {activeNav === 'Customers' && <section className="panel transactions-panel">
            <div className="table-heading"><div><h2>Customers</h2><p>Customers linked to your invoices and transactions</p></div></div>
            <div className="table-scroll"><table>
              <thead><tr><th>Customer</th><th>Email</th><th>Added</th><th>Actions</th></tr></thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.name}</td><td>{customer.email || '—'}</td>
                    <td className="date-cell">{formatTransactionDate(customer.createdAt)}</td>
                    <td><div className="row-actions">
                      <button className="table-action-button" onClick={() => setRecordEditor({ type: 'customer', record: customer })} aria-label={`Edit ${customer.name}`} title="Edit customer"><Pencil size={14} /></button>
                      <button className="table-action-button table-action-danger" onClick={() => deleteRecord('customer', customer)} aria-label={`Delete ${customer.name}`} title="Delete customer"><Trash2 size={14} /></button>
                    </div></td>
                  </tr>
                ))}
                {customers.length === 0 && <tr><td className="empty-state" colSpan="4">No customers yet. Add one or create an invoice.</td></tr>}
              </tbody>
            </table></div>
          </section>}

          {activeNav === 'Cards & accounts' && <section className="panel transactions-panel">
            <div className="table-heading">
              <div><h2>Cards & accounts</h2><p>Manual display records only. No bank or payment connection.</p></div>
            </div>
            <div className="table-scroll"><table>
              <thead><tr><th>Display name</th><th>Type</th><th>Institution</th><th>Last four</th><th className="amount-header">Balance</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {accountsCards.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td><td>{item.type}</td><td>{item.institution || '—'}</td>
                    <td>{item.lastFour ? `•••• ${item.lastFour}` : '—'}</td><td className="amount-cell">{money(item.balance)}</td>
                    <td><span className={`status-badge status-${item.status.toLowerCase()}`}><i />{item.status}</span></td>
                    <td><div className="row-actions">
                      <button className="table-action-button" onClick={() => setRecordEditor({ type: 'accountCard', record: item })} aria-label={`Edit ${item.name}`} title="Edit record"><Pencil size={14} /></button>
                      <button className="table-action-button table-action-danger" onClick={() => deleteRecord('accountCard', item)} aria-label={`Delete ${item.name}`} title="Delete record"><Trash2 size={14} /></button>
                    </div></td>
                  </tr>
                ))}
                {accountsCards.length === 0 && <tr><td className="empty-state" colSpan="7">No account/card records yet. Add a manual display record to begin.</td></tr>}
              </tbody>
            </table></div>
          </section>}

          {activeNav === 'Reports' && <section className="panel report-panel">
            <div className="table-heading">
              <div><h2>Business report</h2><p>Totals are calculated from your saved records.</p></div>
            </div>
            <div className="report-filters">
              <label>From<input type="date" value={reportFilters.from} onChange={(event) => setReportFilters((current) => ({ ...current, from: event.target.value }))} /></label>
              <label>To<input type="date" value={reportFilters.to} onChange={(event) => setReportFilters((current) => ({ ...current, to: event.target.value }))} /></label>
              <label>Status<select value={reportFilters.status} onChange={(event) => setReportFilters((current) => ({ ...current, status: event.target.value }))}>
                <option>All</option>{statusOptions.map((option) => <option key={option.value}>{option.value}</option>)}
              </select></label>
              <span className="report-load-state">{reportLoading ? 'Updating report…' : ''}</span>
            </div>
            <div className="report-metrics">
              <article><span>Transaction volume</span><strong>{money(reportSummary?.transactionVolume ?? 0)}</strong><small>{reportSummary?.transactionCount ?? 0} records</small></article>
              <article><span>Paid</span><strong>{money(reportSummary?.paidAmount ?? 0)}</strong><small>transactions</small></article>
              <article><span>Outstanding invoices</span><strong>{money(reportSummary?.outstandingAmount ?? 0)}</strong><small>{reportSummary?.invoiceCount ?? 0} invoices in range</small></article>
            </div>
            <div className="report-tables">
              <div className="table-scroll"><table>
                <thead><tr><th>Transaction</th><th>Customer</th><th>Date</th><th>Status</th><th className="amount-header">Amount</th></tr></thead>
                <tbody>
                  {reportTransactions.map((item) => <tr key={item.id}><td>{item.method}</td><td>{item.name}</td><td>{item.date}</td><td>{item.status}</td><td className="amount-cell">{money(item.amount)}</td></tr>)}
                  {reportTransactions.length === 0 && <tr><td className="empty-state" colSpan="5">No transactions match these filters.</td></tr>}
                </tbody>
              </table></div>
              <div className="table-scroll"><table>
                <thead><tr><th>Invoice</th><th>Customer</th><th>Status</th><th className="amount-header">Amount</th></tr></thead>
                <tbody>
                  {reportInvoices.map((item) => <tr key={item.id}><td>{item.invoiceNumber}</td><td>{item.customerName}</td><td>{item.status}</td><td className="amount-cell">{money(item.amount)}</td></tr>)}
                  {reportInvoices.length === 0 && <tr><td className="empty-state" colSpan="4">No invoices match these filters.</td></tr>}
                </tbody>
              </table></div>
            </div>
          </section>}

          <footer className="page-footer"><span>© {currentYear} Northstar Financial, Inc.</span><span><button onClick={() => setInfoPanel('privacy')}>Privacy</button><button onClick={() => setInfoPanel('terms')}>Terms</button><button onClick={checkBackendStatus}>Status <i className="footer-status-dot" /></button></span></footer>
        </div>
      </main>

      {recordEditor && <RecordDialog
        key={`${recordEditor.type}-${recordEditor.record?.id || 'new'}`}
        title={editorTitle(recordEditor.type, recordEditor.record)}
        description={recordEditor.type === 'accountCard'
          ? 'This is a manual display record only. Do not enter full card or bank details.'
          : `Update ${recordEditor.type === 'workspace' ? 'your workspace' : recordEditor.type === 'profile' ? 'your account profile' : 'the saved record'}.`}
        fields={editorFields(recordEditor.type, recordEditor.record)}
        initialRecord={recordEditor.record || {}}
        onSave={saveRecord}
        onClose={() => setRecordEditor(null)}
      />}

      {infoPanel && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setInfoPanel('') }}>
        <section className="invoice-modal info-dialog" role="dialog" aria-modal="true" aria-labelledby="info-title">
          <div className="modal-heading">
            <div><span className="modal-icon"><CircleHelp size={18} /></span>
              <h2 id="info-title">{infoPanel === 'help' ? 'Help & support'
                : infoPanel === 'notifications' ? 'Notifications'
                  : infoPanel === 'privacy' ? 'Privacy'
                    : infoPanel === 'terms' ? 'Terms'
                      : 'System status'}</h2>
            </div>
            <button className="subtle-icon-button" onClick={() => setInfoPanel('')} aria-label="Close dialog"><X size={18} /></button>
          </div>
          {infoPanel === 'help' && <div className="info-copy">
            <p>Create customers, invoices, and transactions from their sections. Use the pencil buttons to edit saved records; changes update the dashboard totals.</p>
            <p>Cards & accounts are manually entered display records only. Never enter full card numbers, bank account numbers, or credentials.</p>
            <p>Reports can be filtered by date and transaction status, then downloaded as CSV.</p>
          </div>}
          {infoPanel === 'notifications' && <div className="info-copy">
            {outstandingInvoices.length
              ? <><p>You have {outstandingInvoices.length} invoice{outstandingInvoices.length === 1 ? '' : 's'} awaiting attention.</p>
                {outstandingInvoices.slice(0, 5).map((invoice) => <p className="notice-row" key={invoice.id}><strong>{invoice.invoiceNumber}</strong> · {invoice.customerName} · {invoice.status} · {money(invoice.amount)}</p>)}
                <button className="button button-secondary" onClick={() => { setActiveNav('Invoices'); setInfoPanel('') }}>View invoices</button>
              </>
              : <p>You’re all caught up. No pending or overdue invoices.</p>}
          </div>}
          {infoPanel === 'privacy' && <div className="info-copy"><p>This local dashboard stores business records in the backend’s SQLite database. Passwords are hashed; account/card entries store only an optional last-four display value. No bank connection is made.</p></div>}
          {infoPanel === 'terms' && <div className="info-copy"><p>This application is a local business-records dashboard. It does not issue cards, move money, connect to banks, or provide financial services.</p></div>}
          {infoPanel === 'statusOnline' && <div className="info-copy"><p>The backend is reachable and reporting healthy.</p></div>}
          {infoPanel === 'statusOffline' && <div className="info-copy"><p>The backend could not be reached. Check that the backend server is running, then retry.</p><button className="button button-secondary" onClick={checkBackendStatus}>Retry status check</button></div>}
        </section>
      </div>}

      {toast && <div className="toast"><span><Check size={15} /></span>{toast}</div>}
    </div>
  )
}

export default App
