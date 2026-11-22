import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, X, ChevronDown, Pencil, AlertCircle } from 'lucide-react'
import { api, errMsg } from '../api'
import { useAuth } from '../auth'
import { Badge, Btn, Card, Confirm, Empty, ErrorBox, Loading, Modal, Notice, PageHeader, areaCls, inputCls } from '../components/ui'

const lines = (t) => t.split('\n').map((s) => s.trim()).filter(Boolean)
const toDraft = (o) => ({
  summary: o.summary,
  mom: o.mom,
  points: o.discussion_points.join('\n'),
  decisions: o.decisions.join('\n'),
  items: o.action_items.map((a) => ({ ...a })),
})

const L = ({ children }) => <label className="mb-1 block text-sm font-medium text-slate-700">{children}</label>

export default function Review() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const [m, setM] = useState(null)
  const [out, setOut] = useState(null)
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [dlg, setDlg] = useState(null)
  const [reason, setReason] = useState('')
  const [expandedItems, setExpandedItems] = useState({})
  const [teamMembers, setTeamMembers] = useState([])
  const [membersError, setMembersError] = useState('')
  const toggleExpanded = (i) => setExpandedItems((prev) => ({ ...prev, [i]: !prev[i] }))

  const load = useCallback(async () => {
    try {
      const [mm, oo] = await Promise.all([api.get(`/meetings/${id}/`), api.get(`/meetings/${id}/output/`)])
      setM(mm.data)
      setOut(oo.data || null)
      setD(oo.data ? toDraft(oo.data) : null)
    } catch (e) {
      setErr(errMsg(e))
    }
  }, [id])

  useEffect(() => { load() }, [load])

  // An assignee may be any member of the current team, including its Team Lead.
  // Meeting participants alone are not a complete assignment list.
  useEffect(() => {
    let active = true
    api.get('/teams/current/members/')
      .then(({ data }) => {
        if (!active) return
        setTeamMembers(Array.isArray(data) ? data : (data?.results || []))
        setMembersError('')
      })
      .catch((e) => {
        if (active) setMembersError(errMsg(e))
      })
    return () => { active = false }
  }, [])

  if (!m) return err ? <ErrorBox msg={err} /> : <Loading />
  if (!out || !d) {
    return (
      <>
        <Link to={`/meetings/${id}`} className="text-sm text-brand hover:underline">← Back to meeting</Link>
        <Empty text="There is no AI output to review yet. Upload a recording first." />
      </>
    )
  }

  const editable = out.status === 'PENDING_REVIEW'
  const setItem = (i, patch) => setD((x) => ({ ...x, items: x.items.map((a, k) => (k === i ? { ...a, ...patch } : a)) }))
  const active = d.items.filter((a) => !a.discard)

  // Merge the team's full membership, meeting participants, and the signed-in
  // Team Lead. Keep the original numeric/string ID that the backend uses.
  const assignees = Array.from(
    new Map([
      ...teamMembers,
      ...(m.participants || []),
      ...(user?.team_role === 'LEAD' || user?.role === 'MANAGER'
        ? [{ id: user?.id, name: user?.name || user?.full_name || user?.username || m.manager_name }]
        : []),
    ].filter((person) => person?.id != null && person?.name)
      .map((person) => [String(person.id), person])).values()
  )

  const assigneeName = (a) =>
    assignees.find((person) => String(person.id) === String(a.assignee_id))?.name ||
    a.assignee_name || 'Unassigned'

  const payload = () => ({
    summary: d.summary,
    mom: d.mom,
    discussion_points: lines(d.points),
    decisions: lines(d.decisions),
    action_items: d.items,
  })

  const run = async (fn) => {
    setBusy(true)
    setErr('')
    setMsg('')
    try {
      await fn()
    } catch (e) {
      setErr(errMsg(e))
      setDlg(null)
    } finally {
      setBusy(false)
    }
  }

  const save = () =>
    run(async () => {
      const { data } = await api.patch(`/outputs/${out.id}/`, payload())
      setOut(data)
      setD(toDraft(data))
      setMsg('Draft saved.')
    })

  const approve = () =>
    run(async () => {
      await api.patch(`/outputs/${out.id}/`, payload())
      await api.post(`/outputs/${out.id}/approve/`)
      nav('/tasks')
    })

  const reject = () =>
    run(async () => {
      if (!reason.trim()) throw { message: 'Please enter a reason.' }
      await api.post(`/outputs/${out.id}/reject/`, { reason })
      setDlg(null)
      setReason('')
      await load()
      setMsg('Output rejected.')
    })

  const resubmit = () =>
    run(async () => {
      await api.post(`/outputs/${out.id}/resubmit/`)
      await load()
      setMsg('Output is back in review. You can edit it now.')
    })

  const askApprove = () => {
    const i = d.items.findIndex((a) => !a.discard && !a.assignee_id)
    if (i >= 0) return setErr(`Action item ${i + 1} needs an assignee (or discard it).`)
    setErr('')
    setDlg('approve')
  }

  return (
    <>
      <Link to={`/meetings/${id}`} className="text-sm text-brand hover:underline">← Back to meeting</Link>
      <PageHeader title={`Review: ${m.title}`} subtitle="Review the meeting notes and action items before approval.">
        <Badge value={out.status} />
      </PageHeader>

      {out.generated_by === 'mock' && (
        <Notice tone="amber" msg="MOCK output from the development adapter. This was NOT produced by Gemini." />
      )}
      <Notice tone="amber" msg="AI output stays a draft. No task becomes active until you approve." />
      {out.status === 'APPROVED' && (
        <Notice msg={<>Approved. Tasks were created. <Link to="/tasks" className="font-medium underline">View tasks</Link></>} />
      )}
      {out.status === 'REJECTED' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          This output was rejected. Revise and resubmit it to edit again.
          <Btn onClick={resubmit} disabled={busy}>Revise and resubmit</Btn>
        </div>
      )}
      <ErrorBox msg={err} />
      <Notice msg={msg} />

      <Card title="Summary">
        <textarea className={areaCls} rows={3} disabled={!editable} value={d.summary} onChange={(e) => setD({ ...d, summary: e.target.value })} />
      </Card>
      <Card title="Minutes of meeting (draft)">
        <textarea className={areaCls} rows={7} disabled={!editable} value={d.mom} onChange={(e) => setD({ ...d, mom: e.target.value })} />
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Key discussion points (one per line)">
          <textarea className={areaCls} rows={5} disabled={!editable} value={d.points} onChange={(e) => setD({ ...d, points: e.target.value })} />
        </Card>
        <Card title="Key decisions (one per line)">
          <textarea className={areaCls} rows={5} disabled={!editable} value={d.decisions} onChange={(e) => setD({ ...d, decisions: e.target.value })} />
        </Card>
      </div>

      <Card title={`Action items (${active.length} active)`}>
        {d.items.length === 0 && <Empty text="No action items were extracted." />}
        <div className="space-y-3 mt-review-items">
          {d.items.map((a, i) => {
            const flag = !a.discard && (!a.assignee_id || !a.deadline || a.confidence === 'LOW')
            return (
              <article
                key={i}
                className={`mt-review-item rounded-2xl border ${a.discard ? 'border-slate-200 bg-slate-50 opacity-65' : flag ? 'border-amber-200 bg-white' : 'border-slate-200 bg-white'}`}
              >
                <div className="mt-review-item-header flex flex-wrap items-start justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">{String(i + 1).padStart(2, '0')}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-sm font-semibold leading-6 text-slate-900">{a.title || 'Untitled task'}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>{assigneeName(a)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{a.deadline ? `Due ${a.deadline}` : 'No deadline'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{(a.priority || 'MEDIUM').toLowerCase()} priority</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {flag && !a.discard && <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700"><AlertCircle size={12} /> Needs review</span>}
                    <button type="button" onClick={() => toggleExpanded(i)} aria-expanded={!!expandedItems[i]}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50">
                      {editable ? <Pencil size={13} /> : null} {expandedItems[i] ? 'Close' : editable ? 'Edit' : 'Details'}
                      <ChevronDown size={13} className={`transition-transform ${expandedItems[i] ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>
                {expandedItems[i] && (
                  <div className="mt-review-item-body border-t border-slate-100 px-4 pb-4 pt-4 sm:px-5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <L>Task title</L>
                        <input className={inputCls} disabled={!editable} value={a.title} onChange={(e) => setItem(i, { title: e.target.value })} />
                      </div>
                      <div>
                        <L>Assignee</L>
                        <select className={inputCls} disabled={!editable} value={a.assignee_id ?? ''}
                          onChange={(e) => setItem(i, { assignee_id: e.target.value ? (/^\d+$/.test(e.target.value) ? Number(e.target.value) : e.target.value) : null })}>
                          <option value="">Unresolved — select an owner</option>
                          {a.assignee_id != null && !assignees.some((p) => String(p.id) === String(a.assignee_id)) && (
                            <option value={a.assignee_id}>{a.assignee_name || `Previously assigned (${a.assignee_id})`}</option>
                          )}
                          {assignees.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        {membersError && <p className="mt-1 text-xs text-amber-700">Could not refresh the team roster. Available participants are shown.</p>}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <L>Deadline</L>
                          <input type="date" className={inputCls} disabled={!editable} value={a.deadline || ''} onChange={(e) => setItem(i, { deadline: e.target.value || null })} />
                        </div>
                        <div>
                          <L>Priority</L>
                          <select className={inputCls} disabled={!editable} value={a.priority} onChange={(e) => setItem(i, { priority: e.target.value })}>
                            {['HIGH', 'MEDIUM', 'LOW'].map((p) => <option key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <L>Description</L>
                        <textarea className={areaCls} rows={2} disabled={!editable} value={a.description || ''} onChange={(e) => setItem(i, { description: e.target.value })} />
                      </div>
                    </div>
                    {a.uncertainty_note && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{a.uncertainty_note}</p>}
                    {a.source_context && <details className="mt-3 text-xs text-slate-500"><summary className="cursor-pointer font-medium text-blue-700">Show transcript reference</summary><p className="mt-2 rounded-lg bg-slate-50 p-3 leading-6">{a.source_context}</p></details>}
                    <label className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
                      <input type="checkbox" disabled={!editable} checked={!!a.discard} onChange={(e) => setItem(i, { discard: e.target.checked })} />
                      Discard this proposed task
                    </label>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </Card>

      {editable && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-lg backdrop-blur">
          <Btn variant="secondary" onClick={save} disabled={busy}>Save draft</Btn>
          <Btn variant="danger" onClick={() => setDlg('reject')} disabled={busy}><X size={16} /> Reject</Btn>
          <Btn onClick={askApprove} disabled={busy}><Check size={16} /> Approve and create tasks</Btn>
        </div>
      )}

      {dlg === 'approve' && (
        <Confirm
          title="Approve and create tasks?"
          text={`This creates ${active.length} active ${active.length === 1 ? 'task' : 'tasks'} and notifies the assignees. Discarded items are skipped. Clicking twice will not create duplicates.`}
          confirmLabel="Approve"
          busy={busy}
          onConfirm={approve}
          onClose={() => setDlg(null)}
        />
      )}
      {dlg === 'reject' && (
        <Modal title="Reject this output" onClose={() => setDlg(null)}>
          <label className="mb-1 block text-sm text-slate-700">Reason (required)</label>
          <textarea className={areaCls} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="mt-4 flex justify-end gap-2">
            <Btn variant="secondary" onClick={() => setDlg(null)} disabled={busy}>Cancel</Btn>
            <Btn variant="danger" onClick={reject} disabled={busy}>{busy ? 'Working...' : 'Reject'}</Btn>
          </div>
        </Modal>
      )}
    </>
  )
}