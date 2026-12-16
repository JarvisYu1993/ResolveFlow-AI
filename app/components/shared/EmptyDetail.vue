<template>
  <section class="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center lg:min-h-[540px]">
    <div aria-hidden="true" class="relative mb-7 grid size-32 place-items-center rounded-full bg-teal-50">
      <div class="absolute h-20 w-16 -translate-x-3 -rotate-12 rounded-lg border border-teal-200 bg-teal-100" />
      <div class="relative h-20 w-16 rotate-6 space-y-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <UIcon name="i-lucide-package" class="block size-5 text-teal-700" />
        <div class="h-1 rounded bg-slate-200" />
        <div class="h-1 w-6 rounded bg-slate-200" />
      </div>
      <UIcon name="i-lucide-message-square-text" class="absolute right-1 bottom-2 size-11 rounded-2xl bg-teal-700 p-2.5 text-white shadow-sm" />
      <UIcon name="i-lucide-sparkles" class="absolute top-1 right-2 size-5 text-teal-600" />
    </div>
    <h2 class="text-xl font-semibold">尚未選取案件</h2>
    <p class="mt-3 max-w-xs text-sm leading-6 text-slate-600">選擇物流、取消或退貨範例，建立案件後即可核對政策並編輯回覆。</p>
  </section>
</template>
