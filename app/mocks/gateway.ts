import type { AppError, Result, TicketGateway } from '../../shared/contracts'
import { errorSchema, orderIdSchema, orderSchema, ticketSchema } from '../../shared/contracts'
import { orders } from './fixtures'

type Method = keyof TicketGateway
export interface MockOptions {
  delayMs?: number
  modes?: Partial<Record<Method, 'normal' | '404' | '503-once'>>
}

function fail(code: AppError['code'], message: string): Result<never> {
  return { ok: false, error: errorSchema.parse({ code, message, retryable: code === 'UNAVAILABLE' }) }
}

export function createMockGateway({ delayMs = 300, modes = {} }: MockOptions = {}): TicketGateway {
  const consumed = new Set<Method>()
  async function run<T>(method: Method, read: () => Result<T>): Promise<Result<T>> {
    if (delayMs > 0) await new Promise(resolve => setTimeout(resolve, delayMs))
    if (modes[method] === '404') return fail('NOT_FOUND', '找不到資料')
    if (modes[method] === '503-once' && !consumed.has(method)) {
      consumed.add(method)
      return fail('UNAVAILABLE', '暫時無法使用，請重試')
    }
    return read()
  }
  // Phase 1 exposes read-only fixtures. Never simulate successful writes.
  const inactive = () => fail('CONFLICT', '基礎版尚未開放案件操作')
  return {
    listTickets: () => run('listTickets', () => ({ ok: true, data: ticketSchema.array().parse([]) })),
    getOrder: id => run('getOrder', () => {
      const input = orderIdSchema.safeParse(id)
      if (!input.success) return fail('VALIDATION', '訂單編號格式錯誤')
      const order = orders.find(item => item.id === input.data)
      if (!order) return fail('NOT_FOUND', '找不到訂單')
      const result = orderSchema.safeParse(order)
      return result.success ? { ok: true, data: result.data } : fail('VALIDATION', '訂單資料格式錯誤')
    }),
    createTicket: () => run('createTicket', inactive),
    suggestReply: () => run('suggestReply', inactive),
    resolveTicket: () => run('resolveTicket', inactive),
  }
}
