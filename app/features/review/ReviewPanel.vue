<script setup lang="ts">
import type { ReviewEvents, ReviewProps } from '../../../shared/contracts'

defineProps<ReviewProps>()
defineEmits<ReviewEvents>()
</script>

<template>
  <section><h2>人工審核</h2></section>
</template>
