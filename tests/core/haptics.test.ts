import { afterEach, expect, test, vi } from 'vitest';
import { tap } from '../../src/core/haptics';

afterEach(() => vi.unstubAllGlobals());

test('a softer vibration preserves the time between a pair of knocks', () => {
  const vibrate = vi.fn();
  vi.stubGlobal('navigator', { vibrate });
  tap({ device: 'touch', vibration: .5 }, [20, 32, 48]);
  expect(vibrate).toHaveBeenCalledWith([10, 42, 24]);
  tap({ device: 'touch', vibration: 0 }, [20, 32, 48]);
  tap({ device: 'touch', blocked: true }, [40]);
  tap({ device: 'desktop' }, [40]);
  vi.stubGlobal('document', { hidden: true });
  tap({ device: 'touch' }, [40]);
  expect(vibrate).toHaveBeenCalledOnce();
});

test('a missing or disabled vibration API never breaks play', () => {
  vi.stubGlobal('navigator', {});
  tap({ device: 'touch' }, [20]);
  vi.stubGlobal('navigator', { vibrate() { throw new Error('disabled'); } });
  tap({ device: 'touch' }, [20]);
});
