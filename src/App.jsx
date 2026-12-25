import React, { useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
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
  Menu,
  Plus,
  Search,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react'

const startingTransactions = [
  { name: 'Atelier House', initials: 'AH', color: 'lilac', email: 'hello@atelierhouse.co', date: 'Today, 10:42 AM', amount: 2840, status: 'Paid', method: 'Bank transfer' },
  { name: 'Bloom & Wild', initials: 'BW', color: 'peach', email: 'accounts@bloomandwild.com', date: 'Today, 9:18 AM', amount: 1250, status: 'Pending', method: 'Visa ···· 4821' },
  { name: 'Fieldwork Studio', initials: 'FS', color: 'mint', email: 'finance@fieldwork.studio', date: 'Yesterday', amount: 3680, status: 'Paid', method: 'Bank transfer' },
  { name: 'Little Paper Co.', initials: 'LP', color: 'blue', email: 'team@littlepaper.co', date: 'Yesterday', amount: 860, status: 'Paid', method: 'Mastercard ···· 6014' },
  { name: 'Sunday Supply', initials: 'SS', color: 'butter', email: 'hello@sundaysupply.com', date: '2 days ago', amount: 1940, status: 'Overdue', method: 'Invoice #INV-021' },
]

const currentDate = new Date()
const dateAtOffset = (days) => new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
}).format(new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate() + days))

