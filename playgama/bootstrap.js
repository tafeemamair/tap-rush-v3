/* Experimental Bridge v2 adapter. Active-run pause and audio asset replacement are release blockers. */
(() => {
  'use strict';
  const keys = ['tap_rush_archive_v3','tap_rush_settings_v4'];
  const cache = new Map();
  let sdk, initialized = false, hostMuted = false, paused = false, adPending = false;
  let writes = Promise.resolve();
  const warn = error => console.warn('Tap Rush Bridge:', error);
  const adapter = {
    get muted() { return hostMuted || paused || adPending || document.hidden; },
    get blocked() { return paused || adPending || document.hidden; },
    read(key) { return cache.get(key) ?? null; },
    write(key, value) {
      if (!keys.includes(key)) return;
      cache.set(key,value);
      if (initialized) writes = writes.catch(warn).then(() => sdk.storage.set([key],[value])).catch(warn);
    },
    afterRun() {
      // Intentionally disabled until active-run pause, audio assets, and QA are complete.
      // This guard must not be removed before the draft PR acceptance checklist passes.
      if (!window.TAP_RUSH_PLAYGAMA_AD_QA || !initialized || adapter.blocked ||
          !sdk.advertisement.isInterstitialSupported || window.gameInstance?.isRunning) return;
      adPending = true;
      syncState();
      try {
        const result = sdk.advertisement.showInterstitial('game_over');
        Promise.resolve(result).catch(error => { warn(error); adPending = false; syncState(); });
      } catch(error) { warn(error); adPending = false; syncState(); }
    }
  };
  window.tapRushBridge = adapter;
  function syncState() {
    const shell = document.getElementById('app-container');
    if (shell) shell.inert = adapter.blocked;
    const context = window.gameInstance?.sound?.ctx;
    if (adapter.muted) {
      window.tapRushSettings?.stopMusic();
      if (context?.state === 'running') Promise.resolve(context.suspend()).catch(warn);
    } else {
      if (context?.state === 'suspended') Promise.resolve(context.resume()).catch(warn);
      window.tapRushSettings?.startMusic();
    }
  }
  function loadScript(src) {
    return new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Could not load '+src));
      document.body.appendChild(script);
    });
  }
  function loadStyle() {
    return new Promise((resolve,reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = 'style.css';
      link.onload = resolve; link.onerror = reject;
      document.head.appendChild(link);
    });
  }
  async function boot() {
    sdk = window.bridge;
    if (!sdk) throw new Error('Bridge script unavailable');
    await sdk.initialize();
    initialized = true;
    hostMuted = sdk.platform.isAudioEnabled === false;
    document.documentElement.lang = sdk.platform.language === 'en' ? 'en' : 'en';
    sdk.platform.on(sdk.EVENT_NAME.AUDIO_STATE_CHANGED, enabled => { hostMuted = !enabled; syncState(); });
    sdk.platform.on(sdk.EVENT_NAME.PAUSE_STATE_CHANGED, value => { paused = Boolean(value); syncState(); });
    sdk.advertisement.on(sdk.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, state => {
      if (state === 'opened' || state === 'loading') adPending = true;
      if (state === 'closed' || state === 'failed') adPending = false;
      syncState();
    });
    adPending = sdk.advertisement.interstitialState === 'opened' || sdk.advertisement.interstitialState === 'loading';
    document.addEventListener('visibilitychange',syncState);
    sdk.setGameLoadingProgress(0);
    const values = await sdk.storage.get(keys);
    keys.forEach((key,i) => { if (typeof values[i] === 'string') cache.set(key,values[i]); });
    sdk.setGameLoadingProgress(30);
    const response = await fetch('game-shell.html');
    if (!response.ok) throw new Error('Game shell unavailable');
    const markup = await response.text();
    await loadStyle();
    document.body.className = 'theme-default';
    document.body.innerHTML = markup;
    await loadScript('settings.js');
    sdk.setGameLoadingProgress(70);
    await loadScript('app.js');
    window.dispatchEvent(new Event('tap-rush-ready'));
    if (!window.gameInstance) throw new Error('Game initialization failed');
    syncState();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    sdk.setGameLoadingProgress(100);
    sdk.platform.sendMessage('game_ready');
  }
  boot().catch(error => {
    warn(error);
    document.body.textContent = 'Tap Rush could not start. Please reload to try again.';
  });
})();
