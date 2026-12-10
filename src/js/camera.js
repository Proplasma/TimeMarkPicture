(function (global) {
  'use strict';

  const State = global.TimeMark.State;
  let stream = null;
  let videoTrack = null;
  let supportsTorch = false;
  let supportsHardwareZoom = false;

  function getEls() {
    return {
      video: document.getElementById('camera-video'),
      stage: document.getElementById('camera-stage'),
      fallback: document.getElementById('camera-fallback'),
      fallbackMsg: document.getElementById('camera-fallback-msg'),
      flashSlash: document.getElementById('flash-slash'),
      btnFlash: document.getElementById('btn-flash'),
      btnRatio: document.getElementById('btn-ratio'),
      btnTimer: document.getElementById('btn-timer'),
      timerBadge: document.getElementById('timer-badge'),
      btnGrid: document.getElementById('btn-grid'),
      gridOverlay: document.getElementById('grid-overlay'),
      zoomSlider: document.getElementById('zoom-slider'),
      zoomBar: document.getElementById('zoom-bar'),
      importedPreview: document.getElementById('imported-photo-preview')
    };
  }

  function stopStream() {
    if (stream) {
      stream.getTracks().forEach(function (t) {
        t.stop();
      });
      stream = null;
      videoTrack = null;
    }
  }

  async function startCamera() {
    const els = getEls();
    if (!window.isSecureContext) {
      els.fallbackMsg.textContent =
        'Trình duyệt yêu cầu HTTPS hoặc localhost để mở Camera & GPS. Bạn vẫn có thể chọn ảnh từ máy để đóng dấu.';
      els.fallback.classList.remove('hidden');
      return false;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      els.fallbackMsg.textContent = 'Trình duyệt này không hỗ trợ Camera API.';
      els.fallback.classList.remove('hidden');
      return false;
    }

    stopStream();
    const camState = State.get().camera;

    const constraints = {
      audio: false,
      video: {
        facingMode: { ideal: camState.facingMode },
        width: { ideal: 1920 },
        height: { ideal: 1440 }
      }
    };

    try {
      stream = await navigator.mediaDevices.getUserMedia(constraints);
      els.video.srcObject = stream;
      await els.video.play();
      els.fallback.classList.add('hidden');

      videoTrack = stream.getVideoTracks()[0] || null;
      inspectCapabilities();
      applyZoom(camState.zoom);
      applyFlash(camState.flash);
      return true;
    } catch (err) {
      els.fallbackMsg.textContent =
        'Không thể truy cập camera (' + (err.name || 'Lỗi') + '). Hãy cấp quyền hoặc dùng chế độ Đóng dấu ảnh.';
      els.fallback.classList.remove('hidden');
      return false;
    }
  }

  function inspectCapabilities() {
    supportsTorch = false;
    supportsHardwareZoom = false;
    if (!videoTrack || typeof videoTrack.getCapabilities !== 'function') return;
    try {
      const caps = videoTrack.getCapabilities();
      supportsTorch = Boolean(caps.torch);
      if (caps.zoom && typeof caps.zoom.max === 'number' && caps.zoom.max > 1) {
        supportsHardwareZoom = true;
        const els = getEls();
        els.zoomSlider.min = String(caps.zoom.min || 1);
        els.zoomSlider.max = String(Math.min(caps.zoom.max, 8));
      }
    } catch (_) {}
  }

  async function applyZoom(zoomVal) {
    const els = getEls();
    const z = State.clamp(zoomVal, 1, 5);
    State.update('camera', { zoom: z });
    els.zoomSlider.value = String(z);

    els.zoomBar.querySelectorAll('.zoom-chip').forEach(function (chip) {
      chip.classList.toggle('active', Number(chip.dataset.zoom) === Math.round(z));
    });

    if (supportsHardwareZoom && videoTrack) {
      try {
        await videoTrack.applyConstraints({ advanced: [{ zoom: z }] });
        els.video.style.transform = '';
        return;
      } catch (_) {}
    }
    // Digital zoom fallback
    els.video.style.transform = z > 1 ? 'scale(' + z + ')' : '';
  }

  async function applyFlash(on) {
    const els = getEls();
    State.update('camera', { flash: Boolean(on) });
    els.btnFlash.classList.toggle('active', Boolean(on));
    els.flashSlash.classList.toggle('hidden', Boolean(on));

    if (supportsTorch && videoTrack) {
      try {
        await videoTrack.applyConstraints({ advanced: [{ torch: Boolean(on) }] });
      } catch (_) {}
    }
  }

  function applyRatioUI() {
    const els = getEls();
    const ratio = State.get().camera.ratio;
    els.stage.classList.remove('ratio-3-4', 'ratio-9-16', 'ratio-1-1', 'ratio-full');
    if (ratio === '3:4') els.stage.classList.add('ratio-3-4');
    else if (ratio === '9:16') els.stage.classList.add('ratio-9-16');
    else if (ratio === '1:1') els.stage.classList.add('ratio-1-1');
    else els.stage.classList.add('ratio-full');
    els.btnRatio.textContent = ratio === 'full' ? 'FULL' : ratio;
  }

  function applyGridUI() {
    const els = getEls();
    const grid = State.get().camera.grid;
    els.gridOverlay.classList.toggle('hidden', !grid);
    els.btnGrid.classList.toggle('active', grid);
  }

  function applyTimerUI() {
    const els = getEls();
    const timer = State.get().camera.timer;
    els.btnTimer.classList.toggle('active', timer > 0);
    if (timer > 0) {
      els.timerBadge.textContent = timer + 's';
      els.timerBadge.classList.remove('hidden');
    } else {
      els.timerBadge.classList.add('hidden');
    }
  }

  function cycleRatio() {
    const order = ['3:4', '9:16', '1:1', 'full'];
    const cur = State.get().camera.ratio;
    const next = order[(order.indexOf(cur) + 1) % order.length];
    State.update('camera', { ratio: next });
    applyRatioUI();
  }

  function cycleTimer() {
    const order = [0, 3, 5, 10];
    const cur = State.get().camera.timer;
    const next = order[(order.indexOf(cur) + 1) % order.length];
    State.update('camera', { timer: next });
    applyTimerUI();
  }

  async function switchCamera() {
    const cur = State.get().camera.facingMode;
    const next = cur === 'environment' ? 'user' : 'environment';
    State.update('camera', { facingMode: next });
    await startCamera();
  }

  function setMode(mode) {
    const els = getEls();
    State.update('camera', { mode: mode });
    document.getElementById('mode-camera').classList.toggle('active', mode === 'camera');
    document.getElementById('mode-import').classList.toggle('active', mode === 'import');

    if (mode === 'camera') {
      els.importedPreview.classList.add('hidden');
      els.video.classList.remove('hidden');
      if (!stream) startCamera();
    } else {
      els.video.classList.add('hidden');
      els.fallback.classList.add('hidden');
    }
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.Camera = {
    start: startCamera,
    stop: stopStream,
    switchCamera: switchCamera,
    applyZoom: applyZoom,
    toggleFlash: function () {
      applyFlash(!State.get().camera.flash);
    },
    cycleRatio: cycleRatio,
    cycleTimer: cycleTimer,
    toggleGrid: function () {
      State.update('camera', { grid: !State.get().camera.grid });
      applyGridUI();
    },
    setMode: setMode,
    syncUI: function () {
      applyRatioUI();
      applyGridUI();
      applyTimerUI();
      const cam = State.get().camera;
      const els = getEls();
      els.btnFlash.classList.toggle('active', cam.flash);
      els.flashSlash.classList.toggle('hidden', cam.flash);
      els.zoomSlider.value = String(cam.zoom);
    }
  };
})(window);
