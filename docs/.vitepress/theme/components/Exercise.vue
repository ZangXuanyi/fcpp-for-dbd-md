<script setup lang="ts">
import { computed, ref, useId, useSlots } from 'vue'

withDefaults(defineProps<{
  title?: string
  id?: string
  label?: string
}>(), {
  title: '练习',
  label: '显示答案',
})

const slots = useSlots()
const hasAnswer = computed(() => Boolean(slots.answer))
const open = ref(false)
const answerId = `exercise-answer-${useId()}`
</script>

<template>
  <section :id="id" class="fai-exercise">
    <p class="fai-exercise__title">{{ title }}</p>
    <div class="fai-exercise__body">
      <slot />
    </div>
    <template v-if="hasAnswer">
      <button
        class="fai-exercise__toggle"
        type="button"
        :aria-expanded="open"
        :aria-controls="answerId"
        @click="open = !open"
      >
        <span class="fai-exercise__toggle-mark" aria-hidden="true">{{ open ? '−' : '+' }}</span>
        {{ open ? '隐藏答案' : label }}
      </button>
      <div v-if="open" :id="answerId" class="fai-exercise__answer">
        <slot name="answer" />
      </div>
    </template>
  </section>
</template>
