<script setup lang="ts">
import type { ListState } from '../../shared/contracts'
import TicketsPanel from '../features/tickets/TicketsPanel.vue'
import RepliesPanel from '../features/replies/RepliesPanel.vue'
import ReviewPanel from '../features/review/ReviewPanel.vue'
import { useTicketsStore } from '../stores/tickets'

const store = useTicketsStore()
const { $gateway } = useNuxtApp()
const listState = ref<ListState>({ status: 'loading' })

async function loadList() {
  listState.value = { status: 'loading' }
  const result = await $gateway.listTickets()
  if (!result.ok) {
    listState.value = { status: 'error', error: result.error }
    return
  }
  store.tickets = result.data
  listState.value = { status: result.data.length ? 'success' : 'empty' }
}
onMounted(loadList)
</script>

<template>
  <div>
    <header>
      <div class="flex items-center gap-3">
        <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">案件工作台</h1>
        <UBadge color="neutral" variant="outline">基礎版預覽</UBadge>
      </div>
      <p class="mt-3 text-sm leading-6 text-slate-600">僅供虛構資料演示，重新整理會清空，不會送出訊息。</p>
    </header>
    <div class="mt-8 grid gap-5 lg:grid-cols-[minmax(260px,32%)_1fr]">
      <TicketsPanel
        :tickets="store.tickets"
        :selected-id="store.selectedId"
        :list-state="listState"
        :gateway="$gateway"
        @retry-list="loadList"
      />
      <div v-if="store.selected">
        <RepliesPanel :ticket="store.selected" :gateway="$gateway" />
        <ReviewPanel :ticket="store.selected" :gateway="$gateway" />
      </div>
      <SharedEmptyDetail v-else />
    </div>
  </div>
</template>