const chartSets = {
  'Last 7 days': {
    total: '$8,420',
    change: '+8.4%',
    points: '0,119 35,104 70,112 105,75 140,87 175,59 210,67 245,38 280,48 315,27 350,43 385,16 420,31 455,4',
    labels: [-6, -5, -4, -3, -2, -1, 0].map(dateAtOffset),
  },
  'Last 30 days': {
    total: '$24,580',
    change: '+12.8%',
    points: '0,116 35,91 70,103 105,65 140,79 175,47 210,64 245,29 280,47 315,19 350,38 385,7 420,24 455,1',
    labels: [-29, -24, -19, -14, -9, -4, 0].map(dateAtOffset),
  },
  'This year': {
    total: '$186,340',
    change: '+18.2%',
    points: '0,120 35,110 70,92 105,102 140,71 175,85 210,58 245,61 280,40 315,50 350,23 385,34 420,11 455,3',
    labels: [0, 2, 4, 6, 8, 10, 11].map((month) =>
      new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(currentDate.getFullYear(), month, 1)),
    ),
  },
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
  const [transactions, setTransactions] = useState(startingTransactions)
  const [query, setQuery] = useState('')
  const [activeNav, setActiveNav] = useState('Overview')
  const [invoiceOpen, setInvoiceOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')

  const visibleTransactions = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) return transactions
    return transactions.filter((item) =>
      `${item.name} ${item.email} ${item.status} ${item.method}`.toLowerCase().includes(search),
    )
  }, [query, transactions])

  const currentChart = chartSets[period]

  function notify(message) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }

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
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'northstar-transactions.csv'
    link.click()
    URL.revokeObjectURL(url)
    notify('Your report has been downloaded.')
  }

  function createInvoice(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('customer')).trim()
    const amount = Number(form.get('amount'))
    if (!name || !Number.isFinite(amount) || amount <= 0) return
    setTransactions((current) => [{
      name,
      initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join(''),
      color: 'lilac',
      email: String(form.get('email') || 'New customer'),
      date: 'Just now',
      amount,
      status: 'Pending',
      method: 'Invoice',
    }, ...current])
    setInvoiceOpen(false)
    notify(`Invoice for ${name} is ready.`)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <button className="brand" onClick={() => setActiveNav('Overview')} aria-label="Go to overview">
          <span className="brand-mark"><span /><span /><span /><span /></span>
          <span className="brand-name">northstar<span>.</span></span>
        </button>

        <button className="workspace-switcher">
          <span className="workspace-icon"><Building2 size={17} /></span>
          <span className="workspace-copy"><strong>Goodwell Studio</strong><small>Business account</small></span>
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
                  {count && <span className="nav-count">{count}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-card-icon"><Sparkles size={16} /></div>
            <p className="plan-title">Make room to grow</p>
            <p className="plan-description">Unlock smarter insights with Northstar Plus.</p>
            <button className="plan-button" onClick={() => notify('You’re on the list for Northstar Plus.')}>
              Explore plans <ArrowRight size={14} />
            </button>
          </div>
          <button className="nav-item" onClick={() => notify('Help center is coming soon.')}>
            <CircleHelp size={18} strokeWidth={1.8} /><span>Help & support</span>
          </button>
          <button className="profile-button">
            <span className="avatar profile-avatar">JM</span>
            <span className="profile-copy"><strong>Jamie Morgan</strong><small>Owner</small></span>
            <Ellipsis size={18} />
          </button>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu-button icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
            <Menu size={19} />
          </button>
          <div className="breadcrumbs"><span>Goodwell Studio</span><span className="breadcrumb-slash">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <span className="topbar-date"><CalendarDays size={15} /> {todayDate}</span>
            <button className="icon-button notification-button" onClick={() => notify('You’re all caught up!')} aria-label="Notifications">
              <Bell size={18} /><span className="notification-dot" />
            </button>
            <span className="avatar topbar-avatar">JM</span>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="status-pulse" /> YOUR BUSINESS AT A GLANCE</div>
              <h1>{activeNav === 'Overview' ? 'Good morning, Jamie' : activeNav}</h1>
              <p>Here’s what’s happening with your business today.</p>
            </div>
            <button className="button button-primary" onClick={() => setInvoiceOpen(true)}>
              <Plus size={17} strokeWidth={2.2} /> Create invoice
            </button>
          </section>

          <section className="metric-grid" aria-label="Business performance">
            <article className="metric-card metric-card-featured">
              <div className="metric-topline"><span>Total balance</span><span className="metric-icon metric-icon-dark"><Wallet size={17} /></span></div>
              <div className="metric-value">$42,890<span>.50</span></div>
              <div className="metric-bottom"><span className="trend trend-light"><ArrowUpRight size={14} /> 12.8%</span><span>vs. last month</span></div>
              <div className="balance-decoration balance-decoration-one" />
              <div className="balance-decoration balance-decoration-two" />
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span>Money in</span><span className="metric-icon"><ArrowDownLeft size={17} /></span></div>
              <div className="metric-value">$24,580<span>.00</span></div>
              <div className="metric-bottom"><span className="trend"><ArrowUpRight size={14} /> 8.2%</span><span>vs. last month</span></div>
              <div className="mini-bars" aria-hidden="true">
                {[34, 48, 40, 64, 52, 76, 58, 88, 68, 100, 72, 91].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span>Money out</span><span className="metric-icon metric-icon-soft"><ArrowUpRight size={17} /></span></div>
              <div className="metric-value">$8,245<span>.35</span></div>
              <div className="metric-bottom"><span className="trend trend-neutral"><ArrowDownRight size={14} /> 2.4%</span><span>vs. last month</span></div>
              <div className="mini-bars mini-bars-soft" aria-hidden="true">
                {[70, 52, 82, 56, 72, 42, 64, 38, 62, 46, 54, 34].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span>Invoices due</span><span className="metric-icon metric-icon-warm"><FileText size={16} /></span></div>
              <div className="metric-value">$3,450<span>.00</span></div>
              <div className="metric-bottom"><span className="due-label"><span /> 3 invoices</span><span>need your attention</span></div>
              <button className="metric-link" onClick={() => { setActiveNav('Invoices'); notify('Showing invoices that need your attention.') }}>
                View invoices <ArrowRight size={14} />
              </button>
            </article>
          </section>

          <section className="insights-grid">
            <article className="panel revenue-panel">
              <div className="panel-heading">
                <div><h2>Cash flow</h2><p>Money in over time</p></div>
                <label className="select-wrap">
                  <span className="sr-only">Chart time period</span>
                  <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                    {Object.keys(chartSets).map((key) => <option key={key}>{key}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </div>
              <div className="chart-summary"><strong>{currentChart.total}</strong><span className="trend"><ArrowUpRight size={14} /> {currentChart.change}</span><small>compared to previous period</small></div>
              <div className="chart" role="img" aria-label={`Cash flow trend for ${period.toLowerCase()}`}>
                <div className="chart-y-labels"><span>$8k</span><span>$6k</span><span>$4k</span><span>$2k</span><span>$0</span></div>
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
                <div><h2>Recent activity</h2><p>A little update on your money</p></div>
                <button className="subtle-icon-button" onClick={() => notify('You’re viewing your latest activity.')} aria-label="More activity options"><Ellipsis size={19} /></button>
              </div>
              <div className="activity-list">
                <div className="activity-item"><span className="activity-icon activity-icon-green"><ArrowDownLeft size={16} /></span><div className="activity-copy"><strong>Payment received</strong><span>Atelier House · INV-024</span></div><div className="activity-amount"><strong>+$2,840.00</strong><span>10:42 AM</span></div></div>
                <div className="activity-item"><span className="activity-icon activity-icon-blue"><CreditCard size={16} /></span><div className="activity-copy"><strong>Card payment</strong><span>Figma · Subscription</span></div><div className="activity-amount"><strong className="negative">−$24.00</strong><span>9:35 AM</span></div></div>
                <div className="activity-item"><span className="activity-icon activity-icon-amber"><ArrowDownLeft size={16} /></span><div className="activity-copy"><strong>Invoice sent</strong><span>Bloom & Wild · INV-025</span></div><div className="activity-amount"><strong>+$1,250.00</strong><span>9:18 AM</span></div></div>
                <div className="activity-item"><span className="activity-icon activity-icon-purple"><BadgeDollarSign size={16} /></span><div className="activity-copy"><strong>Monthly interest</strong><span>Business savings</span></div><div className="activity-amount"><strong>+$18.42</strong><span>8:02 AM</span></div></div>
              </div>
              <button className="panel-footer-link" onClick={() => setActiveNav('Transactions')}>See all activity <ArrowRight size={14} /></button>
            </article>
          </section>

          <section className="panel transactions-panel">
            <div className="table-heading">
              <div><h2>Recent transactions</h2><p>Your latest payments and invoices</p></div>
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
                <thead><tr><th>Customer</th><th>Date</th><th>Payment method</th><th>Status</th><th className="amount-header">Amount</th></tr></thead>
                <tbody>
                  {visibleTransactions.map((item) => (
                    <tr key={`${item.name}-${item.date}`}>
                      <td><div className="customer-cell"><span className={`customer-avatar avatar-${item.color}`}>{item.initials}</span><span><strong>{item.name}</strong><small>{item.email}</small></span></div></td>
                      <td className="date-cell">{item.date}</td>
                      <td className="method-cell"><span className="payment-icon"><CreditCard size={15} /></span>{item.method}</td>
                      <td><span className={`status-badge status-${item.status.toLowerCase()}`}><i />{item.status}</span></td>
                      <td className="amount-cell">{money(item.amount)}</td>
                    </tr>
                  ))}
                  {visibleTransactions.length === 0 && <tr><td className="empty-state" colSpan="5">No transactions match “{query}”. Try another search.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="table-pagination"><span>Showing <strong>{visibleTransactions.length}</strong> of <strong>{transactions.length}</strong> transactions</span><div><button disabled aria-label="Previous page"><ArrowLeft size={15} /></button><span>1</span><button onClick={() => setActiveNav('Transactions')} aria-label="Next page"><ArrowRight size={15} /></button></div></div>
          </section>

          <footer className="page-footer"><span>© {currentYear} Northstar Financial, Inc.</span><span><button onClick={() => notify('Privacy information is coming soon.')}>Privacy</button><button onClick={() => notify('Terms are coming soon.')}>Terms</button><button onClick={() => notify('System status: All systems operational.')}>Status <i className="footer-status-dot" /></button></span></footer>
        </div>
      </main>

      {invoiceOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setInvoiceOpen(false) }}>
          <section className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-title">
            <div className="modal-heading"><div><span className="modal-icon"><FileText size={18} /></span><h2 id="invoice-title">Create an invoice</h2><p>Add a customer and amount to get started.</p></div><button className="subtle-icon-button" onClick={() => setInvoiceOpen(false)} aria-label="Close dialog"><X size={18} /></button></div>
            <form onSubmit={createInvoice}>
              <label>Customer name<input name="customer" placeholder="e.g. Atelier House" autoFocus required /></label>
              <label>Email address <span className="optional-label">Optional</span><input name="email" type="email" placeholder="hello@example.com" /></label>
              <label>Amount <div className="amount-input"><span>$</span><input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required /></div></label>
              <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setInvoiceOpen(false)}>Cancel</button><button type="submit" className="button button-primary"><Plus size={16} /> Create invoice</button></div>
            </form>
          </section>
        </div>
      )}

      {toast && <div className="toast"><span><Check size={15} /></span>{toast}</div>}
    </div>
  )
}

export default App
