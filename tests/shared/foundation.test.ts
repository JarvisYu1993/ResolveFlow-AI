import { describe, expect, it } from 'vitest'
import { createPinia } from 'pinia'
import { createSchema, errorSchema, suggestionSchema, ticketSchema, transitionSchema } from '../../shared/contracts'
import { createMockGateway } from '../../app/mocks/gateway'
import { orders, policies } from '../../app/mocks/fixtures'
import { useTicketsStore } from '../../app/stores/tickets'

const base = {
  id: 'T-0001', orderId: 'DEMO-001', question: '我的包裹在哪',
  createdAt: '2026-12-01T00:00:00Z',
}
const draft = { text: '已出貨', sourcePolicyIds: ['P-SHIP'], recommendation: 'ready_for_review' }
const ticket = { ...base, status: 'drafted', draft }

describe('contracts', () => {
  it.each([[' ', false], ['字', true], ['😀'.repeat(1000), true], ['字'.repeat(1001), false]] as const)(
    'question limit %#', (question, expected) => {
      const input = createSchema.safeParse({ orderId: ' demo-001 ', question })
      expect(input.success).toBe(expected)
      if (input.success) expect(input.data.orderId).toBe('DEMO-001')
    },
  )
  it('checks exact policy references', () => {
    expect(suggestionSchema.safeParse({ ticket, policies: policies.slice(0, 1) }).success).toBe(true)
    expect(suggestionSchema.safeParse({ ticket, policies: [] }).success).toBe(false)
    expect(suggestionSchema.safeParse({ ticket, policies: policies.slice(1, 2) }).success).toBe(false)
  })
  it('requires a completion record and a valid transition', () => {
    expect(ticketSchema.safeParse({ ...ticket, status: 'resolved' }).success).toBe(false)
    expect(transitionSchema.safeParse(['pending', 'resolved']).success).toBe(false)
    expect(transitionSchema.safeParse(['resolved', 'resolved']).success).toBe(false)
    expect(transitionSchema.safeParse(['needs_review', 'resolved']).success).toBe(true)
  })
  it('accepts an empty manual draft without citations', () => {
    expect(suggestionSchema.safeParse({
      ticket: { ...base, status: 'needs_review', draft: { text: '', sourcePolicyIds: [], recommendation: 'review' } },
      policies: [],
    }).success).toBe(true)
  })
  it('rejects a retryable conflict', () => {
    expect(errorSchema.safeParse({ code: 'CONFLICT', retryable: true, message: '衝突' }).success).toBe(false)
  })
})

describe('foundation', () => {
  it('isolates stores per app', () => {
    const a = useTicketsStore(createPinia())
    a.tickets.push(ticketSchema.parse(ticket))
    a.selectedId = base.id
    expect(a.selected?.id).toBe(base.id)
    expect(useTicketsStore(createPinia()).tickets).toEqual([])
  })
  it('returns all three fixtures and typed errors', async () => {
    const api = createMockGateway({ delayMs: 0 })
    expect(orders).toHaveLength(3)
    for (const data of orders) expect(await api.getOrder(data.id)).toEqual({ ok: true, data })
    expect(await api.getOrder('DEMO-999')).toMatchObject({ error: { code: 'NOT_FOUND' } })
    expect(await api.getOrder('bad')).toMatchObject({ error: { code: 'VALIDATION' } })
  })
  it('isolates failure modes per instance and method', async () => {
    const make = () => createMockGateway({ delayMs: 0, modes: { listTickets: '503-once', getOrder: '404' } })
    const api = make()
    expect(await api.listTickets()).toMatchObject({ error: { code: 'UNAVAILABLE', retryable: true } })
    expect(await api.listTickets()).toEqual({ ok: true, data: [] })
    expect(await api.getOrder(base.orderId)).toMatchObject({ error: { code: 'NOT_FOUND' } })
    expect((await make().listTickets()).ok).toBe(false)
  })
  it('does not silently accept Phase 2 writes', async () => {
    const api = createMockGateway({ delayMs: 0 })
    const results = await Promise.all([
      api.createTicket({ orderId: base.orderId, question: base.question }),
      api.suggestReply(base.id), api.resolveTicket(base.id, '確認'),
    ])
    for (const result of results) expect(result).toMatchObject({ ok: false, error: { code: 'CONFLICT' } })
    expect(await api.listTickets()).toEqual({ ok: true, data: [] })
  })
})

describe('Phase 1 public API boundaries', () => {
  it('only allows the four documented transitions', () => {
    const states = ['pending', 'drafted', 'needs_review', 'resolved']
    const allowed = ['pending/drafted', 'pending/needs_review', 'drafted/resolved', 'needs_review/resolved']
    for (const from of states) {
      for (const to of states) {
        expect(transitionSchema.safeParse([from, to]).success).toBe(allowed.includes(`${from}/${to}`))
      }
    }
  })
  it('does not share mutable order snapshots across callers', async () => {
    const api = createMockGateway({ delayMs: 0 })
    const first = await api.getOrder('DEMO-001')
    if (!first.ok) throw new Error(first.error.message)
    first.data.status = 'cancelled'
    expect(await api.getOrder('DEMO-001')).toMatchObject({ data: { status: 'shipped' } })
  })
  it('rejects duplicate citations and unapproved fields', () => {
    expect(ticketSchema.safeParse({
      ...ticket, draft: { ...draft, sourcePolicyIds: ['P-SHIP', 'P-SHIP'] },
    }).success).toBe(false)
    expect(createSchema.safeParse({ orderId: base.orderId, question: base.question, extra: true }).success).toBe(false)
  })
  it('rejects completion before creation', () => {
    expect(ticketSchema.safeParse({
      ...ticket, status: 'resolved', resolution: '已核對', resolvedAt: '2026-11-30T23:59:59Z',
    }).success).toBe(false)
  })
})
