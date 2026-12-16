<script setup lang="ts">
import type { TicketsEvents, TicketsProps } from '../../../shared/contracts'
import { useTickets } from './useTickets'

const props = defineProps<TicketsProps>()
const emit = defineEmits<TicketsEvents>()
const { orderId, question, errors, creationError, creating, create, order, lookupError, lookingUp, lookup } = useTickets(props.gateway)
const orderField = ref<HTMLInputElement>()
const questionField = ref<HTMLTextAreaElement>()
const selectedOrder = computed(() => props.tickets.find(ticket => ticket.id === props.selectedId)?.orderId)
const blocked = computed(() => creating.value || ['loading', 'error'].includes(props.listState.status))
const examples = [
  { id: 'DEMO-001', label: '物流', text: '我的包裹在哪' },
  { id: 'DEMO-002', label: '取消', text: '我想取消訂單' },
  { id: 'DEMO-003', label: '退貨', text: '如何申請退貨？' },
]
const statuses = {
  pending: ['待處理', 'bg-slate-100 text-slate-700'],
  drafted: ['待審核', 'bg-blue-50 text-blue-800'],
  needs_review: ['需人工處理', 'bg-amber-50 text-amber-800'],
  resolved: ['已完成', 'bg-teal-50 text-teal-800'],
} as const

watch(selectedOrder, id => lookup(id), { immediate: true })

function fill(example: typeof examples[number]) {
  orderId.value = example.id
  question.value = example.text
  errors.value = {}
  creationError.value = undefined
  questionField.value?.focus()
}

async function submit() {
  if (blocked.value) return
  const ticket = await create()
  if (ticket) emit('created', ticket)
  else if (errors.value.orderId) orderField.value?.focus()
  else if (errors.value.question) questionField.value?.focus()
}
</script>

<template>
  <div class="min-w-0 space-y-4 text-sm">
    <form class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5" novalidate @submit.prevent="submit">
      <h2 class="flex items-center gap-2 text-base font-semibold">
        <UIcon name="i-lucide-file-plus-2" class="size-5 text-teal-700" />新增案件
      </h2>
      <div>
        <label for="order-id" class="font-medium">訂單編號</label>
        <input
          id="order-id" ref="orderField" v-model="orderId" required autocomplete="off" placeholder="DEMO-001"
          class="field" :disabled="creating" :aria-invalid="!!errors.orderId" aria-describedby="order-error"
          @input="errors.orderId = undefined; creationError = undefined"
        >
        <p id="order-error" role="alert" class="text-xs text-red-700">{{ errors.orderId }}</p>
      </div>
      <div>
        <div class="flex items-center justify-between">
          <label for="ticket-question" class="font-medium">客服問題</label>
          <span class="text-xs text-slate-500">{{ [...question.trim()].length }} / 1000</span>
        </div>
        <textarea
          id="ticket-question" ref="questionField" v-model="question" required rows="3" placeholder="例如：我的包裹在哪"
          class="field resize-y" :disabled="creating" :aria-invalid="!!errors.question" aria-describedby="question-error"
          @input="errors.question = undefined; creationError = undefined"
        />
        <p id="question-error" role="alert" class="text-xs text-red-700">{{ errors.question }}</p>
      </div>
      <div>
        <p class="mb-2 text-xs text-slate-600">快速帶入範例</p>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="example in examples" :key="example.id" type="button" :disabled="creating"
            :title="example.text" class="rounded-lg border border-slate-200 py-1.5 text-xs text-slate-700 hover:border-teal-600 hover:bg-teal-50"
            @click="fill(example)"
          >
            <span class="block font-medium">{{ example.label }}</span>{{ example.id }}
          </button>
        </div>
      </div>
      <p v-if="creationError" role="alert" class="text-red-700">{{ creationError.message }}</p>
      <button type="submit" :disabled="blocked" class="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 py-3 font-medium text-white hover:bg-teal-800 disabled:opacity-60">
        <UIcon :name="creating ? 'i-lucide-loader-circle' : 'i-lucide-search'" :class="{ 'animate-spin': creating }" class="size-4" />
        {{ creating ? '查詢中…' : creationError?.retryable ? '重試查單與建案' : '查詢訂單並建立案件' }}
      </button>
    </form>

    <div v-if="selectedOrder" role="status" class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-teal-900">
      <span class="flex items-center gap-2 font-medium"><UIcon name="i-lucide-package" class="size-4" />{{ selectedOrder }}</span>
      <span v-if="lookingUp">查單中…</span>
      <span v-else-if="order">{{ order.shippingStatus }}</span>
      <template v-else-if="lookupError">
        <span class="text-red-700">{{ lookupError.message }}</span>
        <button class="underline" @click="lookup(selectedOrder)">重新查單</button>
      </template>
    </div>

    <section id="ticket-list" tabindex="-1" class="rounded-2xl border border-slate-200 bg-white focus-visible:outline-teal-700">
      <div class="flex items-center justify-between p-5">
        <h2 class="text-base font-semibold">客服案件</h2>
        <UBadge color="neutral" variant="subtle">{{ tickets.length }} 件</UBadge>
      </div>
      <div v-if="listState.status === 'error'" role="alert" class="space-y-2 px-5 pb-5">
        <p>{{ listState.error.message }}</p>
        <button class="text-teal-700 underline" @click="emit('retryList')">重新載入</button>
      </div>
      <div v-else-if="listState.status === 'loading' || !tickets.length" role="status" class="flex items-center justify-center gap-2 px-5 pb-6 text-slate-600">
        <UIcon name="i-lucide-inbox" class="size-5" />
        {{ listState.status === 'loading' ? '正在載入案件…' : '目前沒有案件' }}
      </div>
      <ul v-else class="max-h-80 overflow-auto rounded-b-2xl">
        <li v-for="ticket in tickets" :key="ticket.id" class="border-t border-slate-100">
          <button
            type="button" :aria-current="ticket.id === selectedId" :disabled="creating"
            class="w-full px-5 py-3 text-left hover:bg-slate-50 focus-visible:-outline-offset-2 aria-current:bg-teal-50"
            @click="emit('selected', ticket.id)"
          >
            <span class="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span class="font-medium">{{ ticket.orderId }} · {{ ticket.id }}</span>
              <span :class="statuses[ticket.status][1]" class="rounded px-2 py-1">{{ statuses[ticket.status][0] }}</span>
            </span>
            <span class="mt-1 block truncate">{{ ticket.question }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.field {
  display: block;
  width: 100%;
  margin: 0.4rem 0 0.25rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.6rem 0.75rem;
  font-size: 1rem;
}
.field[aria-invalid=true] { border-color: #b91c1c; }
.field:focus-visible, button:focus-visible { outline: 2px solid #0f766e; }
button:enabled { cursor: pointer; }
</style>
