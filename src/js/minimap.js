(function (global) {
  'use strict';

  const tileCache = {};
  const ZOOM = 16;

  function latLngToTile(lat, lng, zoom) {
    const n = Math.pow(2, zoom);
    const xFloat = ((lng + 180) / 360) * n;
    const latRad = (lat * Math.PI) / 180;
    const yFloat =
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    return {
      x: Math.floor(xFloat),
      y: Math.floor(yFloat),
      fracX: xFloat - Math.floor(xFloat),
      fracY: yFloat - Math.floor(yFloat)
    };
  }

  function loadTile(x, y, z) {
    const key = z + '/' + x + '/' + y;
    if (tileCache[key] && tileCache[key].complete && tileCache[key].naturalWidth > 0) {
      return Promise.resolve(tileCache[key]);
    }
    if (!navigator.onLine) return Promise.resolve(null);

    return new Promise(function (resolve) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let done = false;
      const timer = setTimeout(function () {
        if (!done) {
          done = true;
          resolve(null);
        }
      }, 2500);

      img.onload = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        tileCache[key] = img;
        resolve(img);
      };
      img.onerror = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(null);
      };
      img.src = 'https://basemaps.cartocdn.com/rastertiles/voyager/' + key + '.png';
    });
  }

  function drawOfflineGrid(ctx, w, h) {
    ctx.fillStyle = '#1b2432';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    const step = Math.max(12, Math.round(w / 5));
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Radar rings
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.38, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawPin(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.max(4, w * 0.08);

    // Outer pulse ring
    ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Pin dot
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, w * 0.025);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  async function draw(canvas, lat, lng) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    drawOfflineGrid(ctx, w, h);

    const t = latLngToTile(lat, lng, ZOOM);
    const tileImg = await loadTile(t.x, t.y, ZOOM);
    if (tileImg) {
      // Draw tile centered on the exact fractional coordinate
      const tileDrawSize = Math.max(w, h) * 1.4;
      const dx = w / 2 - t.fracX * tileDrawSize;
      const dy = h / 2 - t.fracY * tileDrawSize;
      ctx.drawImage(tileImg, dx, dy, tileDrawSize, tileDrawSize);
    }

    drawPin(ctx, w, h);
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.MiniMap = {
    draw: draw
  };
})(window);
