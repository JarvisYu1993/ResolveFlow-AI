import { defineStore } from 'pinia'
import type { Ticket } from '../../shared/contracts'

export const useTicketsStore = defineStore('tickets', {
  state: () => ({ tickets: [] as Ticket[], selectedId: null as string | null }),
  getters: {
    selected: state => state.tickets.find(t => t.id === state.selectedId),
  },
})
