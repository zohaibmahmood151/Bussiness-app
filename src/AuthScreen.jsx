import React, { useState } from 'react'
import { ArrowRight, Building2 } from 'lucide-react'

export default function AuthScreen({ onAuthenticate, initialError = '' }) {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState(initialError)
  const [busy, setBusy] = useState(false)
  const isRegister = mode === 'register'

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const payload = {
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    }
    if (isRegister) payload.name = String(form.get('name')).trim()

    try {
      await onAuthenticate(mode, payload)
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark"><span /><span /><span /><span /></span>
          <span className="brand-name">northstar<span>.</span></span>
        </div>
        <span className="auth-icon"><Building2 size={20} /></span>
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-description">
          {isRegister ? 'Start managing your business in one place.' : 'Sign in to your business dashboard.'}
        </p>

        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <label>
              Your name
              <input name="name" autoComplete="name" maxLength="200" required />
            </label>
          )}
          <label>
            Email address
            <input name="email" type="email" autoComplete="email" maxLength="254" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength="8"
              maxLength="128"
              required
            />
            {isRegister && <small>Use at least 8 characters.</small>}
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button className="button button-primary auth-submit" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            {!busy && <ArrowRight size={15} />}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to Northstar?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(isRegister ? 'login' : 'register')
              setError('')
            }}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
    </main>
  )
}
