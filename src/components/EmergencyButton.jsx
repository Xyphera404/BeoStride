import { useState } from 'react'
import { api } from '../services/api.js'
import { EMERGENCY_TYPES } from '../utils/format.js'
import { Field, Modal, Notice } from './ui.jsx'

export default function EmergencyButton({ position }) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState(EMERGENCY_TYPES[0])
  const [note, setNote] = useState('')
  const [state, setState] = useState({ busy: false, error: null, done: null })

  const close = () => {
    setOpen(false)
    setState({ busy: false, error: null, done: null })
    setNote('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setState({ busy: true, error: null, done: null })
    try {
      const body = { type, note: note.trim() || undefined }
      if (position) {
        body.latitude = position.lat
        body.longitude = position.lng
      }
      const result = await api.createEmergency(body)
      setState({ busy: false, error: null, done: result })
    } catch (e) {
      setState({ busy: false, error: e.message, done: null })
    }
  }

  return (
    <>
      <button className="sos" onClick={() => setOpen(true)} aria-label="Pošalji hitan poziv">
        HITNO
      </button>
      {open && (
        <Modal title="Hitan poziv" onClose={close}>
          {state.done ? (
            <>
              <Notice kind="ok">
                Poziv je poslat volonterima i organizatorima. {state.done.has_location ? 'Vaša lokacija je priložena.' : 'Lokacija nije dostupna, opišite gde se nalazite.'}
              </Notice>
              <div className="modal-actions">
                <button className="btn" onClick={close}>Zatvori</button>
              </div>
            </>
          ) : (
            <form onSubmit={submit} noValidate>
              {!position && <Notice kind="warn">GPS lokacija trenutno nije dostupna. Poziv će biti poslat bez nje, pa opišite gde se nalazite.</Notice>}
              {state.error && <Notice kind="error">{state.error}</Notice>}
              <Field label="Šta se desilo?" id="em-type">
                <select id="em-type" value={type} onChange={(e) => setType(e.target.value)}>
                  {EMERGENCY_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Napomena (opciono)" id="em-note">
                <textarea id="em-note" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 90 }} />
              </Field>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={close}>Otkaži</button>
                <button className="btn btn-danger" disabled={state.busy}>{state.busy ? 'Šaljem…' : 'Pošalji hitan poziv'}</button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  )
}
