import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safety monkeypatch for Performance.measure and mark to prevent DataCloneError in iframe sandbox
if (typeof window !== 'undefined' && window.performance) {
  if (window.performance.measure) {
    const originalMeasure = window.performance.measure;
    window.performance.measure = function (name, startOrOptions, end) {
      try {
        if (startOrOptions && typeof startOrOptions === 'object') {
          const safeOptions = { ...startOrOptions } as any;
          if ('detail' in safeOptions) {
            try {
              const detail = safeOptions.detail;
              if (detail && typeof detail === 'object') {
                const clonedSafe: any = {};
                for (const k of Object.keys(detail)) {
                  const val = detail[k];
                  if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
                    clonedSafe[k] = val;
                  }
                }
                safeOptions.detail = clonedSafe;
              } else if (typeof detail !== 'string' && typeof detail !== 'number' && typeof detail !== 'boolean') {
                delete safeOptions.detail;
              }
            } catch (err) {
              delete safeOptions.detail;
            }
          }
          return originalMeasure.call(this, name, safeOptions, end);
        }
        return originalMeasure.apply(this, arguments as any);
      } catch (e) {
        console.warn("Caught sandboxed Performance.measure clone error:", e);
        try {
          return originalMeasure.call(this, name);
        } catch (innerErr) {}
        return null as any;
      }
    };
  }

  if (window.performance.mark) {
    const originalMark = window.performance.mark;
    window.performance.mark = function (name, options) {
      try {
        if (options && typeof options === 'object') {
          const safeOptions = { ...options } as any;
          if ('detail' in safeOptions) {
            try {
              const detail = safeOptions.detail;
              if (detail && typeof detail === 'object') {
                const clonedSafe: any = {};
                for (const k of Object.keys(detail)) {
                  const val = detail[k];
                  if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
                    clonedSafe[k] = val;
                  }
                }
                safeOptions.detail = clonedSafe;
              } else if (typeof detail !== 'string' && typeof detail !== 'number' && typeof detail !== 'boolean') {
                delete safeOptions.detail;
              }
            } catch (err) {
              delete safeOptions.detail;
            }
          }
          return originalMark.call(this, name, safeOptions);
        }
        return originalMark.apply(this, arguments as any);
      } catch (e) {
        console.warn("Caught sandboxed Performance.mark clone error:", e);
        try {
          return originalMark.call(this, name);
        } catch (innerErr) {}
        return null as any;
      }
    };
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

