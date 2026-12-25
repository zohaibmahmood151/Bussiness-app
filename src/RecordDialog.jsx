import React, { useState } from 'react'
import { Check, X } from 'lucide-react'

export default function RecordDialog({ title, description, fields, initialRecord = {}, onSave, onClose }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(fields.map((field) => {
      const value = form.get(field.name)
      return [field.name, field.type === 'number' && value !== '' ? Number(value) : value]
    }))
    try {
      await onSave(values)
    } catch (saveError) {
      setError(saveError.message)
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <section className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="record-dialog-title">
        <div className="modal-heading">
          <div>
            <span className="modal-icon"><Check size={18} /></span>
            <h2 id="record-dialog-title">{title}</h2>
            <p>{description}</p>
          </div>
          <button className="subtle-icon-button" type="button" onClick={onClose} disabled={busy} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit}>
          {fields.map((field) => (
            <label key={field.name}>
              {field.label}
              {field.optional && <span className="optional-label">Optional</span>}
              {field.type === 'select' ? (
                <select name={field.name} defaultValue={initialRecord[field.name] ?? field.defaultValue ?? ''} required={field.required !== false}>
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  name={field.name}
                  type={field.type || 'text'}
                  defaultValue={initialRecord[field.name] ?? field.defaultValue ?? ''}
                  placeholder={field.placeholder}
                  required={field.required !== false}
                  min={field.min}
                  max={field.max}
                  maxLength={field.maxLength}
                  step={field.step}
                  autoFocus={field.autoFocus}
                />
              )}
              {field.help && <small>{field.help}</small>}
            </label>
          ))}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
