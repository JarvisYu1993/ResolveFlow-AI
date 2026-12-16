import { defineStore } from 'pinia'
import type { Ticket } from '../../shared/contracts'
import { transitionSchema } from '../../shared/contracts'

export const useTicketsStore = defineStore('tickets', {
  state: () => ({ tickets: [] as Ticket[], selectedId: null as string | null }),
  getters: {
    selected: state => state.tickets.find(t => t.id === state.selectedId),
  },
  actions: {
    apply(ticket: Ticket) {
      const index = this.tickets.findIndex(t => t.id === ticket.id)
      const prior = this.tickets[index]
      if (!prior) {
        if (ticket.status === 'pending') this.tickets.unshift(ticket)
        return
      }
      if (prior.orderId === ticket.orderId && transitionSchema.safeParse([prior.status, ticket.status]).success) {
        this.tickets[index] = ticket
      }
    },
  },
})
