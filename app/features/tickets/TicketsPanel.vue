<script setup lang="ts">
import type { TicketsEvents, TicketsProps } from '../../../shared/contracts'

defineProps<TicketsProps>()
const emit = defineEmits<TicketsEvents>()
</script>

<template>
  <section class="rounded-2xl border border-slate-200 bg-white">
    <div class="flex items-center justify-between border-b border-slate-100 p-5">
      <h2 class="font-semibold">客服案件</h2>
      <UBadge color="neutral" variant="subtle">{{ tickets.length }} 件</UBadge>
    </div>
    <div role="status" class="flex flex-col items-center gap-3 px-4 py-12 text-sm text-slate-600">
      <template v-if="listState.status === 'error'">
        <span>{{ listState.error.message }}</span>
        <UButton color="neutral" variant="outline" @click="emit('retryList')">重新載入</UButton>
      </template>
      <template v-else-if="listState.status === 'loading'">正在載入案件…</template>
      <template v-else>
        <UIcon name="i-lucide-inbox" class="size-7 text-slate-400" />
        {{ tickets.length ? '案件列表預覽' : '目前沒有案件' }}
      </template>
    </div>
  </section>
</template>
