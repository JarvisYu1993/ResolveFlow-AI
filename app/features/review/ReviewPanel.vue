<script setup lang="ts">
import type { ReviewEvents, ReviewProps } from '../../../shared/contracts'
import { useReview } from './useReview'

const props = defineProps<ReviewProps>()
const emit = defineEmits<ReviewEvents>()
const { confirmed, error, invalid, length, ready, saving, submit, text }
  = useReview(props, ticket => emit('resolved', ticket), id => emit('conflict', id))

const taipeiTime = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei', dateStyle: 'short', timeStyle: 'medium', hour12: false,
})
</script>

<template>
  <section
    v-if="ticket.status !== 'pending'"
    aria-labelledby="review-heading"
    class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
  >
    <div v-if="ticket.status === 'resolved'" role="status">
      <h2 id="review-heading" class="flex items-center gap-2 font-semibold text-teal-800">
        <UIcon name="i-lucide-circle-check" class="size-5" />
        案件已完成
      </h2>
      <p class="mt-2 text-sm text-slate-600">
        <time v-if="ticket.resolvedAt" :datetime="ticket.resolvedAt">{{ taipeiTime.format(new Date(ticket.resolvedAt)) }}（台北時間）</time>
      </p>
      <h3 class="mt-5 text-sm font-medium">最終回覆</h3>
      <p class="mt-2 whitespace-pre-wrap rounded-xl bg-teal-50 p-4 text-sm leading-6 [overflow-wrap:anywhere]">{{ ticket.resolution }}</p>
      <p class="mt-3 text-xs text-slate-600">僅記錄於本機，未傳送給顧客。</p>
    </div>
    <form v-else :key="ticket.id" :aria-busy="saving" @submit.prevent="submit">
      <h2 id="review-heading" class="flex items-center gap-2 font-semibold">
        <UIcon name="i-lucide-clipboard-check" class="size-5 text-teal-700" />
        人工審核
      </h2>
      <div class="mb-2 mt-5 flex items-center justify-between">
        <label for="review-text" class="text-sm font-medium">最終回覆</label>
        <span class="text-xs tabular-nums text-slate-600">{{ length }} / 1000 字</span>
      </div>
      <textarea
        id="review-text"
        v-model="text"
        :disabled="saving"
        :aria-invalid="invalid"
        aria-describedby="review-hint"
        placeholder="請依據已確認的資訊撰寫回覆"
        rows="4"
        class="block w-full resize-y rounded-xl border border-slate-300 p-3 text-base leading-6 focus:border-teal-700 focus:ring-2 focus:ring-teal-100 focus:outline-none disabled:bg-slate-50 sm:text-sm"
      />
      <p id="review-hint" aria-live="polite" class="mt-2 text-xs" :class="invalid ? 'text-amber-800' : 'text-slate-600'">
        {{ !length ? '請輸入回覆，不能只有空白。' : invalid ? '回覆不得超過 1000 字。' : '僅記錄於本機，不會傳送給顧客。' }}
      </p>
      <p v-if="error" role="alert" class="mt-3 text-sm text-red-700">{{ error.message }}</p>
      <div class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label class="flex min-h-11 items-center gap-2 text-sm">
          <input v-model="confirmed" type="checkbox" :disabled="saving || invalid" class="size-4 accent-teal-700">
          已核對內容
        </label>
        <button
          type="submit"
          :disabled="!ready"
          class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600"
        >
          <UIcon v-if="saving" name="i-lucide-loader-circle" class="size-4 animate-spin" />
          <UIcon v-else name="i-lucide-check" class="size-4" />
          {{ saving ? '記錄中…' : error?.retryable ? '重試完成' : '確認完成' }}
        </button>
      </div>
    </form>
  </section>
</template>
