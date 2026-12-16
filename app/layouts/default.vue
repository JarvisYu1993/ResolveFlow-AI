<template>
  <div class="min-h-screen lg:grid lg:grid-cols-[212px_1fr]">
    <aside class="flex flex-col bg-[#122839] px-5 py-5 text-white lg:min-h-screen lg:py-8">
      <div class="flex items-center gap-2 text-lg font-semibold">
        <UIcon name="i-lucide-layers" class="size-7 text-teal-300" />
        ResolveFlow <span class="text-teal-300">AI</span>
      </div>
      <div class="mt-12 hidden rounded-lg bg-teal-300/12 px-3 py-3 text-sm text-teal-200 lg:flex lg:items-center lg:gap-3">
        <UIcon name="i-lucide-panels-top-left" class="size-5" />
        案件工作台
      </div>
      <p class="mt-auto hidden text-xs text-slate-300 lg:block">電商售後營運助理</p>
    </aside>
    <main class="mx-auto w-full max-w-7xl px-5 py-8 sm:px-9 lg:py-12">
      <slot />
    </main>
  </div>
</template>
