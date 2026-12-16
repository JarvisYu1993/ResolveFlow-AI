import { nextTick, shallowReactive } from 'vue'
import { expect, it, vi } from 'vitest'
import type { RepliesProps, Result, Suggestion, Ticket } from '../../shared/contracts'
import { useReplies } from '../../app/features/replies/useReplies'

const pending: Ticket = {
  id: 'T-0001', question: '包裹？', orderId: 'DEMO-001', createdAt: '2026-12-01T00:00:00Z', status: 'pending',
}
const suggestion: Suggestion = {
  ticket: {
    ...pending, status: 'drafted',
    draft: { recommendation: 'ready_for_review', text: '已出貨', sourcePolicyIds: ['P-SHIP'] },
  },
  policies: [{ id: 'P-SHIP', title: '物流', body: '送達時間仍待確認' }],
}

function setup(ticket = pending) {
  const suggestReply = vi.fn<RepliesProps['gateway']['suggestReply']>().mockResolvedValue({ ok: true, data: suggestion })
  const props = shallowReactive({ ticket, gateway: { suggestReply } })
  const emit = vi.fn()
  return { ...useReplies(props, emit), props, emit, suggestReply }
}

it('generates on demand and ignores repeated clicks', async () => {
  const { request, current, suggestReply, emit } = setup()
  expect(suggestReply).not.toHaveBeenCalled()
  await Promise.all([request(), request()])
  expect(suggestReply).toHaveBeenCalledTimes(1)
  expect(current.value).toEqual({ status: 'ready', policies: suggestion.policies })
  expect(emit).toHaveBeenCalledWith(suggestion)
})

it('supports manual review and rejects a missing citation', async () => {
  const manual = setup()
  manual.suggestReply.mockResolvedValueOnce({
    ok: true, data: {
      ticket: { ...pending, status: 'needs_review', draft: { text: '', recommendation: 'review', sourcePolicyIds: [] } },
      policies: [],
    },
  })
  await manual.request()
  expect(manual.emit).toHaveBeenCalledWith(expect.objectContaining({ policies: [] }))
  const invalid = setup()
  invalid.suggestReply.mockResolvedValueOnce({ ok: true, data: { ...suggestion, policies: [] } })
  await invalid.request()
  expect(invalid.current.value).toMatchObject({ status: 'error', error: { code: 'VALIDATION' } })
  expect(invalid.emit).not.toHaveBeenCalled()
})

it('retries a 503 and emits only on success', async () => {
  const { suggestReply, request, emit, current } = setup()
  suggestReply.mockResolvedValueOnce({ ok: false, error: { code: 'UNAVAILABLE', message: '暫時失敗', retryable: true } })
  await request()
  expect(current.value).toMatchObject({ status: 'error', error: { retryable: true } })
  expect(emit).not.toHaveBeenCalled()
  await request()
  expect(emit).toHaveBeenCalledTimes(1)
})

it('isolates late responses and caches sources after switching tickets', async () => {
  const { props, suggestReply, request, current, emit } = setup()
  let finish!: (result: Result<Suggestion>) => void
  suggestReply.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  const loading = request()
  props.ticket = { ...pending, id: 'T-0002' }
  await nextTick()
  finish({ ok: true, data: suggestion })
  await loading
  expect(emit).toHaveBeenCalledWith(suggestion)
  expect(current.value).toBeUndefined()
  props.ticket = suggestion.ticket
  await nextTick()
  expect(current.value?.status).toBe('ready')
  expect(suggestReply).toHaveBeenCalledTimes(1)
})

it('restores existing citations without re-emitting the draft', async () => {
  const { current, emit } = setup(suggestion.ticket)
  await nextTick()
  expect(current.value?.status).toBe('ready')
  expect(emit).not.toHaveBeenCalled()
})
