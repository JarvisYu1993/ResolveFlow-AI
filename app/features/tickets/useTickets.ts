import { ref } from 'vue'
import { createSchema } from '../../../shared/contracts'
import type { AppError, Order, TicketsProps } from '../../../shared/contracts'

export function useTickets(gateway: TicketsProps['gateway']) {
  const orderId = ref('')
  const question = ref('')
  const errors = ref<{ orderId?: string, question?: string }>({})
  const creationError = ref<AppError>()
  const creating = ref(false)
  const order = ref<Order>()
  const lookupError = ref<AppError>()
  const lookingUp = ref(false)
  let revision = 0

  async function create() {
    if (creating.value) return
    errors.value = {}
    creationError.value = undefined
    const input = createSchema.safeParse({ orderId: orderId.value, question: question.value })
    if (!input.success) {
      for (const issue of input.error.issues) {
        if (issue.path[0] === 'orderId') errors.value.orderId = '請使用 DEMO-001 格式的訂單編號'
        if (issue.path[0] === 'question') errors.value.question = '請輸入 1 至 1000 字的客服問題'
      }
      return
    }
    creating.value = true
    try {
      const result = await gateway.createTicket(input.data)
      if (!result.ok) {
        if (result.error.code === 'NOT_FOUND') errors.value.orderId = '找不到訂單，請核對編號後再試'
        else creationError.value = result.error
        return
      }
      orderId.value = ''
      question.value = ''
      return result.data
    }
    finally {
      creating.value = false
    }
  }

  async function lookup(id?: string) {
    const request = ++revision
    order.value = undefined
    lookupError.value = undefined
    lookingUp.value = !!id
    if (!id) return
    const result = await gateway.getOrder(id)
    if (request !== revision) return
    lookingUp.value = false
    if (result.ok) order.value = result.data
    else lookupError.value = result.error
  }

  return { orderId, question, errors, creationError, creating, create, order, lookupError, lookingUp, lookup }
}
