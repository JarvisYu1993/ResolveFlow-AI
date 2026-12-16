import { computed, reactive, ref, watch } from 'vue'
import { replySchema, type AppError, type ReviewProps, type Ticket } from '../../../shared/contracts'

export function useReview(props: ReviewProps, resolved: (ticket: Ticket) => void, conflict: (id: string) => void) {
  const edits = reactive(new Map<string, string>())
  const errors = reactive(new Map<string, AppError>())
  const requests = reactive(new Set<string>())
  const confirmed = ref(false)
  const id = computed(() => props.ticket.id)
  const saving = computed(() => requests.has(id.value))
  const error = computed(() => errors.get(id.value))
  const text = computed({
    get: () => edits.get(id.value) ?? props.ticket.draft?.text ?? '',
    set(value: string) {
      if (saving.value) return
      errors.delete(id.value)
      edits.set(id.value, value)
    },
  })
  const length = computed(() => [...text.value.trim()].length)
  const invalid = computed(() => !replySchema.safeParse(text.value).success)
  const editable = computed(() => ['drafted', 'needs_review'].includes(props.ticket.status))
  const ready = computed(() => editable.value && confirmed.value && !invalid.value && !saving.value)

  watch([id, text, editable], () => { confirmed.value = false }, { flush: 'sync' })

  async function submit() {
    if (!ready.value) return
    // Capture the target before awaiting so a late response cannot mutate the next case.
    const target = id.value
    requests.add(target)
    errors.delete(target)
    try {
      const result = await props.gateway.resolveTicket(target, text.value.trim())
      if (result.ok) {
        if (id.value === target) confirmed.value = false
        edits.delete(target)
        resolved(result.data)
      }
      else {
        errors.set(target, result.error)
        if (result.error.code === 'CONFLICT') {
          if (id.value === target) confirmed.value = false
          conflict(target)
        }
      }
    }
    finally {
      requests.delete(target)
    }
  }

  return { confirmed, error, invalid, length, ready, saving, submit, text }
}
