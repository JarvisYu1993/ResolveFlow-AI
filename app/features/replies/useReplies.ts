import { computed, shallowReactive, watch } from 'vue'
import type { AppError, Policy, RepliesProps, Suggestion } from '../../../shared/contracts'
import { suggestionSchema } from '../../../shared/contracts'

type Entry =
  | { status: 'loading' }
  | { status: 'error', error: AppError }
  | { status: 'ready', policies: Policy[] }

export function useReplies(props: RepliesProps, suggested: (value: Suggestion) => void) {
  // Only cache presentation state. The parent owns the draft and ticket status.
  const entries = shallowReactive(new Map<string, Entry>())
  const current = computed(() => entries.get(props.ticket.id))

  async function request() {
    const { id, status, orderId, question } = props.ticket
    const previous = entries.get(id)
    if (status === 'resolved' || (previous && previous.status !== 'error')) return
    entries.set(id, { status: 'loading' })
    const result = await props.gateway.suggestReply(id)
    if (!result.ok) {
      entries.set(id, { status: 'error', error: result.error })
      return
    }
    const parsed = suggestionSchema.safeParse(result.data)
    const ticket = parsed.data?.ticket
    if (!parsed.success || ticket?.id !== id || ticket.orderId !== orderId || ticket.question !== question) {
      entries.set(id, {
        status: 'error',
        error: { code: 'VALIDATION', message: '案件或政策來源不符，無法顯示建議。', retryable: false },
      })
      return
    }
    entries.set(id, { status: 'ready', policies: parsed.data.policies })
    // A late response still belongs to the original ID. Recovery reads must never overwrite edits.
    if (status === 'pending') suggested(parsed.data)
  }

  watch(() => props.ticket.id, (id) => {
    if (props.ticket.status === 'drafted' && !entries.has(id)) void request()
  }, { immediate: true })

  return { current, request }
}
