<script setup lang="ts">
import type { ListState, Ticket } from '../../shared/contracts'
import TicketsPanel from '../features/tickets/TicketsPanel.vue'
import RepliesPanel from '../features/replies/RepliesPanel.vue'
import ReviewPanel from '../features/review/ReviewPanel.vue'
import { useTicketsStore } from '../stores/tickets'

const store = useTicketsStore()
const { $gateway } = useNuxtApp()
const listState = ref<ListState>({ status: 'loading' })
const detail = ref<HTMLElement>()
const statuses = { pending: '待處理', drafted: '待審核', needs_review: '需人工處理', resolved: '已完成' }
const timeFormat = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
})

let loading = false
async function loadList() {
  if (loading) return
  loading = true
  listState.value = { status: 'loading' }
  const result = await $gateway.listTickets()
  loading = false
  if (!result.ok) {
    listState.value = { status: 'error', error: result.error }
    return
  }
  store.tickets = result.data
  if (!store.selected) store.selectedId = null
  listState.value = { status: result.data.length ? 'success' : 'empty' }
}
async function select(id: string) {
  store.selectedId = id
  await nextTick()
  detail.value?.focus()
}
function created(ticket: Ticket) {
  store.apply(ticket)
  listState.value = { status: 'success' }
  void select(ticket.id)
}
function backToList() {
  document.getElementById('ticket-list')?.focus()
}
onMounted(loadList)
</script>

<template>
  <div>
    <header class="mb-7">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">案件工作台</h1>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-2.5 py-1 text-xs font-medium text-teal-900">
          <span class="size-1.5 rounded-full bg-teal-600" />模擬環境
        </span>
      </div>
      <p class="mt-2 text-sm leading-6 text-slate-600">請使用虛構資料。重新整理會清空案件，完成後不會送出訊息。</p>
    </header>
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(305px,34%)_minmax(0,1fr)]">
      <TicketsPanel
        :tickets="store.tickets"
        :selected-id="store.selectedId"
        :list-state="listState"
        :gateway="$gateway"
        @retry-list="loadList"
        @created="created"
        @selected="select"
      />
      <div v-if="store.selected" class="min-w-0 space-y-4">
        <section class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div class="flex flex-wrap items-center gap-2 text-sm">
            <h2 ref="detail" tabindex="-1" class="scroll-mt-6 rounded font-semibold focus-visible:outline-teal-700">
              案件 {{ store.selected.id }}
            </h2>
            <span class="rounded bg-slate-100 px-2 py-1 text-xs font-medium" role="status">{{ statuses[store.selected.status] }}</span>
            <button type="button" class="ml-auto text-teal-700 underline-offset-4 hover:underline" @click="backToList">回案件清單</button>
          </div>
          <p class="mt-3 text-xs text-slate-500">
            {{ store.selected.orderId }} · {{ timeFormat.format(new Date(store.selected.createdAt)) }} 建立
          </p>
          <p class="mt-3 whitespace-pre-wrap text-lg leading-relaxed [overflow-wrap:anywhere]">{{ store.selected.question }}</p>
        </section>
        <RepliesPanel :ticket="store.selected" :gateway="$gateway" @suggested="store.apply($event.ticket)" />
        <ReviewPanel :ticket="store.selected" :gateway="$gateway" @resolved="store.apply" @conflict="loadList" />
      </div>
      <SharedEmptyDetail v-else />
    </div>
  </div>
</template>
