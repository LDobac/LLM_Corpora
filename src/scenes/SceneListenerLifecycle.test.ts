import { describe, expect, it } from 'vitest';
import { SceneListenerLifecycle } from './SceneListenerLifecycle';

class TestEmitter<T> {
  private readonly listeners = new Set<(value: T) => void>();

  on(listener: (value: T) => void): void {
    this.listeners.add(listener);
  }

  off(listener: (value: T) => void): void {
    this.listeners.delete(listener);
  }

  emit(value: T): void {
    for (const listener of this.listeners) listener(value);
  }
}

describe('SceneListenerLifecycle', () => {
  it('removes an external scene listener on shutdown and does not accumulate it after restart', () => {
    const emitter = new TestEmitter<string>();
    const lifecycle = new SceneListenerLifecycle();
    const received: string[] = [];
    const handler = (value: string) => received.push(value);

    lifecycle.bind(
      () => emitter.on(handler),
      () => emitter.off(handler),
    );
    emitter.emit('first run');
    lifecycle.dispose();
    emitter.emit('after shutdown');

    lifecycle.bind(
      () => emitter.on(handler),
      () => emitter.off(handler),
    );
    emitter.emit('second run');

    expect(received).toEqual(['first run', 'second run']);
  });

  it('makes repeated shutdown cleanup safe', () => {
    const lifecycle = new SceneListenerLifecycle();
    let unsubscribeCount = 0;

    lifecycle.bind(() => undefined, () => { unsubscribeCount += 1; });
    lifecycle.dispose();
    lifecycle.dispose();

    expect(unsubscribeCount).toBe(1);
  });
});
