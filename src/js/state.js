(function (global) {
  'use strict';

  const STORAGE_KEY = 'timemark_app_state_v1';
  const PRESETS_KEY = 'timemark_presets_v1';

  const DEFAULT_STATE = {
    camera: {
      facingMode: 'environment',
      ratio: '3:4',
      zoom: 1,
      flash: false,
      timer: 0,
      grid: false,
      mode: 'camera' // 'camera' | 'import'
    },
    data: {
      timeMode: 'auto', // 'auto' | 'manual_freeze' | 'manual_tick'
      manualTimestamp: null,
      manualBaseRealTime: null,
      locationMode: 'auto', // 'auto' | 'manual'
      manualLat: 10.762622,
      manualLng: 106.660172,
      manualAlt: 12,
      addressMode: 'auto', // 'auto' | 'manual'
      manualAddress: '',
      headingMode: 'auto', // 'auto' | 'manual'
      manualHeading: 0,
      note: '',
      projectTitle: ''
    },
    watermark: {
      templateId: 'card', // 'card' | 'classic' | 'field' | 'minimal'
      position: 'bl', // 'bl' | 'br' | 'tl' | 'tr'
      dateFormat: 'DD/MM/YYYY HH:mm:ss',
      coordFormat: 'decimal', // 'decimal' | 'dms'
      showMiniMap: true,
      showCompass: true,
      showAltitude: true,
      fontScale: 1.0,
      bgOpacity: 0.55,
      logoDataUrl: null
    },
    statusBar: {
      syncTimeWithOverride: true,
      useRealBattery: true,
      fallbackBattery: 82,
      forceCharging: false,
      wifiEnabled: true,
      wifiLevel: 4,
      simCount: 1,
      sim1Bars: 4,
      sim2Bars: 3,
      networkLabel: '5G',
      showVibrateIcon: true
    }
  };

  function clamp(num, min, max) {
    const n = Number(num);
    if (Number.isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function mergeDeep(target, source) {
    const out = Object.assign({}, target);
    if (!source || typeof source !== 'object') return out;
    Object.keys(target).forEach(function (key) {
      if (
        target[key] &&
        typeof target[key] === 'object' &&
        !Array.isArray(target[key])
      ) {
        out[key] = mergeDeep(target[key], source[key]);
      } else if (source[key] !== undefined) {
        out[key] = source[key];
      }
    });
    return out;
  }

  function validateState(s) {
    if (!['auto', 'manual_freeze', 'manual_tick'].includes(s.data.timeMode)) {
      s.data.timeMode = 'auto';
    }
    s.data.manualLat = clamp(s.data.manualLat, -90, 90);
    s.data.manualLng = clamp(s.data.manualLng, -180, 180);
    s.data.manualHeading = clamp(s.data.manualHeading, 0, 359);
    s.watermark.fontScale = clamp(s.watermark.fontScale, 0.8, 1.4);
    s.watermark.bgOpacity = clamp(s.watermark.bgOpacity, 0, 0.9);
    s.statusBar.fallbackBattery = clamp(s.statusBar.fallbackBattery, 1, 100);
    s.statusBar.wifiLevel = clamp(s.statusBar.wifiLevel, 1, 4);
    s.statusBar.simCount = s.statusBar.simCount === 2 ? 2 : 1;
    s.statusBar.sim1Bars = clamp(s.statusBar.sim1Bars, 0, 4);
    s.statusBar.sim2Bars = clamp(s.statusBar.sim2Bars, 0, 4);
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return validateState(mergeDeep(DEFAULT_STATE, {}));
      return validateState(mergeDeep(DEFAULT_STATE, JSON.parse(raw)));
    } catch (_) {
      return validateState(mergeDeep(DEFAULT_STATE, {}));
    }
  }

  let state = loadState();
  const listeners = [];

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function notify(section) {
    listeners.forEach(function (fn) {
      try {
        fn(state, section);
      } catch (_) {}
    });
  }

  function update(section, patch) {
    if (!state[section]) return;
    Object.assign(state[section], patch);
    validateState(state);
    saveState();
    notify(section);
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      const idx = listeners.indexOf(fn);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }

  function getEffectiveDate() {
    const d = state.data;
    if (d.timeMode === 'manual_freeze' && d.manualTimestamp) {
      return new Date(d.manualTimestamp);
    }
    if (d.timeMode === 'manual_tick' && d.manualTimestamp && d.manualBaseRealTime) {
      const elapsed = Date.now() - d.manualBaseRealTime;
      return new Date(d.manualTimestamp + elapsed);
    }
    return new Date();
  }

  function loadPresets() {
    try {
      const raw = localStorage.getItem(PRESETS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function savePresets(list) {
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.State = {
    get: function () {
      return state;
    },
    update: update,
    subscribe: subscribe,
    getEffectiveDate: getEffectiveDate,
    loadPresets: loadPresets,
    savePresets: savePresets,
    clamp: clamp
  };
})(window);
