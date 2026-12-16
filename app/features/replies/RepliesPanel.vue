<script setup lang="ts">
import type { RepliesEvents, RepliesProps } from '../../../shared/contracts'
import { useReplies } from './useReplies'

const props = defineProps<RepliesProps>()
const emit = defineEmits<RepliesEvents>()
const { current, request } = useReplies(props, value => emit('suggested', value))
</script>

<template>
  <section
    aria-labelledby="replies-title"
    class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
  >
    <h2 id="replies-title" class="flex items-center gap-2 font-semibold">
      <UIcon name="i-lucide-sparkles" class="size-5 text-teal-700" />
      模擬 AI 回覆
    </h2>

    <div class="mt-4 text-sm leading-6" aria-live="polite">
      <div v-if="current?.status === 'loading' && ticket.status !== 'resolved'" role="status" class="flex items-center gap-2 text-teal-800">
        <UIcon name="i-lucide-loader-circle" class="size-4 motion-safe:animate-spin" />
        正在核對訂單與政策…
      </div>
      <div v-else-if="current?.status === 'error' && ticket.status !== 'resolved'" role="alert" class="rounded-xl bg-rose-50 p-4 text-rose-900">
        <p>{{ current.error.message }}</p>
        <button
          v-if="current.error.retryable"
          type="button"
          class="mt-2 rounded font-semibold underline underline-offset-4 focus-visible:outline-2"
          @click="request"
        >
          重新嘗試
        </button>
      </div>
      <template v-else-if="ticket.status === 'pending'">
        <p class="text-slate-600">根據訂單狀態與店家政策產生草稿，供客服核對。</p>
        <button
          type="button"
          class="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-teal-700 px-4 font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          @click="request"
        >
          <UIcon name="i-lucide-wand-sparkles" class="size-4" />
          產生建議
        </button>
      </template>
      <div v-else-if="ticket.draft?.recommendation === 'review'" class="rounded-xl bg-amber-50 p-4 text-amber-950">
        <p class="font-semibold">{{ ticket.status === 'resolved' ? '本案由客服撰寫' : '資料不足，請人工撰寫' }}</p>
        <p>沒有可核對的政策來源，未產生回覆草稿。</p>
      </div>
      <template v-else-if="current?.status === 'ready'">
        <p class="whitespace-pre-wrap rounded-xl bg-teal-50 p-4 text-teal-950 [overflow-wrap:anywhere]">{{ ticket.draft?.text }}</p>
        <h3 class="mt-5 flex items-center gap-2 font-semibold">
          <UIcon name="i-lucide-book-open" class="size-4 text-teal-700" />
          政策來源
        </h3>
        <div v-for="policy in current.policies" :key="policy.id" class="mt-3 border-l-2 border-teal-200 pl-3 [overflow-wrap:anywhere]">
          <p class="font-medium">{{ policy.title }} <span class="ml-1 font-mono text-xs text-teal-800">{{ policy.id }}</span></p>
          <p class="text-slate-600">{{ policy.body }}</p>
        </div>
      </template>
      <p v-else class="text-slate-600">未保留政策內文。案件引用 {{ ticket.draft?.sourcePolicyIds.join('、') }}</p>
    </div>
  </section>
</template>
