(function (global) {
  'use strict';

  const DB_NAME = 'TimeMarkGalleryDB';
  const STORE_NAME = 'photos';
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }

  async function savePhoto(record) {
    try {
      const db = await openDB();
      return await new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.add({
          createdAt: Date.now(),
          displayTime: record.displayTime,
          lat: record.lat,
          lng: record.lng,
          address: record.address,
          blob: record.blob,
          thumbnailDataUrl: record.thumbnailDataUrl
        });
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    } catch (_) {
      return null;
    }
  }

  async function listPhotos() {
    try {
      const db = await openDB();
      return await new Promise(function (resolve) {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = function () {
          const rows = req.result || [];
          rows.sort(function (a, b) { return b.createdAt - a.createdAt; });
          resolve(rows);
        };
        req.onerror = function () { resolve([]); };
      });
    } catch (_) {
      return [];
    }
  }

  async function deletePhoto(id) {
    try {
      const db = await openDB();
      await new Promise(function (resolve) {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = resolve;
      });
    } catch (_) {}
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  async function refreshThumb() {
    const rows = await listPhotos();
    const thumb = document.getElementById('gallery-thumb');
    const emptyIcon = document.getElementById('gallery-empty-icon');
    if (!thumb || !emptyIcon) return;

    if (rows.length > 0 && rows[0].thumbnailDataUrl) {
      thumb.src = rows[0].thumbnailDataUrl;
      thumb.classList.remove('hidden');
      emptyIcon.classList.add('hidden');
    } else {
      thumb.classList.add('hidden');
      emptyIcon.classList.remove('hidden');
    }
  }

  async function renderModal() {
    const rows = await listPhotos();
    const grid = document.getElementById('gallery-grid');
    const empty = document.getElementById('gallery-empty');
    const countEl = document.getElementById('gallery-count');
    countEl.textContent = String(rows.length);

    if (!rows.length) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    grid.innerHTML = rows
      .map(function (r) {
        return (
          '<div class="gallery-card">' +
          '  <img src="' + r.thumbnailDataUrl + '" alt="" />' +
          '  <div class="gallery-card-footer">' +
          '    <span class="gallery-card-time">' + r.displayTime + '</span>' +
          '    <div style="display:flex;gap:4px">' +
          '      <button type="button" class="btn-primary" style="padding:4px 8px;font-size:11px" data-dl-id="' + r.id + '">Tải</button>' +
          '      <button type="button" class="btn-danger-outline" style="padding:4px 7px;font-size:11px" data-rm-id="' + r.id + '">Xóa</button>' +
          '    </div>' +
          '  </div>' +
          '</div>'
        );
      })
      .join('');

    grid.querySelectorAll('[data-dl-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const item = rows.find(function (r) { return r.id === Number(btn.dataset.dlId); });
        if (item && item.blob) triggerDownload(item.blob, 'TimeMark_' + item.createdAt + '.jpg');
      });
    });

    grid.querySelectorAll('[data-rm-id]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        await deletePhoto(Number(btn.dataset.rmId));
        await refreshThumb();
        await renderModal();
      });
    });
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.Gallery = {
    savePhoto: savePhoto,
    triggerDownload: triggerDownload,
    refreshThumb: refreshThumb,
    openModal: async function () {
      await renderModal();
      document.getElementById('modal-gallery').classList.remove('hidden');
    }
  };
})(window);
