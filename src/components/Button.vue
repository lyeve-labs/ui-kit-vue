<script setup lang="ts">
/**
 * A button, or a link drawn as one when it has an `href`. Attributes the
 * component does not name land on whichever element renders.
 */
import { computed, useAttrs } from 'vue';
import Spinner from '../internal/Spinner.vue';
import { safeHref } from '../internal/href';
import { TOUCH_GROW } from '../internal/touch';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' | 'violet';
type Size = 'sm' | 'md' | 'lg' | 'icon';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    variant?: Variant;
    size?: Size;
    disabled?: boolean;
    loading?: boolean;
    type?: 'button' | 'submit' | 'reset';
    href?: string;
    full?: boolean;
  }>(),
  { variant: 'primary', size: 'md', type: 'button' },
);

const attrs = useAttrs();

/** A filled button draws an outline in forced colors, where its fill is replaced by the canvas. */
const FILLED_EDGE =
  'forced-colors:outline-solid forced-colors:outline-1 forced-colors:-outline-offset-1 ' +
  'forced-colors:outline-[color:ButtonText] forced-colors:disabled:outline-[color:GrayText] ' +
  'forced-colors:aria-disabled:outline-[color:GrayText]';

// A button that refuses the press, disabled or loading, answers neither the
// pointer nor a held press, so every hover and pressed step waits for both
// not-disabled and not-aria-disabled. A ghost button that toggles something
// carries aria-pressed, and its border then carries the state.
const variants: Record<Variant, string> = {
  primary:
    'bg-brand bg-lift bg-origin-border text-ink border border-transparent not-disabled:not-aria-disabled:hover:bg-brand-light ' +
    `not-disabled:not-aria-disabled:active:bg-brand-deep inset-shadow-bevel shadow-raised ${FILLED_EDGE}`,
  violet: `bg-violet text-ink not-disabled:not-aria-disabled:hover:brightness-110 not-disabled:not-aria-disabled:active:brightness-90 border border-transparent inset-shadow-bevel shadow-raised ${FILLED_EDGE}`,
  secondary:
    'bg-surface-2 text-fg border border-line not-disabled:not-aria-disabled:hover:bg-line not-disabled:not-aria-disabled:active:bg-line-strong/30 inset-shadow-highlight shadow-raised',
  danger: `bg-danger text-ink not-disabled:not-aria-disabled:hover:brightness-110 not-disabled:not-aria-disabled:active:brightness-90 border border-transparent inset-shadow-bevel shadow-raised ${FILLED_EDGE}`,
  ghost:
    'text-muted border border-transparent not-disabled:not-aria-disabled:hover:bg-surface-2 not-disabled:not-aria-disabled:hover:text-fg not-disabled:not-aria-disabled:active:bg-line not-disabled:not-aria-disabled:active:text-fg ' +
    'aria-pressed:border-line-strong aria-pressed:bg-surface-2 aria-pressed:text-fg',
  outline:
    'border border-line text-fg not-disabled:not-aria-disabled:hover:border-brand not-disabled:not-aria-disabled:hover:text-brand not-disabled:not-aria-disabled:active:bg-brand/10',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm gap-1.5 rounded-md',
  md: 'px-4 py-2 text-sm gap-2 rounded-lg',
  lg: 'px-5 py-2.5 text-base gap-2 rounded-lg',
  icon: 'p-1.75 rounded-lg',
};

const spinnerSize = computed(() => (props.size === 'lg' ? 16 : 14));

// A loading button stays enabled and is marked aria-disabled, so it draws the
// way a disabled one does. Forced colors do nothing for aria-disabled, so the
// label and the border take GrayText there.
const cls = computed(
  () =>
    `inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors ` +
    `disabled:opacity-50 disabled:cursor-not-allowed aria-disabled:opacity-50 ` +
    `aria-disabled:cursor-not-allowed forced-colors:aria-disabled:text-[color:GrayText] ` +
    `forced-colors:aria-disabled:border-[color:GrayText] select-none ${TOUCH_GROW} ` +
    `${props.full ? 'w-full' : ''} ${variants[props.variant]} ${sizes[props.size]}`,
);

const resolvedHref = computed(() => safeHref(props.href));

// Loading is not disabled. A browser moves focus off a control that turns
// disabled or loses its href, so a loading control keeps both and refuses the
// click instead. An anchor has no `disabled`, so a disabled link drops its
// href, which takes it out of the tab order.
const inert = computed(() => props.disabled || props.loading);

// Every click listener goes through the guard, whatever its modifiers:
// `@click.once` and `@click.capture` arrive as their own keys and would
// otherwise bind to the element and run on a refused press. A once listener
// is spent on the first press the button accepts, not on one it refuses.
const CLICK = /^onClick(?:Once|Capture|Passive)*$/;
const spent = new Set<string>();

type Handler = (e: MouseEvent) => void;

const rest = computed(() => {
  const others: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') continue;
    if (!CLICK.test(key)) {
      others[key] = value;
      continue;
    }
    const once = key.includes('Once');
    const handlers = [value].flat() as (Handler | undefined)[];
    const guarded = (e: MouseEvent) => {
      if (inert.value || spent.has(key)) return;
      if (once) spent.add(key);
      for (const h of handlers) h?.(e);
    };
    const bound = key.replace('Once', '');
    others[bound] = [others[bound] ?? []].flat().concat(guarded);
  }
  return others;
});

function refuse(e: MouseEvent) {
  if (inert.value) e.preventDefault();
}
</script>

<template>
  <!-- The spinner draws over the label, which keeps its box and fades, so a
       button that starts loading keeps its width and height. -->
  <a
    v-if="href"
    :href="disabled ? undefined : resolvedHref"
    :class="[cls, inert ? 'pointer-events-none opacity-50' : '', $attrs.class]"
    :aria-disabled="inert ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    :tabindex="disabled ? -1 : undefined"
    v-bind="rest"
    @click="refuse"
  >
    <span class="grid min-w-0 grow grid-cols-[minmax(0,1fr)] gap-[inherit] [justify-content:inherit]">
      <span
        :class="[
          '[grid-area:1/1] inline-flex min-w-0 items-center gap-[inherit] [justify-content:inherit] transition-opacity',
          loading ? 'opacity-0' : '',
        ]"
      ><slot /></span>
      <span v-if="loading" class="[grid-area:1/1] grid place-items-center"><Spinner :size="spinnerSize" /></span>
    </span>
  </a>
  <button
    v-else
    :type="type"
    :disabled="disabled"
    :aria-disabled="loading ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    :class="[cls, $attrs.class]"
    v-bind="rest"
    @click="refuse"
  >
    <span class="grid min-w-0 grow grid-cols-[minmax(0,1fr)] gap-[inherit] [justify-content:inherit]">
      <span
        :class="[
          '[grid-area:1/1] inline-flex min-w-0 items-center gap-[inherit] [justify-content:inherit] transition-opacity',
          loading ? 'opacity-0' : '',
        ]"
      ><slot /></span>
      <span v-if="loading" class="[grid-area:1/1] grid place-items-center"><Spinner :size="spinnerSize" /></span>
    </span>
  </button>
</template>
