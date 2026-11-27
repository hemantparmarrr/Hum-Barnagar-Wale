/**
 * Silent Auto-Performance Monitor & Adaptive Smoothness Engine
 * Continuously monitors main-thread responsiveness (Long Tasks, Event-Loop Lag,
 * Frame Drops, Network Speed, Memory Pressure & Active Scroll/Touch) and
 * automatically activates lightweight rendering & defers background work
 * whenever the app experiences load — without displaying any UI clutter.
 */

export type SmoothnessLevel = 'normal' | 'turbo';

interface SmoothnessSnapshot {
  level: SmoothnessLevel;
  isInteracting: boolean;
  isLowEndDevice: boolean;
  isSlowNetwork: boolean;
  recentLagScore: number;
}

type SmoothnessListener = (state: SmoothnessSnapshot) => void;

const listeners = new Set<SmoothnessListener>();

let started = false;
let currentLevel: SmoothnessLevel = 'normal';
let isUserInteracting = false;
let interactionTimer: number | null = null;
let recentLagScore = 0;
let lastLagAt = 0;
let cleanupFns: Array<() => void> = [];

function detectLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 && nav.deviceMemory <= 3;
  const lowCpu = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4;
  return lowMem || lowCpu;
}

function detectSlowNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    connection?: {
      saveData?: boolean;
      effectiveType?: string;
      rtt?: number;
    };
  };
  const conn = nav.connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g' || conn.effectiveType === '3g') {
    return true;
  }
  if (typeof conn.rtt === 'number' && conn.rtt >= 400) return true;
  return false;
}

function getSnapshot(): SmoothnessSnapshot {
  return {
    level: currentLevel,
    isInteracting: isUserInteracting,
    isLowEndDevice: detectLowEndDevice(),
    isSlowNetwork: detectSlowNetwork(),
    recentLagScore,
  };
}

function notifyListeners() {
  const snap = getSnapshot();
  listeners.forEach((fn) => {
    try {
      fn(snap);
    } catch {}
  });
}

function applyDomSmoothnessLevel(nextLevel: SmoothnessLevel) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  if (!html) return;
  if (nextLevel === 'turbo') {
    if (html.dataset.smoothMode !== 'turbo') {
      html.dataset.smoothMode = 'turbo';
    }
  } else {
    if (html.dataset.smoothMode) {
      delete html.dataset.smoothMode;
    }
  }
}

function setSmoothnessLevel(nextLevel: SmoothnessLevel) {
  if (currentLevel === nextLevel) return;
  currentLevel = nextLevel;
  applyDomSmoothnessLevel(nextLevel);
  notifyListeners();
}

function recordLoadSpike(weight: number) {
  const now = Date.now();
  // Decay previous score gradually over time
  if (lastLagAt > 0 && now - lastLagAt > 6000) {
    recentLagScore = Math.max(0, recentLagScore - Math.floor((now - lastLagAt) / 4000));
  }
  recentLagScore = Math.min(12, recentLagScore + weight);
  lastLagAt = now;

  if (recentLagScore >= 3) {
    setSmoothnessLevel('turbo');
  }
}

function markUserInteracting() {
  isUserInteracting = true;
  if (interactionTimer !== null) {
    window.clearTimeout(interactionTimer);
  }
  interactionTimer = window.setTimeout(() => {
    isUserInteracting = false;
    interactionTimer = null;
  }, 750);
}

function optimizeRenderedMediaElements() {
  if (typeof document === 'undefined') return;
  try {
    const imgs = document.querySelectorAll('img:not([data-bn-opt="1"])');
    const maxBatch = 40;
    let count = 0;
    imgs.forEach((node) => {
      if (count >= maxBatch) return;
      const img = node as HTMLImageElement;
      if (!img.getAttribute('decoding')) {
        img.decoding = 'async';
      }
      const rect = img.getBoundingClientRect();
      // Keep above-the-fold images eager; lazy-load everything below viewport
      if (!img.getAttribute('loading') && rect.top > window.innerHeight * 1.1) {
        img.loading = 'lazy';
      }
      img.dataset.bnOpt = '1';
      count++;
    });
  } catch {}
}

/**
 * Starts the continuous silent auto-check & smoothness optimizer.
 * Safe to call multiple times (idempotent).
 */
