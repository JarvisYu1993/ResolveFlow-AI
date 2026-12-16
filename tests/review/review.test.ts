import { reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import type { Result, ReviewProps, Ticket } from '../../shared/contracts'
import { useReview } from '../../app/features/review/useReview'

function ticket(id = 'T-0001'): Ticket {
  return {
    id, orderId: 'DEMO-001', question: '物流', createdAt: '2026-12-01T00:00:00Z',
    status: 'drafted', draft: { text: '已出貨', sourcePolicyIds: ['P-SHIP'], recommendation: 'ready_for_review' },
  }
}

function setup() {
  const resolveTicket = vi.fn<ReviewProps['gateway']['resolveTicket']>(async (id, resolution) => ({
    ok: true,
    data: { ...ticket(id), status: 'resolved', resolution, resolvedAt: '2026-12-01T01:00:00Z' },
  }))
  const props = reactive<ReviewProps>({ ticket: ticket(), gateway: { resolveTicket } })
  const resolved = vi.fn()
  const conflict = vi.fn()
  const panel = useReview(props, resolved, conflict)
  return { panel, props, resolveTicket, resolved, conflict }
}

describe('ReviewPanel control', () => {
  it('requires human confirmation after every change and locks double submissions', async () => {
    const { panel, resolveTicket, resolved } = setup()
    expect(panel.text.value).toBe('已出貨')
    await panel.submit()
    panel.confirmed.value = true
    panel.text.value = ' 已核對 '
    expect(panel.confirmed.value).toBe(false)
    await panel.submit()
    expect(resolveTicket).not.toHaveBeenCalled()
    panel.confirmed.value = true
    await Promise.all([panel.submit(), panel.submit()])
    expect(resolveTicket).toHaveBeenCalledExactlyOnceWith('T-0001', '已核對')
    expect(resolved).toHaveBeenCalledWith(expect.objectContaining({ resolution: '已核對', status: 'resolved' }))
  })

  it('requires typed text in manual review and counts Unicode code points', async () => {
    const { panel, props, resolveTicket } = setup()
    props.ticket = { ...ticket(), status: 'needs_review', draft: { text: '', sourcePolicyIds: [], recommendation: 'review' } }
    expect(panel.text.value).toBe('')
    for (const input of ['', '  ', '字'.repeat(1001)]) {
      panel.text.value = input
      panel.confirmed.value = true
      await panel.submit()
    }
    expect(resolveTicket).not.toHaveBeenCalled()
    panel.text.value = '😀'.repeat(1000)
    panel.confirmed.value = true
    expect(panel.length.value).toBe(1000)
    await panel.submit()
    expect(resolveTicket).toHaveBeenCalledTimes(1)
  })

  it('preserves edits per ticket and clears confirmation on switch', () => {
    const { panel, props } = setup()
    panel.text.value = '人工修改'
    panel.confirmed.value = true
    props.ticket = ticket('T-0002')
    expect(panel.confirmed.value).toBe(false)
    expect(panel.text.value).toBe('已出貨')
    props.ticket = ticket()
    expect(panel.text.value).toBe('人工修改')
    expect(panel.confirmed.value).toBe(false)
  })

  it('emits a delayed completion for the original ticket only', async () => {
    const { panel, props, resolveTicket, resolved } = setup()
    const request = Promise.withResolvers<Result<Ticket>>()
    resolveTicket.mockReturnValueOnce(request.promise)
    panel.confirmed.value = true
    const pending = panel.submit()
    props.ticket = ticket('T-0002')
    panel.text.value = '第二案'
    panel.confirmed.value = true
    request.resolve({ ok: true, data: { ...ticket(), status: 'resolved', resolution: '已出貨', resolvedAt: '2026-12-01T02:00:00Z' } })
    await pending
    expect(resolved).toHaveBeenCalledWith(expect.objectContaining({ id: 'T-0001' }))
    expect(panel.text.value).toBe('第二案')
    expect(panel.ready.value).toBe(true)
  })

  it('preserves text on 503 and permits retry', async () => {
    const { panel, resolveTicket, resolved } = setup()
    resolveTicket.mockResolvedValueOnce({ ok: false, error: { code: 'UNAVAILABLE', retryable: true, message: '稍後重試' } })
    panel.text.value = '修改後'
    panel.confirmed.value = true
    await panel.submit()
    expect(panel.error.value?.retryable).toBe(true)
    expect(panel.text.value).toBe('修改後')
    await panel.submit()
    expect(resolved).toHaveBeenCalledOnce()
    expect(panel.error.value).toBeUndefined()
  })

  it('requests a refresh on conflict and blocks completed tickets', async () => {
    const { panel, props, resolveTicket, conflict } = setup()
    resolveTicket.mockResolvedValueOnce({ ok: false, error: { code: 'CONFLICT', retryable: false, message: '已完成' } })
    panel.confirmed.value = true
    await panel.submit()
    expect(conflict).toHaveBeenCalledWith('T-0001')
    expect(panel.confirmed.value).toBe(false)
    props.ticket.status = 'resolved'
    panel.confirmed.value = true
    await panel.submit()
    expect(resolveTicket).toHaveBeenCalledTimes(1)
  })
})
