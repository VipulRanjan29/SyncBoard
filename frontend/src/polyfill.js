import { Buffer } from 'buffer';

if (typeof window !== 'undefined') {
  window.global = window;
  window.process = {
    env: { NODE_DEBUG: false },
    version: '',
    nextTick: (cb) => setTimeout(cb, 0)
  };
  window.Buffer = Buffer;
}
