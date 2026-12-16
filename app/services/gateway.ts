import type { TicketGateway } from '../../shared/contracts'
import { createMockGateway } from '../mocks/gateway'

// Only these demo switches are accepted. No application data is read from the URL.
export function createGateway(scenario?: unknown): TicketGateway {
  switch (scenario) {
    case 'list': return createMockGateway({ modes: { listTickets: '503-once' } })
    case 'create': return createMockGateway({ modes: { createTicket: '503-once' } })
    case 'order': return createMockGateway({ modes: { getOrder: '503-once' } })
    case 'reply': return createMockGateway({ modes: { suggestReply: '503-once' } })
    case 'resolve': return createMockGateway({ modes: { resolveTicket: '503-once' } })
    case 'missing-policy': return createMockGateway({ catalog: [] })
    case 'slow': return createMockGateway({ delayMs: 1600 })
    default: return createMockGateway()
  }
}
