import { expect, it, vi } from 'vitest'
import { useTickets } from '../../app/features/tickets/useTickets'
import type { Order, Result, Ticket, TicketsProps } from '../../shared/contracts'

const input = { orderId: 'DEMO-001', question: '我的包裹在哪' }
const ticket: Ticket = { ...input, id: 'T-0001', status: 'pending', createdAt: '2026-12-01T00:00:00Z' }
const order: Order = { id: input.orderId, status: 'shipped', shippingStatus: '已出貨', updatedAt: ticket.createdAt }
const missing = { ok: false, error: { code: 'NOT_FOUND', message: '找不到訂單', retryable: false } } as const
const unavailable = { ok: false, error: { code: 'UNAVAILABLE', message: '暫時失敗', retryable: true } } as const

function setup() {
  const createTicket = vi.fn<TicketsProps['gateway']['createTicket']>().mockResolvedValue({ ok: true, data: ticket })
  const getOrder = vi.fn<TicketsProps['gateway']['getOrder']>().mockResolvedValue({ ok: true, data: order })
  const ui = useTickets({ createTicket, getOrder })
  ui.orderId.value = ' demo-001 '
  ui.question.value = input.question
  return { ...ui, createTicket, getOrder }
}

it('normalizes once, ignores double clicks and clears only on success', async () => {
  const ui = setup()
  const first = ui.create()
  expect(await ui.create()).toBeUndefined()
  expect(await first).toEqual(ticket)
  expect(ui.createTicket).toHaveBeenCalledExactlyOnceWith(input)
  expect(ui.question.value).toBe('')
})

it.each([['other', '你好', 'orderId'], ['DEMO-001', ' ', 'question'], ['DEMO-001', '字'.repeat(1001), 'question']] as const)('invalid input %#', async (id, text, field) => {
  const ui = setup()
  ui.orderId.value = id
  ui.question.value = text
  await ui.create()
  expect(ui.createTicket).not.toHaveBeenCalled()
  expect(ui.errors.value[field]).toBeTruthy()
})

it('keeps values on missing order and temporary failure until retry succeeds', async () => {
  const ui = setup()
  ui.orderId.value = 'DEMO-999'
  ui.createTicket.mockResolvedValueOnce(missing).mockResolvedValueOnce(unavailable)
  await ui.create()
  expect(ui.errors.value.orderId).toBeTruthy()
  ui.orderId.value = input.orderId
  await ui.create()
  expect(ui.creationError.value?.retryable).toBe(true)
  expect(ui.question.value).toBe(input.question)
  expect(await ui.create()).toEqual(ticket)
})

it('retries order only and discards a delayed response from a prior selection', async () => {
  const ui = setup()
  const pending = Promise.withResolvers<Result<Order>>()
  ui.getOrder.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(unavailable)
  const first = ui.lookup('DEMO-002')
  await ui.lookup(input.orderId)
  expect(ui.lookupError.value?.retryable).toBe(true)
  await ui.lookup(input.orderId)
  pending.resolve(missing)
  await first
  expect(ui.order.value).toEqual(order)
  expect(ui.lookupError.value).toBeUndefined()
  expect(ui.createTicket).not.toHaveBeenCalled()
})
