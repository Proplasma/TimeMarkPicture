(function (global) {
  'use strict';

  const State = global.TimeMark.State;
  const Sensors = global.TimeMark.Sensors;

  let logoImage = null;
  let lastLogoUrl = null;
  let previewMapCanvas = null;

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatDate(date, fmt) {
    const dd = pad(date.getDate());
    const mm = pad(date.getMonth() + 1);
    const yyyy = date.getFullYear();
    const HH = pad(date.getHours());
    const min = pad(date.getMinutes());
    const ss = pad(date.getSeconds());
    const days = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

    if (fmt === 'YYYY-MM-DD HH:mm:ss') return yyyy + '-' + mm + '-' + dd + ' ' + HH + ':' + min + ':' + ss;
    if (fmt === 'DD/MM/YYYY HH:mm') return dd + '/' + mm + '/' + yyyy + ' ' + HH + ':' + min;
    if (fmt === 'full_vn') return days[date.getDay()] + ', ' + dd + '/' + mm + '/' + yyyy + ' ' + HH + ':' + min + ':' + ss;
    return dd + '/' + mm + '/' + yyyy + ' ' + HH + ':' + min + ':' + ss;
  }

  function toDMS(val, isLat) {
    const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
    const abs = Math.abs(val);
    const d = Math.floor(abs);
    const mFloat = (abs - d) * 60;
    const m = Math.floor(mFloat);
    const s = ((mFloat - m) * 60).toFixed(1);
    return d + '°' + pad(m) + "'" + s + '"' + dir;
  }

  function formatCoords(lat, lng, coordFormat) {
    if (coordFormat === 'dms') {
      return toDMS(lat, true) + '  ' + toDMS(lng, false);
    }
    return lat.toFixed(6) + ', ' + lng.toFixed(6);
  }

  function syncLogoCache(url) {
    if (url === lastLogoUrl) return;
    lastLogoUrl = url;
    if (!url) {
      logoImage = null;
      return;
    }
    const img = new Image();
    img.onload = function () {
      logoImage = img;
    };
    img.src = url;
  }

  function renderPreview() {
    const overlay = document.getElementById('watermark-overlay');
    if (!overlay) return;
    const wm = State.get().watermark;
    const eff = Sensors.getEffectiveData();
    syncLogoCache(wm.logoDataUrl);

    overlay.className = 'watermark-overlay pos-' + wm.position + ' tpl-' + wm.templateId;
    overlay.style.fontSize = (11 * wm.fontScale).toFixed(1) + 'px';

    const bgRgba = 'rgba(12, 14, 18, ' + wm.bgOpacity + ')';
    const timeStr = formatDate(eff.date, wm.dateFormat);
    const coordStr = formatCoords(eff.lat, eff.lng, wm.coordFormat);

    const metaParts = [];
    if (wm.showAltitude && eff.alt !== null && eff.alt !== undefined) {
      metaParts.push('Độ cao: ' + Math.round(eff.alt) + 'm');
    }
    if (wm.showAltitude && eff.accuracy) {
      metaParts.push('±' + Math.round(eff.accuracy) + 'm');
    }
    if (wm.showCompass && eff.compassText) {
      metaParts.push('Hướng: ' + eff.compassText);
    }

    let mapHtml = '';
    if (wm.showMiniMap) {
      mapHtml = '<div class="wm-map-slot" id="wm-map-slot"></div>';
    }

    let headerHtml = '';
    if (wm.logoDataUrl || eff.projectTitle) {
      headerHtml = '<div class="wm-header-row">';
      if (wm.logoDataUrl) headerHtml += '<img class="wm-logo" src="' + wm.logoDataUrl + '" alt="" />';
      if (eff.projectTitle) headerHtml += '<span class="wm-project">' + escapeHtml(eff.projectTitle) + '</span>';
      headerHtml += '</div>';
    }

    const metaHtml = metaParts.length ? '<div class="wm-meta">' + escapeHtml(metaParts.join(' · ')) + '</div>' : '';
    const addrHtml = eff.address ? '<div class="wm-address">' + escapeHtml(eff.address) + '</div>' : '';
    const noteHtml = eff.note ? '<div class="wm-note">' + escapeHtml(eff.note) + '</div>' : '';

    overlay.innerHTML =
      '<div class="wm-box" style="background:' + bgRgba + '">' +
      mapHtml +
      '<div class="wm-info">' +
      headerHtml +
      '<div class="wm-time">' + escapeHtml(timeStr) + '</div>' +
      '<div class="wm-coords">' + escapeHtml(coordStr) + '</div>' +
      metaHtml +
      addrHtml +
      noteHtml +
      '</div>' +
      '</div>';

    if (wm.showMiniMap && global.TimeMark.MiniMap) {
      const slot = document.getElementById('wm-map-slot');
      if (slot) {
        if (!previewMapCanvas) {
          previewMapCanvas = document.createElement('canvas');
          previewMapCanvas.width = 136;
          previewMapCanvas.height = 136;
        }
        slot.appendChild(previewMapCanvas);
        global.TimeMark.MiniMap.draw(previewMapCanvas, eff.lat, eff.lng);
      }
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function computeSourceCrop(srcW, srcH, ratioStr) {
    if (ratioStr === 'full') return { sx: 0, sy: 0, sw: srcW, sh: srcH };
    let targetRatio = 3 / 4;
    if (ratioStr === '9:16') targetRatio = 9 / 16;
    else if (ratioStr === '1:1') targetRatio = 1;

    const srcRatio = srcW / srcH;
    let sw = srcW;
    let sh = srcH;
    let sx = 0;
    let sy = 0;

    if (srcRatio > targetRatio) {
      sw = Math.round(srcH * targetRatio);
      sx = Math.round((srcW - sw) / 2);
    } else if (srcRatio < targetRatio) {
      sh = Math.round(srcW / targetRatio);
      sy = Math.round((srcH - sh) / 2);
    }
    return { sx: sx, sy: sy, sw: sw, sh: sh };
  }

  function wrapLines(ctx, text, maxWidth) {
    if (!text) return [];
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (let i = 0; i < words.length; i++) {
      const test = current ? current + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = words[i];
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  async function renderStampedJpeg(sourceEl, isVideo) {
    const cam = State.get().camera;
    const wm = State.get().watermark;
    const eff = Sensors.getEffectiveData();
    syncLogoCache(wm.logoDataUrl);

    const srcW = isVideo ? sourceEl.videoWidth : sourceEl.naturalWidth;
    const srcH = isVideo ? sourceEl.videoHeight : sourceEl.naturalHeight;
    if (!srcW || !srcH) throw new Error('Nguồn ảnh chưa sẵn sàng');

    const crop = isVideo ? computeSourceCrop(srcW, srcH, cam.ratio) : { sx: 0, sy: 0, sw: srcW, sh: srcH };
    const canvas = document.createElement('canvas');
    canvas.width = crop.sw;
    canvas.height = crop.sh;
    const ctx = canvas.getContext('2d');

    ctx.drawImage(sourceEl, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);

    // Scale typography relative to output width
    const scale = (canvas.width / 380) * wm.fontScale;
    const padX = Math.round(12 * scale);
    const padY = Math.round(10 * scale);
    const margin = Math.round(14 * scale);
    const mapSize = wm.showMiniMap ? Math.round(74 * scale) : 0;
    const gap = mapSize ? Math.round(10 * scale) : 0;
    const maxBoxW = Math.min(canvas.width - margin * 2, Math.round(350 * scale));
    const textMaxW = maxBoxW - padX * 2 - mapSize - gap;

    const timeStr = formatDate(eff.date, wm.dateFormat);
    const coordStr = formatCoords(eff.lat, eff.lng, wm.coordFormat);
    const metaParts = [];
    if (wm.showAltitude && eff.alt !== null && eff.alt !== undefined) metaParts.push('Độ cao: ' + Math.round(eff.alt) + 'm');
    if (wm.showAltitude && eff.accuracy) metaParts.push('±' + Math.round(eff.accuracy) + 'm');
    if (wm.showCompass && eff.compassText) metaParts.push('Hướng: ' + eff.compassText);
    const metaStr = metaParts.join(' · ');

    const fTitle = Math.round(11 * scale);
    const fTime = Math.round(14.5 * scale);
    const fCoord = Math.round(10.5 * scale);
    const fMeta = Math.round(10 * scale);
    const fAddr = Math.round(10.5 * scale);

    ctx.font = '600 ' + fAddr + 'px sans-serif';
    const addrLines = wrapLines(ctx, eff.address, textMaxW);
    const noteLines = wrapLines(ctx, eff.note, textMaxW);

    const lines = [];
    if (eff.projectTitle || logoImage) {
      lines.push({ type: 'header', text: eff.projectTitle || '', h: Math.round(18 * scale), font: '700 ' + fTitle + 'px sans-serif', color: '#facc15' });
    }
    lines.push({ type: 'text', text: timeStr, h: Math.round(19 * scale), font: '800 ' + fTime + 'px sans-serif', color: '#ffffff' });
    lines.push({ type: 'text', text: coordStr, h: Math.round(14 * scale), font: '500 ' + fCoord + 'px monospace', color: '#f4f4f5' });
    if (metaStr) lines.push({ type: 'text', text: metaStr, h: Math.round(13.5 * scale), font: '400 ' + fMeta + 'px sans-serif', color: '#d4d4d8' });
    addrLines.forEach(function (l) {
      lines.push({ type: 'text', text: l, h: Math.round(13.5 * scale), font: '400 ' + fAddr + 'px sans-serif', color: '#ffffff' });
    });
    noteLines.forEach(function (l) {
      lines.push({ type: 'text', text: l, h: Math.round(13.5 * scale), font: 'italic 400 ' + fMeta + 'px sans-serif', color: '#fde68a' });
    });

    let measuredTextW = 0;
    lines.forEach(function (item) {
      ctx.font = item.font;
      let w = ctx.measureText(item.text).width;
      if (item.type === 'header' && logoImage) w += Math.round(28 * scale);
      if (w > measuredTextW) measuredTextW = w;
    });
    measuredTextW = Math.min(textMaxW, Math.ceil(measuredTextW));

    const textTotalH = lines.reduce(function (acc, l) { return acc + l.h; }, 0);
    const contentH = Math.max(mapSize, textTotalH);
    const boxW = padX * 2 + mapSize + gap + measuredTextW;
    const boxH = padY * 2 + contentH;

    let boxX = margin;
    let boxY = canvas.height - boxH - margin;
    if (wm.position === 'br') {
      boxX = canvas.width - boxW - margin;
      boxY = canvas.height - boxH - margin;
    } else if (wm.position === 'tl') {
      boxX = margin;
      boxY = margin;
    } else if (wm.position === 'tr') {
      boxX = canvas.width - boxW - margin;
      boxY = margin;
    }

    ctx.save();
    if (wm.templateId !== 'classic') {
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, Math.round(10 * scale));
      ctx.fillStyle = 'rgba(12, 14, 18, ' + wm.bgOpacity + ')';
      ctx.fill();
      if (wm.templateId === 'field') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(boxX, boxY + Math.round(4 * scale), Math.round(4 * scale), boxH - Math.round(8 * scale));
      }
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = Math.round(4 * scale);
    }

    if (wm.showMiniMap && global.TimeMark.MiniMap) {
      const mapCanvas = document.createElement('canvas');
      mapCanvas.width = mapSize;
      mapCanvas.height = mapSize;
      await global.TimeMark.MiniMap.draw(mapCanvas, eff.lat, eff.lng);
      const mapX = boxX + padX;
      const mapY = boxY + padY + Math.round((contentH - mapSize) / 2);
      ctx.save();
      drawRoundedRect(ctx, mapX, mapY, mapSize, mapSize, Math.round(7 * scale));
      ctx.clip();
      ctx.drawImage(mapCanvas, mapX, mapY, mapSize, mapSize);
      ctx.restore();
    }

    let curY = boxY + padY + Math.round((contentH - textTotalH) / 2);
    const textX = boxX + padX + mapSize + gap;
    ctx.textBaseline = 'top';

    lines.forEach(function (item) {
      ctx.font = item.font;
      ctx.fillStyle = item.color;
      if (item.type === 'header' && logoImage) {
        const lh = Math.round(15 * scale);
        const lw = Math.round((logoImage.naturalWidth / logoImage.naturalHeight) * lh);
        ctx.drawImage(logoImage, textX, curY, lw, lh);
        if (item.text) ctx.fillText(item.text, textX + lw + Math.round(6 * scale), curY + Math.round(2 * scale));
      } else {
        ctx.fillText(item.text, textX, curY);
      }
      curY += item.h;
    });
    ctx.restore();

    const rawBlob = await new Promise(function (resolve) {
      canvas.toBlob(resolve, 'image/jpeg', 0.92);
    });

    let finalBlob = rawBlob;
    if (global.TimeMark.Exif && rawBlob) {
      const buf = await rawBlob.arrayBuffer();
      const injected = global.TimeMark.Exif.insert(buf, {
        date: eff.date,
        lat: eff.lat,
        lng: eff.lng,
        alt: eff.alt
      });
      finalBlob = new Blob([injected], { type: 'image/jpeg' });
    }

    // Create thumbnail for session gallery
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 180;
    thumbCanvas.height = Math.round((canvas.height / canvas.width) * 180);
    thumbCanvas.getContext('2d').drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);

    return {
      blob: finalBlob,
      thumbnailDataUrl: thumbCanvas.toDataURL('image/jpeg', 0.75),
      displayTime: timeStr,
      lat: eff.lat,
      lng: eff.lng,
      address: eff.address
    };
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.Watermark = {
    renderPreview: renderPreview,
    renderStampedJpeg: renderStampedJpeg,
    formatDate: formatDate
  };
})(window);
