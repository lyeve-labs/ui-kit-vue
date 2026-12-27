// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive } from 'vue';
import Button from '../src/components/Button.vue';

const mounted: (() => void)[] = [];

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount();
});

function mount(props: Record<string, unknown>) {
  const container = document.createElement('div');
  document.body.append(container);
  const app = createApp({ render: () => h(Button, props, () => 'Save') });
  app.mount(container);
  mounted.push(() => {
    app.unmount();
    container.remove();
  });
  return container.querySelector('button')!;
}

describe('Button', () => {
  it.each(['onClickOnce', 'onClickCapture', 'onClickCaptureOnce'])('runs no %s listener while loading', (key) => {
    const handler = vi.fn();
    mount({ loading: true, [key]: handler }).click();
    expect(handler).not.toHaveBeenCalled();
  });

  it.each(['onClick', 'onClickOnce', 'onClickCapture'])('runs a %s listener once the button is not loading', (key) => {
    const handler = vi.fn();
    mount({ [key]: handler }).click();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('keeps a once listener for the first press it accepts', async () => {
    const handler = vi.fn();
    const props = reactive({ loading: true, onClickOnce: handler });
    const button = mount(props);
    button.click();
    props.loading = false;
    await nextTick();
    button.click();
    button.click();
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
