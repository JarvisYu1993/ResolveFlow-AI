import { computed, reactive } from 'vue'
import { createPinia } from 'pinia'
import { expect, it } from 'vitest'
import { useTicketsStore } from '../../app/stores/tickets'
import { createMockGateway } from '../../app/mocks/gateway'
import { useTickets } from '../../app/features/tickets/useTickets'
import { useReplies } from '../../app/features/replies/useReplies'
import { useReview } from '../../app/features/review/useReview'

it('coordinates all three modules without losing text or selecting a late result', async () => {
  const gateway = createMockGateway({ delayMs: 1, modes: { resolveTicket: '503-once' } })
  const store = useTicketsStore(createPinia())
  const list = useTickets(gateway)
  async function create(orderId: string, question: string) {
    list.orderId.value = orderId
    list.question.value = question
    const ticket = await list.create()
    if (!ticket) throw Error('建案失敗')
    store.apply(ticket)
    store.selectedId = ticket.id
    return ticket.id
  }
  const a = await create('DEMO-001', '我的包裹在哪')
  const b = await create('DEMO-002', '取消訂單')
  const props = reactive({ gateway, ticket: computed(() => store.selected!) })
  const replies = useReplies(props, suggestion => store.apply(suggestion.ticket))
  const review = useReview(props, ticket => store.apply(ticket), () => { throw Error('意外衝突') })
  const waiting = replies.request()
  store.selectedId = a
  await waiting
  expect(store.selected?.status).toBe('pending')
  await replies.request()
  expect(review.text.value).toContain('出貨')
  review.text.value = '保留此段人工編輯'
  review.confirmed.value = true
  store.selectedId = b
  expect(review.text.value).toContain('取消')
  store.selectedId = a
  expect(review.confirmed.value).toBe(false)
  review.confirmed.value = true
  await review.submit()
  expect(review.error.value?.code).toBe('UNAVAILABLE')
  expect(review.text.value).toBe('保留此段人工編輯')
  const saving = review.submit()
  store.selectedId = b
  await saving
  expect(store.selected?.id).toBe(b)
  expect(store.selected?.status).toBe('drafted')
  expect(store.tickets.find(t => t.id === a)?.resolution).toBe('保留此段人工編輯')
})

it('does not revert a completed snapshot when a stale suggestion arrives', async () => {
  const gateway = createMockGateway({ delayMs: 0 })
  const store = useTicketsStore(createPinia())
  const created = await gateway.createTicket({ orderId: 'DEMO-003', question: '發票' })
  if (!created.ok) throw Error(created.error.message)
  store.apply(created.data)
  const advice = await gateway.suggestReply(created.data.id)
  if (!advice.ok) throw Error(advice.error.message)
  store.apply(advice.data.ticket)
  const completed = await gateway.resolveTicket(created.data.id, '人工處理')
  if (!completed.ok) throw Error(completed.error.message)
  store.apply(completed.data)
  store.apply(advice.data.ticket)
  expect(store.tickets).toEqual([completed.data])
})
