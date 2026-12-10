<script setup lang="ts">
/**
 * The outcome of a submit, under the form. A failure takes role="alert" and
 * interrupts, and a confirmation waits for a pause. The glyph says the tone
 * in a shape as well as a color.
 */
import { onBeforeUnmount, onMounted, ref, useId } from 'vue';
import ToneGlyph from '../internal/ToneGlyph.vue';

/** The two outcomes a submit has. Anything else is a hint, not a result. */
type Tone = 'danger' | 'success';

defineOptions({ inheritAttrs: false });

withDefaults(defineProps<{ tone?: Tone }>(), { tone: 'danger' });

const tones: Record<Tone, string> = {
  danger: 'text-danger',
  success: 'text-success',
};

// A live region that arrives with its text already inside is not a change, so
// nothing is read out. In the browser the text goes in two frames after the
// region, because Firefox builds its accessibility tree after the first
// frame's callbacks. The server renders it at once, so a page delivered
// without script still carries the outcome. A region the server drew keeps
// its text as the page hydrates, because emptying it would make it vanish and
// come back two frames later. Hydration reuses the server's id, so finding it
// in data-fill before the component has drawn means the server drew it.
const region = useId();
const filled = ref(
  typeof window === 'undefined' ||
    Array.from(document.querySelectorAll('[data-fill]')).some((el) => el.getAttribute('data-fill') === region),
);
let frame = 0;

onMounted(() => {
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => (filled.value = true));
  });
});

onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <!-- The region is the row the page lays out, so it opens and closes on its
       height through the grid and the min-h-0 track inside it. Only the text
       waits the two frames, so the text arriving is what a reader hears. -->
  <div
    :class="['grid text-sm', tones[tone], $attrs.class]"
    :data-fill="region"
    :role="tone === 'danger' ? 'alert' : undefined"
    :aria-live="tone === 'danger' ? 'assertive' : 'polite'"
    :aria-atomic="tone === 'danger' ? undefined : 'true'"
  >
    <div class="min-h-0">
      <div class="flex items-start gap-2">
        <ToneGlyph :tone="tone" />
        <p class="min-w-0 flex-1"><slot v-if="filled" /></p>
      </div>
    </div>
  </div>
</template>
