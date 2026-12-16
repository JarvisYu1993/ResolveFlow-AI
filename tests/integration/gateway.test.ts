import { describe, expect, it } from 'vitest'
import { createMockGateway } from '../../app/mocks/gateway'
import { createGateway } from '../../app/services/gateway'
import type { Result } from '../../shared/contracts'

const input = { orderId: 'DEMO-001', question: '我的包裹在哪' }
function data<T>(result: Result<T>) {
  if (!result.ok) throw Error(result.error.message)
  return result.data
}
const retry = { ok: false, error: { code: 'UNAVAILABLE', retryable: true } }

describe('TicketGateway workflow', () => {
  it.each([
    [input.orderId, input.question, 'P-SHIP'],
    ['DEMO-002', '我要取消', 'P-CANCEL'],
    ['DEMO-003', '如何退貨', 'P-RETURN'],
  ])('checks the cited policy for %s', async (orderId, question, policyId) => {
    const api = createMockGateway({ delayMs: 0 })
    const { id } = data(await api.createTicket({ orderId, question }))
    const advice = data(await api.suggestReply(id))
    expect(advice.policies.map(p => p.id)).toEqual([policyId])
    expect(advice.ticket.draft?.sourcePolicyIds).toEqual([policyId])
    expect(data(await api.suggestReply(id))).toEqual(advice)
    const final = data(await api.resolveTicket(id, '  人工核對後回覆  '))
    expect(final).toMatchObject({ status: 'resolved', resolution: '人工核對後回覆', draft: advice.ticket.draft })
    expect(final.resolvedAt).toBeTruthy()
    expect(await api.suggestReply(id)).toMatchObject({ error: { code: 'CONFLICT' } })
  })
  it.each(['發票', '取消包裹', '物流退款', '退貨', '開啟退費與物流'])('routes %s to a human', async (question) => {
    const api = createMockGateway({ delayMs: 0 })
    const { id } = data(await api.createTicket({ ...input, question }))
    expect(await api.resolveTicket(id, '未審核')).toMatchObject({ error: { code: 'CONFLICT' } })
    expect(data(await api.suggestReply(id))).toMatchObject({
      policies: [], ticket: { status: 'needs_review', draft: { text: '', sourcePolicyIds: [] } },
    })
    for (const text of [' ', '字'.repeat(1001)]) {
      expect(await api.resolveTicket(id, text)).toMatchObject({ error: { code: 'VALIDATION' } })
    }
    expect(data(await api.resolveTicket(id, '由客服人工處理')).status).toBe('resolved')
  })
  it('does not invent missing policies', async () => {
    const api = createMockGateway({ delayMs: 0, catalog: [] })
    const { id } = data(await api.createTicket(input))
    expect(data(await api.suggestReply(id)).ticket.status).toBe('needs_review')
  })
  it('fails before mutation, retries each method once, rejects duplicate completion', async () => {
    const api = createMockGateway({ delayMs: 1, modes: {
      createTicket: '503-once', getOrder: '503-once', suggestReply: '503-once', resolveTicket: '503-once',
    } })
    expect(await api.createTicket(input)).toMatchObject(retry)
    expect(await api.createTicket({ ...input, orderId: 'DEMO-999' })).toMatchObject({ error: { code: 'NOT_FOUND' } })
    expect(data(await api.listTickets())).toEqual([])
    const { id } = data(await api.createTicket(input))
    expect(await api.getOrder(input.orderId)).toMatchObject(retry)
    expect(data(await api.getOrder(input.orderId)).status).toBe('shipped')
    expect(await api.suggestReply(id)).toMatchObject(retry)
    expect(data(await api.listTickets())[0]?.status).toBe('pending')
    data(await api.suggestReply(id))
    expect(await api.resolveTicket(id, '保留編輯')).toMatchObject(retry)
    expect(data(await api.listTickets())[0]?.status).toBe('drafted')
    const [first, second] = await Promise.all([api.resolveTicket(id, '一'), api.resolveTicket(id, '二')])
    expect(second).toMatchObject({ error: { code: 'CONFLICT' } })
    expect(data(await api.listTickets())).toEqual([data(first)])
    expect(data(first).resolution).toBe('一')
  })
  it('orders same-time cases and isolates each instance', async () => {
    const api = createMockGateway({ delayMs: 0, now: () => '2026-12-17T00:00:00Z' })
    const a = data(await api.createTicket(input))
    const b = data(await api.createTicket(input))
    expect(data(await api.listTickets())).toEqual([b, a])
    expect(data(await createMockGateway({ delayMs: 0 }).listTickets())).toEqual([])
  })
  it('injects one list failure for demo mode', async () => {
    const api = createGateway('list')
    expect(await api.listTickets()).toMatchObject(retry)
    expect(data(await api.listTickets())).toEqual([])
  })
})
