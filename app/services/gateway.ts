import type { TicketGateway } from '../../shared/contracts'
import { createMockGateway } from '../mocks/gateway'

export function createGateway(): TicketGateway {
  return createMockGateway()
}
