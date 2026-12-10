(function (global) {
  'use strict';

  const State = global.TimeMark.State;
  const Camera = global.TimeMark.Camera;
  const Sensors = global.TimeMark.Sensors;
  const StatusBar = global.TimeMark.StatusBar;
  const Watermark = global.TimeMark.Watermark;
  const Gallery = global.TimeMark.Gallery;
  const HiddenMenu = global.TimeMark.HiddenMenu;

  let toastTimer = null;
  let isCapturing = false;

  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.add('hidden');
    }, 2400);
  }

  function syncWatermarkSheetUI() {
    const wm = State.get().watermark;
    const d = State.get().data;

    document.querySelectorAll('#wm-template-chips .chip').forEach(function (c) {
      c.classList.toggle('active', c.dataset.tpl === wm.templateId);
    });
    document.querySelectorAll('#wm-pos-chips .chip').forEach(function (c) {
      c.classList.toggle('active', c.dataset.pos === wm.position);
    });

    document.getElementById('wm-date-format').value = wm.dateFormat;
    document.getElementById('wm-coord-format').value = wm.coordFormat;
    document.getElementById('wm-show-minimap').checked = wm.showMiniMap;
    document.getElementById('wm-show-compass').checked = wm.showCompass;
    document.getElementById('wm-show-altitude').checked = wm.showAltitude;
    document.getElementById('wm-font-scale').value = String(wm.fontScale);
    document.getElementById('wm-font-scale-val').textContent = wm.fontScale.toFixed(2);
    document.getElementById('wm-bg-opacity').value = String(wm.bgOpacity);
    document.getElementById('wm-bg-opacity-val').textContent = String(Math.round(wm.bgOpacity * 100));
    document.getElementById('wm-project-title').value = d.projectTitle || '';
    document.getElementById('wm-note').value = d.note || '';
  }

  function bindWatermarkSheet() {
    document.querySelectorAll('#wm-template-chips .chip').forEach(function (c) {
      c.addEventListener('click', function () {
        State.update('watermark', { templateId: c.dataset.tpl });
        syncWatermarkSheetUI();
      });
    });

    document.querySelectorAll('#wm-pos-chips .chip').forEach(function (c) {
      c.addEventListener('click', function () {
        State.update('watermark', { position: c.dataset.pos });
        syncWatermarkSheetUI();
      });
    });

    document.getElementById('wm-date-format').addEventListener('change', function (e) {
      State.update('watermark', { dateFormat: e.target.value });
    });
    document.getElementById('wm-coord-format').addEventListener('change', function (e) {
      State.update('watermark', { coordFormat: e.target.value });
    });
    document.getElementById('wm-show-minimap').addEventListener('change', function (e) {
      State.update('watermark', { showMiniMap: e.target.checked });
    });
    document.getElementById('wm-show-compass').addEventListener('change', function (e) {
      State.update('watermark', { showCompass: e.target.checked });
    });
    document.getElementById('wm-show-altitude').addEventListener('change', function (e) {
      State.update('watermark', { showAltitude: e.target.checked });
    });

    document.getElementById('wm-font-scale').addEventListener('input', function (e) {
      State.update('watermark', { fontScale: Number(e.target.value) });
      document.getElementById('wm-font-scale-val').textContent = Number(e.target.value).toFixed(2);
    });
    document.getElementById('wm-bg-opacity').addEventListener('input', function (e) {
      State.update('watermark', { bgOpacity: Number(e.target.value) });
      document.getElementById('wm-bg-opacity-val').textContent = String(Math.round(Number(e.target.value) * 100));
    });

    document.getElementById('wm-project-title').addEventListener('input', function (e) {
      State.update('data', { projectTitle: e.target.value });
    });
    document.getElementById('wm-note').addEventListener('input', function (e) {
      State.update('data', { note: e.target.value });
    });

    const logoInput = document.getElementById('input-logo-file');
    document.getElementById('btn-upload-logo').addEventListener('click', function () {
      logoInput.click();
    });
    logoInput.addEventListener('change', function () {
      const file = logoInput.files && logoInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        State.update('watermark', { logoDataUrl: reader.result });
        toast('Đã cập nhật Logo');
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('btn-clear-logo').addEventListener('click', function () {
      State.update('watermark', { logoDataUrl: null });
      toast('Đã xóa Logo');
    });
  }

  async function runCountdown(seconds) {
    if (!seconds || seconds <= 0) return;
    const el = document.getElementById('timer-countdown');
    el.classList.remove('hidden');
    for (let i = seconds; i > 0; i--) {
      el.textContent = String(i);
      await new Promise(function (r) { setTimeout(r, 1000); });
    }
    el.classList.add('hidden');
  }

  async function capturePhoto() {
    if (isCapturing) return;
    isCapturing = true;
    try {
      const cam = State.get().camera;
      if (cam.mode === 'camera' && cam.timer > 0) {
        await runCountdown(cam.timer);
      }

      const flashEl = document.getElementById('shutter-flash');
      flashEl.classList.add('active');
      setTimeout(function () { flashEl.classList.remove('active'); }, 140);

      const isVideo = cam.mode === 'camera';
      const sourceEl = isVideo
        ? document.getElementById('camera-video')
        : document.getElementById('imported-photo-preview');

      if (!isVideo && (!sourceEl.src || sourceEl.classList.contains('hidden'))) {
        toast('Vui lòng chọn ảnh trước khi đóng dấu');
        return;
      }

      const result = await Watermark.renderStampedJpeg(sourceEl, isVideo);
      await Gallery.savePhoto(result);
      await Gallery.refreshThumb();
      Gallery.triggerDownload(result.blob, 'TimeMark_' + Date.now() + '.jpg');
      toast('Đã lưu ảnh TimeMark (.jpg)');
    } catch (err) {
      toast('Lỗi chụp ảnh: ' + (err.message || 'Không xác định'));
    } finally {
      isCapturing = false;
    }
  }

  function bindGlobalEvents() {
    document.getElementById('btn-flash').addEventListener('click', Camera.toggleFlash);
    document.getElementById('btn-timer').addEventListener('click', Camera.cycleTimer);
    document.getElementById('btn-ratio').addEventListener('click', Camera.cycleRatio);
    document.getElementById('btn-grid').addEventListener('click', Camera.toggleGrid);
    document.getElementById('btn-switch-cam').addEventListener('click', Camera.switchCamera);
    document.getElementById('btn-shutter').addEventListener('click', capturePhoto);
    document.getElementById('btn-gallery').addEventListener('click', Gallery.openModal);
    document.getElementById('btn-retry-cam').addEventListener('click', Camera.start);

    document.getElementById('btn-wm-settings').addEventListener('click', function () {
      syncWatermarkSheetUI();
      document.getElementById('sheet-wm-settings').classList.remove('hidden');
    });

    document.getElementById('zoom-slider').addEventListener('input', function (e) {
      Camera.applyZoom(Number(e.target.value));
    });
    document.querySelectorAll('#zoom-bar .zoom-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        Camera.applyZoom(Number(chip.dataset.zoom));
      });
    });

    const importInput = document.getElementById('input-import-photo');
    document.getElementById('mode-camera').addEventListener('click', function () {
      Camera.setMode('camera');
    });
    document.getElementById('mode-import').addEventListener('click', function () {
      Camera.setMode('import');
      importInput.click();
    });
    document.getElementById('btn-fallback-import').addEventListener('click', function () {
      Camera.setMode('import');
      importInput.click();
    });

    importInput.addEventListener('change', function () {
      const file = importInput.files && importInput.files[0];
      if (!file) return;
      const preview = document.getElementById('imported-photo-preview');
      const url = URL.createObjectURL(file);
      preview.onload = function () {
        preview.classList.remove('hidden');
      };
      preview.src = url;
    });

    document.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (
          el.dataset.close === 'sheet-hidden-menu' &&
          el.classList.contains('sheet-backdrop') &&
          HiddenMenu.canCloseFromBackdrop &&
          !HiddenMenu.canCloseFromBackdrop()
        ) {
          return;
        }
        const target = document.getElementById(el.dataset.close);
        if (target) target.classList.add('hidden');
      });
    });
  }

  function init() {
    StatusBar.init();
    HiddenMenu.init();
    Sensors.init();
    Camera.syncUI();
    Camera.start();
    Gallery.refreshThumb();

    bindWatermarkSheet();
    bindGlobalEvents();
    Watermark.renderPreview();

    State.subscribe(function () {
      StatusBar.render();
      Watermark.renderPreview();
    });

    setInterval(function () {
      StatusBar.render();
      Watermark.renderPreview();
    }, 1000);
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.App = {
    toast: toast
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