export function startAutoSmoothnessGuard(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (started) return () => {};
  started = true;

  const isLowEnd = detectLowEndDevice();
  if (isLowEnd || detectSlowNetwork()) {
    setSmoothnessLevel('turbo');
  }

  // 1. Passive scroll & touch interaction guard (defers background work while user scrolls/taps)
  const onInteract = () => markUserInteracting();
  window.addEventListener('scroll', onInteract, { passive: true });
  window.addEventListener('touchstart', onInteract, { passive: true });
  window.addEventListener('touchmove', onInteract, { passive: true });
  window.addEventListener('wheel', onInteract, { passive: true });
  cleanupFns.push(() => {
    window.removeEventListener('scroll', onInteract);
    window.removeEventListener('touchstart', onInteract);
    window.removeEventListener('touchmove', onInteract);
    window.removeEventListener('wheel', onInteract);
  });

  // 2. Main-thread Long Task observer (detects freezes > 50ms automatically)
  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const observer = new PerformanceObserver((list) => {
        if (document.visibilityState !== 'visible') return;
        const entries = list.getEntries();
        for (let i = 0; i < entries.length; i++) {
          const dur = entries[i].duration || 0;
          if (dur >= 140) {
            recordLoadSpike(3);
          } else if (dur >= 75) {
            recordLoadSpike(1);
          }
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
      cleanupFns.push(() => {
        try {
          observer.disconnect();
        } catch {}
      });
    } catch {}
  }

  // 3. Lightweight periodic event-loop, frame-pace, memory & network health check (every 5s while visible)
  let lastTickAt = performance.now();
  const CHECK_INTERVAL_MS = 5000;
  const healthTimer = window.setInterval(() => {
    const nowPerf = performance.now();
    const drift = nowPerf - lastTickAt - CHECK_INTERVAL_MS;
    lastTickAt = nowPerf;

    if (document.visibilityState !== 'visible') return;

    // Detect main-thread stall via timer drift
    if (drift > 220) {
      recordLoadSpike(3);
    } else if (drift > 110) {
      recordLoadSpike(1);
    } else if (Date.now() - lastLagAt > 12000 && recentLagScore > 0) {
      // Smooth period -> gently recover lag score
      recentLagScore = Math.max(0, recentLagScore - 1);
    }

    // Check JS heap memory pressure (Chrome / Android WebView)
    const perfWithMem = performance as Performance & {
      memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
    };
    if (perfWithMem.memory && perfWithMem.memory.jsHeapSizeLimit > 0) {
      const ratio = perfWithMem.memory.usedJSHeapSize / perfWithMem.memory.jsHeapSizeLimit;
      if (ratio >= 0.78) {
        recordLoadSpike(3);
      }
    }

    // Measure a single quick rAF frame delta without looping continuously
    const rafStart = performance.now();
    window.requestAnimationFrame(() => {
      const frameDelta = performance.now() - rafStart;
      if (frameDelta > 70) {
        recordLoadSpike(2);
      }
    });

    // Auto-switch back to normal if smooth for 18s+ and hardware/network are capable
    const slowNow = detectSlowNetwork();
    if (slowNow) {
      setSmoothnessLevel('turbo');
    } else if (
      currentLevel === 'turbo' &&
      !isLowEnd &&
      recentLagScore === 0 &&
      Date.now() - lastLagAt > 18000
    ) {
      setSmoothnessLevel('normal');
    }

    // Opportunistically ensure newly rendered images use async decoding & lazy loading
    const rIC = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }).requestIdleCallback;
    if (typeof rIC === 'function') {
      rIC(() => optimizeRenderedMediaElements(), { timeout: 1500 });
    } else {
      window.setTimeout(optimizeRenderedMediaElements, 120);
    }
  }, CHECK_INTERVAL_MS);

  cleanupFns.push(() => window.clearInterval(healthTimer));

  // Initial idle media optimization pass
  const initTimer = window.setTimeout(optimizeRenderedMediaElements, 1200);
  cleanupFns.push(() => window.clearTimeout(initTimer));

  return () => {
    cleanupFns.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
    cleanupFns = [];
    if (interactionTimer !== null) {
      window.clearTimeout(interactionTimer);
      interactionTimer = null;
    }
    started = false;
  };
}

/**
 * Returns true whenever background polling/sync/storage work should pause or defer
 * because the user is actively scrolling/touching, tab is hidden, or load is high.
 */
export function shouldDeferBackgroundWork(): boolean {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return true;
  }
  return isUserInteracting;
}

/**
 * Returns true when the auto-monitor has switched into Turbo Smooth mode due to load.
 */
export function isTurboSmoothActive(): boolean {
  return currentLevel === 'turbo';
}

/**
 * Computes an adaptive polling interval: automatically stretches when under load
 * or slow network so background refreshes never make the app feel sluggish.
 */
export function getAdaptiveIntervalMs(baseMs: number): number {
  if (currentLevel === 'turbo' || detectSlowNetwork()) {
    return Math.round(baseMs * 2);
  }
  return baseMs;
}

/**
 * Runs a non-urgent background task safely during browser idle time and never
 * interrupts active scrolling or touch gestures.
 */
export function scheduleWhenSmooth(task: () => void, delayMs = 0): () => void {
  let cancelled = false;
  let timerId: number | null = null;
  let idleId: number | null = null;

  const attempt = () => {
    if (cancelled) return;
    if (isUserInteracting) {
      timerId = window.setTimeout(attempt, 600);
      return;
    }
    const rIC = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }).requestIdleCallback;
    if (typeof rIC === 'function') {
      idleId = rIC(
        () => {
          if (!cancelled) task();
        },
        { timeout: currentLevel === 'turbo' ? 2500 : 1200 }
      );
    } else {
      timerId = window.setTimeout(() => {
        if (!cancelled) task();
      }, currentLevel === 'turbo' ? 180 : 16);
    }
  };

  if (delayMs > 0) {
    timerId = window.setTimeout(attempt, delayMs);
  } else {
    attempt();
  }

  return () => {
    cancelled = true;
    if (timerId !== null) window.clearTimeout(timerId);
    const cIC = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    if (idleId !== null && typeof cIC === 'function') {
      cIC(idleId);
    }
  };
}

export function subscribeSmoothnessState(fn: SmoothnessListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
