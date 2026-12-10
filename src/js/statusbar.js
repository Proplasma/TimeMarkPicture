(function (global) {
  'use strict';

  const State = global.TimeMark.State;

  let realBatteryLevel = null;
  let realCharging = false;
  let tapCount = 0;
  let lastTapTime = 0;

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function renderWifiSvg(level) {
    const c1 = level >= 1 ? '#ffffff' : 'rgba(255,255,255,0.28)';
    const c2 = level >= 2 ? '#ffffff' : 'rgba(255,255,255,0.28)';
    const c3 = level >= 3 ? '#ffffff' : 'rgba(255,255,255,0.28)';
    const c4 = level >= 4 ? '#ffffff' : 'rgba(255,255,255,0.28)';
    return (
      '<span class="sb-icon">' +
      '<svg viewBox="0 0 18 14" width="15" height="12" fill="none">' +
      '<circle cx="9" cy="12" r="1.4" fill="' + c1 + '"/>' +
      '<path d="M6.1 9.6a4.2 4.2 0 0 1 5.8 0" stroke="' + c2 + '" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M3.6 7a7.8 7.8 0 0 1 10.8 0" stroke="' + c3 + '" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M1.3 4.4a11.2 11.2 0 0 1 15.4 0" stroke="' + c4 + '" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg></span>'
    );
  }

  function renderSimSvg(bars) {
    const heights = [3.5, 6, 8.5, 11];
    let rects = '';
    for (let i = 0; i < 4; i++) {
      const h = heights[i];
      const y = 12 - h;
      const fill = i < bars ? '#ffffff' : 'rgba(255,255,255,0.28)';
      rects += '<rect x="' + (i * 3.4) + '" y="' + y + '" width="2.2" height="' + h + '" rx="0.7" fill="' + fill + '"/>';
    }
    return '<span class="sb-icon"><svg viewBox="0 0 14 12" width="13" height="11">' + rects + '</svg></span>';
  }

  function renderVibrateSvg() {
    return (
      '<span class="sb-icon">' +
      '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round">' +
      '<rect x="5" y="2.5" width="6" height="11" rx="1.3"/>' +
      '<path d="M2.5 5.5v5M13.5 5.5v5"/>' +
      '</svg></span>'
    );
  }

  function renderBatteryPill(pct, charging) {
    const cls = ['sb-battery-pill'];
    if (pct >= 98) cls.push('is-full');
    if (charging) cls.push('is-charging');
    else if (pct <= 15) cls.push('is-low');

    const bolt = charging
      ? '<svg class="sb-bolt" viewBox="0 0 10 14"><path d="M6 0L0 8h4.5L3.5 14 10 5.5H5.5L6 0z"/></svg>'
      : '';

    return (
      '<span class="' + cls.join(' ') + '">' +
      '<span class="sb-battery-fill" style="width:' + pct + '%"></span>' +
      '<span class="sb-battery-text">' + pct + bolt + '</span>' +
      '</span>'
    );
  }

  function render() {
    const sb = State.get().statusBar;
    const clockEl = document.getElementById('sb-clock');
    const iconsEl = document.getElementById('sb-icons');
    if (!clockEl || !iconsEl) return;

    const now = sb.syncTimeWithOverride ? State.getEffectiveDate() : new Date();
    clockEl.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());

    let html = '';
    if (sb.showVibrateIcon) html += renderVibrateSvg();

    const online = navigator.onLine;
    if (sb.wifiEnabled && online) {
      html += renderWifiSvg(sb.wifiLevel);
    }

    if (sb.networkLabel && sb.networkLabel !== 'none') {
      html += '<span class="sb-net-label">' + sb.networkLabel + '</span>';
    }

    html += renderSimSvg(sb.sim1Bars);
    if (sb.simCount === 2) {
      html += renderSimSvg(sb.sim2Bars);
    }

    const pct =
      sb.useRealBattery && realBatteryLevel !== null
        ? Math.round(realBatteryLevel * 100)
        : sb.fallbackBattery;
    const charging = sb.forceCharging || (sb.useRealBattery && realCharging);
    html += renderBatteryPill(pct, charging);

    iconsEl.innerHTML = html;
  }

  function initBattery() {
    if (typeof navigator.getBattery !== 'function') return;
    navigator
      .getBattery()
      .then(function (bat) {
        realBatteryLevel = bat.level;
        realCharging = bat.charging;
        render();
        bat.addEventListener('levelchange', function () {
          realBatteryLevel = bat.level;
          render();
        });
        bat.addEventListener('chargingchange', function () {
          realCharging = bat.charging;
          render();
        });
      })
      .catch(function () {});
  }

  function initFourTapTrigger() {
    const clockEl = document.getElementById('sb-clock');
    if (!clockEl) return;
    clockEl.addEventListener('click', function (ev) {
      ev.stopPropagation();
      const now = Date.now();
      if (now - lastTapTime > 600) {
        tapCount = 0;
      }
      lastTapTime = now;
      tapCount += 1;
      if (tapCount >= 4) {
        tapCount = 0;
        if (global.TimeMark.HiddenMenu) {
          global.TimeMark.HiddenMenu.open();
        }
      }
    });
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.StatusBar = {
    init: function () {
      initBattery();
      initFourTapTrigger();
      render();
      window.addEventListener('online', render);
      window.addEventListener('offline', render);
    },
    render: render
  };
})(window);
