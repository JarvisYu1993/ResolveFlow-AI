import type { AppError, Policy, Result, Suggestion, Ticket, TicketGateway } from '../../shared/contracts'
import { createSchema, errorSchema, orderIdSchema, orderSchema, replySchema, suggestionSchema, ticketSchema, transitionSchema } from '../../shared/contracts'
import { orders, policies } from './fixtures'
import { draftFor } from './suggestions'

type Method = keyof TicketGateway
export interface MockOptions {
  delayMs?: number
  modes?: Partial<Record<Method, 'normal' | '404' | '503-once'>>
  now?: () => string
  catalog?: Policy[]
}

function fail(code: AppError['code'], message: string): Result<never> {
  return { ok: false, error: errorSchema.parse({ code, message, retryable: code === 'UNAVAILABLE' }) }
}
function ok<T>(data: T): Result<T> {
  return { ok: true, data: structuredClone(data) }
}
const missing = () => fail('NOT_FOUND', '找不到案件')
const conflict = () => fail('CONFLICT', '案件狀態已變更，請重新確認')
const invalid = () => fail('VALIDATION', '資料格式錯誤，請重新確認')

export function createMockGateway({
  delayMs = 300, modes = {}, now = () => new Date().toISOString(), catalog = policies,
}: MockOptions = {}): TicketGateway {
  const consumed = new Set<Method>()
  const records = new Map<string, Ticket>()
  const sources = structuredClone(catalog)

  // Only the simulated transport waits. State checks and writes run in one synchronous turn.
  async function run<T>(method: Method, operation: () => Result<T>): Promise<Result<T>> {
    if (delayMs > 0) await new Promise(resolve => setTimeout(resolve, delayMs))
    if (modes[method] === '404') return fail('NOT_FOUND', '找不到資料')
    if (modes[method] === '503-once' && !consumed.has(method)) {
      consumed.add(method)
      return fail('UNAVAILABLE', '暫時無法使用，請重試')
    }
    return operation()
  }

  function lookup(id: string) {
    const input = orderIdSchema.safeParse(id)
    if (!input.success) return fail('VALIDATION', '訂單編號格式錯誤')
    const order = orders.find(item => item.id === input.data)
    if (!order) return fail('NOT_FOUND', '找不到訂單，請確認編號')
    const result = orderSchema.safeParse(order)
    return result.success ? ok(result.data) : invalid()
  }

  return {
    listTickets: () => run('listTickets', () => {
      const list = [...records.values()].sort((a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) || Number(b.id.slice(2)) - Number(a.id.slice(2)))
      return ok(list)
    }),
    getOrder: id => run('getOrder', () => lookup(id)),
    createTicket: input => run('createTicket', () => {
      const parsed = createSchema.safeParse(input)
      if (!parsed.success) return invalid()
      const order = lookup(parsed.data.orderId)
      if (!order.ok) return order
      const ticket = ticketSchema.safeParse({
        ...parsed.data, id: 'T-' + String(records.size + 1).padStart(4, '0'), status: 'pending', createdAt: now(),
      })
      if (!ticket.success) return invalid()
      records.set(ticket.data.id, ticket.data)
      return ok(ticket.data)
    }),
    suggestReply: id => run<Suggestion>('suggestReply', () => {
      const current = records.get(id)
      if (!current) return missing()
      if (current.status === 'resolved') return conflict()
      const order = orders.find(o => o.id === current.orderId)
      const draft = current.draft ?? draftFor(current, order, sources)
      const status = draft.recommendation === 'review' ? 'needs_review' : 'drafted'
      if (current.status !== status && !transitionSchema.safeParse([current.status, status]).success) return conflict()
      const suggestion = suggestionSchema.safeParse({
        ticket: { ...current, draft, status },
        policies: draft.sourcePolicyIds.map(key => sources.find(p => p.id === key)),
      })
      if (!suggestion.success) return invalid()
      records.set(id, suggestion.data.ticket)
      return ok(suggestion.data)
    }),
    resolveTicket: (id, editedText) => run('resolveTicket', () => {
      const current = records.get(id)
      if (!current) return missing()
      if (!transitionSchema.safeParse([current.status, 'resolved']).success) return conflict()
      const text = replySchema.safeParse(editedText)
      if (!text.success) return fail('VALIDATION', '請輸入 1 至 1000 字的回覆')
      const ticket = ticketSchema.safeParse({
        ...current, status: 'resolved', resolution: text.data, resolvedAt: now(),
      })
      if (!ticket.success) return invalid()
      records.set(id, ticket.data)
      return ok(ticket.data)
    }),
  }
}
