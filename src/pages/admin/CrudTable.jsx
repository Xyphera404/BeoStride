import { useCallback, useEffect, useMemo, useState } from 'react'
import { ConfirmDialog, Empty, ErrorState, Field, Loading, Modal, Notice } from '../../components/ui.jsx'

function FieldInput({ field, value, onChange, error, idPrefix }) {
  const id = `${idPrefix}-${field.name}`
  const common = { id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined }
  let control
  if (field.type === 'select') {
    control = (
      <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {field.allowEmpty && <option value="">{field.emptyLabel || '–'}</option>}
        {field.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    )
  } else if (field.type === 'textarea') {
    control = <textarea {...common} value={value ?? ''} rows={field.rows || 6} onChange={(e) => onChange(e.target.value)} />
  } else if (field.type === 'checkbox') {
    return (
      <div className="field">
        <label className="choice"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{field.label}</label>
      </div>
    )
  } else {
    control = <input {...common} type={field.type || 'text'} value={value ?? ''} min={field.min} max={field.max} step={field.step} onChange={(e) => onChange(e.target.value)} />
  }
  return <Field label={field.label} id={id} error={error} hint={field.hint}>{control}</Field>
}

export default function CrudTable({ title, subtitle, load, columns, fields, createFields, toBody, toForm, onCreate, onUpdate, onRemove, searchKeys = [], filters, extra, emptyText, canCreate = true, idKey = 'id', rowActions }) {
  const [state, setState] = useState({ loading: true, error: null, rows: [] })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState({})
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(null)
  const [flash, setFlash] = useState(null)

  const reload = useCallback(async () => {
    try {
      setState({ loading: false, error: null, rows: await load() })
    } catch (e) {
      setState({ loading: false, error: e.message, rows: [] })
    }
  }, [load])

  useEffect(() => {
    reload()
  }, [reload])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.rows.filter((r) => {
      if (q && !searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q))) return false
      return (filters || []).every((f) => !filter[f.key] || String(r[f.key]) === filter[f.key])
    })
  }, [state.rows, query, filter, searchKeys, filters])

  const openCreate = () => {
    setEditing('new')
    setForm(Object.fromEntries((createFields || fields).map((f) => [f.name, f.default ?? (f.type === 'checkbox' ? false : '')])))
    setErrors({})
    setFormError(null)
  }
  const openEdit = (row) => {
    setEditing(row)
    setForm(toForm ? toForm(row) : { ...row })
    setErrors({})
    setFormError(null)
  }

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setFormError(null)
    try {
      const body = toBody ? toBody(form, editing) : form
      if (editing === 'new') await onCreate(body)
      else await onUpdate({ ...body, [idKey]: editing[idKey] })
      setEditing(null)
      setFlash(editing === 'new' ? 'Stavka je dodata.' : 'Izmene su sačuvane.')
      await reload()
    } catch (e) {
      setErrors(e.fields || {})
      setFormError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmRemove = async () => {
    setBusy(true)
    try {
      await onRemove(removing[idKey])
      setRemoving(null)
      setFlash('Stavka je obrisana.')
      await reload()
    } catch (e) {
      setRemoving(null)
      setFlash(null)
      setState((s) => ({ ...s, error: e.message }))
    } finally {
      setBusy(false)
    }
  }

  const activeFields = editing === 'new' ? createFields || fields : fields

  return (
    <div>
      <div className="head">
        <div><h1>{title}</h1>{subtitle && <p className="muted" style={{ margin: 0 }}>{subtitle}</p>}</div>
        {canCreate && onCreate && <button className="btn" onClick={openCreate}>Dodaj</button>}
      </div>
      {flash && <Notice kind="ok">{flash}</Notice>}
      {extra}
      {(searchKeys.length > 0 || filters) && (
        <div className="toolbar">
          {searchKeys.length > 0 && <input type="search" placeholder="Pretraga" aria-label="Pretraga" value={query} onChange={(e) => setQuery(e.target.value)} />}
          {(filters || []).map((f) => (
            <select key={f.key} aria-label={f.label} value={filter[f.key] || ''} onChange={(e) => setFilter({ ...filter, [f.key]: e.target.value })}>
              <option value="">{f.label}: sve</option>
              {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          ))}
        </div>
      )}
      {state.loading ? <Loading /> : state.error ? <ErrorState message={state.error} onRetry={reload} /> : visible.length === 0 ? <Empty title={emptyText || 'Nema stavki'} /> : (
        <div className="table-wrap">
          <table>
            <thead><tr>{columns.map((c) => <th key={c.key || c.label}>{c.label}</th>)}<th><span className="visually-hidden">Akcije</span></th></tr></thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row[idKey]}>
                  {columns.map((c) => <td key={c.key || c.label} className={c.num ? 'num' : ''}>{c.render ? c.render(row) : row[c.key] ?? '–'}</td>)}
                  <td className="actions">
                    {rowActions?.(row, reload)}
                    {onUpdate && <button className="btn btn-outline btn-sm" onClick={() => openEdit(row)}>Izmeni</button>}
                    {onRemove && <button className="btn btn-danger btn-sm" onClick={() => setRemoving(row)}>Obriši</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Modal title={editing === 'new' ? `Dodaj: ${title}` : `Izmeni: ${title}`} onClose={() => setEditing(null)}>
          <form onSubmit={submit} noValidate>
            {formError && <Notice kind="error">{formError}</Notice>}
            <div className="form-grid">
              {activeFields.map((f) => (
                <div key={f.name} style={f.wide || f.type === 'textarea' ? { gridColumn: '1 / -1' } : undefined}>
                  <FieldInput field={f} idPrefix="crud" value={form[f.name]} error={errors[f.name]} onChange={(v) => setForm({ ...form, [f.name]: v })} />
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Otkaži</button>
              <button className="btn" disabled={busy}>{busy ? 'Čuvanje…' : 'Sačuvaj'}</button>
            </div>
          </form>
        </Modal>
      )}
      {removing && <ConfirmDialog danger busy={busy} title="Potvrda brisanja" message="Da li ste sigurni da želite da obrišete ovu stavku? Radnja se ne može poništiti." confirmLabel="Obriši" onConfirm={confirmRemove} onCancel={() => setRemoving(null)} />}
    </div>
  )
}
