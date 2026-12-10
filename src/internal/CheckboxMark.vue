<script setup lang="ts">
/**
 * The painted box of a checkbox. Both marks are stroked paths on one 10 by 8
 * grid, so they swap without the box shifting. Both stay drawn and cross
 * over in place on opacity and a transform, because Tailwind's scale-* sets
 * the separate scale property, which a transition on transform never moves.
 */
import { computed } from 'vue';
import { CHOICE_MARK, checkboxBox, type ChoiceSize } from './choice';

const props = defineProps<{ size: ChoiceSize; checked: boolean; indeterminate: boolean }>();

const MARK = 'origin-center transition-[opacity,transform]';

const marks = computed(() => [
  { d: CHOICE_MARK.check, shown: props.checked && !props.indeterminate },
  { d: CHOICE_MARK.mixed, shown: props.indeterminate },
]);
</script>

<template>
  <span :class="[checkboxBox(size, checked, indeterminate), 'mt-0.5']">
    <svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden="true">
      <path
        v-for="mark in marks"
        :key="mark.d"
        :d="mark.d"
        :class="[MARK, mark.shown ? 'opacity-100 transform-none' : 'opacity-0 transform-[scale(0.5)]']"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </span>
</template>
