(function (global) {
  'use strict';

  const State = global.TimeMark.State;
  const Sensors = global.TimeMark.Sensors;

  let activeTab = 'override';
  let lastOpenedAt = 0;

  function toLocalInputValue(date) {
    const pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return (
      date.getFullYear() +
      '-' + pad(date.getMonth() + 1) +
      '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) +
      ':' + pad(date.getMinutes())
    );
  }

  function renderOverrideTab() {
    const d = State.get().data;
    const effDate = State.getEffectiveDate();
    return (
      '<div class="section-card">' +
      '  <div class="section-card-title"><span>Thời gian</span></div>' +
      '  <div class="chip-group" id="hm-time-mode">' +
      '    <button type="button" class="chip ' + (d.timeMode === 'auto' ? 'active' : '') + '" data-tmode="auto">Tự động</button>' +
      '    <button type="button" class="chip ' + (d.timeMode === 'manual_freeze' ? 'active' : '') + '" data-tmode="manual_freeze">Đóng băng</button>' +
      '    <button type="button" class="chip ' + (d.timeMode === 'manual_tick' ? 'active' : '') + '" data-tmode="manual_tick">Chạy tiếp</button>' +
      '  </div>' +
      '  <div class="form-group">' +
      '    <label for="hm-datetime">Mốc ngày &amp; giờ tùy chỉnh</label>' +
      '    <input id="hm-datetime" type="datetime-local" value="' + toLocalInputValue(effDate) + '" />' +
      '  </div>' +
      '</div>' +

      '<div class="section-card">' +
      '  <div class="section-card-title"><span>Tọa độ GPS &amp; Độ cao</span>' +
      '    <button type="button" id="hm-use-live-gps" class="btn-secondary" style="padding:4px 10px;font-size:11px">Lấy GPS thực</button>' +
      '  </div>' +
      '  <div class="chip-group" id="hm-loc-mode">' +
      '    <button type="button" class="chip ' + (d.locationMode === 'auto' ? 'active' : '') + '" data-lmode="auto">Tự động</button>' +
      '    <button type="button" class="chip ' + (d.locationMode === 'manual' ? 'active' : '') + '" data-lmode="manual">Thủ công</button>' +
      '  </div>' +
      '  <div class="form-row">' +
      '    <div class="form-group flex-1"><label>Vĩ độ (Lat)</label><input id="hm-lat" type="number" step="0.000001" value="' + d.manualLat + '" /></div>' +
      '    <div class="form-group flex-1"><label>Kinh độ (Lng)</label><input id="hm-lng" type="number" step="0.000001" value="' + d.manualLng + '" /></div>' +
      '    <div class="form-group" style="width:76px"><label>Cao (m)</label><input id="hm-alt" type="number" step="1" value="' + d.manualAlt + '" /></div>' +
      '  </div>' +
      '</div>' +

      '<div class="section-card">' +
      '  <div class="section-card-title"><span>Địa chỉ &amp; La bàn</span>' +
      '    <button type="button" id="hm-lookup-addr" class="btn-secondary" style="padding:4px 10px;font-size:11px">Tra từ tọa độ</button>' +
      '  </div>' +
      '  <div class="chip-group" id="hm-addr-mode">' +
      '    <button type="button" class="chip ' + (d.addressMode === 'auto' ? 'active' : '') + '" data-amode="auto">Địa chỉ tự động</button>' +
      '    <button type="button" class="chip ' + (d.addressMode === 'manual' ? 'active' : '') + '" data-amode="manual">Nhập thủ công</button>' +
      '  </div>' +
      '  <div class="form-group"><input id="hm-address" type="text" placeholder="Nhập địa chỉ hiển thị trên ảnh..." value="' + escapeAttr(d.manualAddress) + '" /></div>' +
      '  <div class="form-row">' +
      '    <div class="form-group flex-1">' +
      '      <label>La bàn</label>' +
      '      <select id="hm-heading-mode">' +
      '        <option value="auto" ' + (d.headingMode === 'auto' ? 'selected' : '') + '>Tự động</option>' +
      '        <option value="manual" ' + (d.headingMode === 'manual' ? 'selected' : '') + '>Thủ công</option>' +
      '      </select>' +
      '    </div>' +
      '    <div class="form-group flex-1"><label>Góc (0–359°)</label><input id="hm-heading" type="number" min="0" max="359" value="' + d.manualHeading + '" /></div>' +
      '  </div>' +
      '</div>'
    );
  }

  function renderPresetsTab() {
    const presets = State.loadPresets();
    let listHtml = '';
    if (!presets.length) {
      listHtml = '<div class="empty-state">Chưa có hồ sơ địa điểm nào được lưu.</div>';
    } else {
      listHtml = presets
        .map(function (p) {
          return (
            '<div class="preset-item">' +
            '  <div class="preset-meta">' +
            '    <div class="preset-name">' + escapeHtml(p.name) + '</div>' +
            '    <div class="preset-sub">' + escapeHtml(p.address || (p.lat + ', ' + p.lng)) + '</div>' +
            '  </div>' +
            '  <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px" data-apply-preset="' + p.id + '">Dùng</button>' +
            '  <button type="button" class="btn-danger-outline" style="padding:6px 10px;font-size:12px" data-del-preset="' + p.id + '">Xóa</button>' +
            '</div>'
          );
        })
        .join('');
    }

    return (
      '<div class="section-card">' +
      '  <div class="section-card-title"><span>Lưu thông số hiện tại thành Hồ sơ</span></div>' +
      '  <div class="form-row">' +
      '    <input id="hm-preset-name" class="flex-1" type="text" placeholder="Tên hồ sơ (VD: Công trình Q1)" maxlength="40" />' +
      '    <button id="hm-save-preset" type="button" class="btn-primary">Lưu</button>' +
      '  </div>' +
      '</div>' +
      '<div class="section-card">' +
      '  <div class="section-card-title"><span>Danh sách hồ sơ (' + presets.length + ')</span></div>' +
      listHtml +
      '</div>'
    );
  }

  function renderStatusBarTab() {
    const sb = State.get().statusBar;
    return (
      '<div class="section-card">' +
      '  <div class="switch-list" style="padding:0;background:transparent">' +
      '    <label class="switch-item"><span>Đồng bộ giờ Status Bar theo giờ ghi đè</span><input id="sb-sync-time" type="checkbox" ' + (sb.syncTimeWithOverride ? 'checked' : '') + ' /></label>' +
      '    <label class="switch-item"><span>Đọc % pin thực của máy</span><input id="sb-real-bat" type="checkbox" ' + (sb.useRealBattery ? 'checked' : '') + ' /></label>' +
      '    <label class="switch-item"><span>Hiển thị tia sét đang sạc</span><input id="sb-force-chg" type="checkbox" ' + (sb.forceCharging ? 'checked' : '') + ' /></label>' +
      '    <label class="switch-item"><span>Hiển thị icon Rung / Im lặng</span><input id="sb-vibrate" type="checkbox" ' + (sb.showVibrateIcon ? 'checked' : '') + ' /></label>' +
      '    <label class="switch-item"><span>Hiển thị icon Wi-Fi</span><input id="sb-wifi-on" type="checkbox" ' + (sb.wifiEnabled ? 'checked' : '') + ' /></label>' +
      '  </div>' +
      '  <div class="form-group">' +
      '    <label>Pin dự phòng / cố định (<span id="sb-bat-val">' + sb.fallbackBattery + '</span>%)</label>' +
      '    <input id="sb-fallback-bat" type="range" min="1" max="100" value="' + sb.fallbackBattery + '" />' +
      '  </div>' +
      '  <div class="form-row">' +
      '    <div class="form-group flex-1"><label>Số SIM</label><select id="sb-sim-count"><option value="1" ' + (sb.simCount === 1 ? 'selected' : '') + '>1 SIM</option><option value="2" ' + (sb.simCount === 2 ? 'selected' : '') + '>2 SIM</option></select></div>' +
      '    <div class="form-group flex-1"><label>Nhãn mạng</label><select id="sb-net-label">' +
      '      <option value="5G" ' + (sb.networkLabel === '5G' ? 'selected' : '') + '>5G</option>' +
      '      <option value="LTE" ' + (sb.networkLabel === 'LTE' ? 'selected' : '') + '>LTE</option>' +
      '      <option value="4G" ' + (sb.networkLabel === '4G' ? 'selected' : '') + '>4G</option>' +
      '      <option value="none" ' + (sb.networkLabel === 'none' ? 'selected' : '') + '>Ẩn</option>' +
      '    </select></div>' +
      '  </div>' +
      '  <div class="form-row">' +
      '    <div class="form-group flex-1"><label>Sóng SIM 1 (0–4)</label><input id="sb-sim1" type="number" min="0" max="4" value="' + sb.sim1Bars + '" /></div>' +
      '    <div class="form-group flex-1"><label>Sóng SIM 2 (0–4)</label><input id="sb-sim2" type="number" min="0" max="4" value="' + sb.sim2Bars + '" /></div>' +
      '    <div class="form-group flex-1"><label>Wi-Fi (1–4)</label><input id="sb-wifi-lvl" type="number" min="1" max="4" value="' + sb.wifiLevel + '" /></div>' +
      '  </div>' +
      '</div>'
    );
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/"/g, '&quot;');
  }

  function bindTabEvents() {
    const body = document.getElementById('hidden-menu-body');
    if (activeTab === 'override') {
      body.querySelectorAll('#hm-time-mode .chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const mode = btn.dataset.tmode;
          const dtInput = document.getElementById('hm-datetime');
          const ts = dtInput && dtInput.value ? new Date(dtInput.value).getTime() : Date.now();
          State.update('data', {
            timeMode: mode,
            manualTimestamp: ts,
            manualBaseRealTime: Date.now()
          });
          renderBody();
        });
      });

      const dtEl = document.getElementById('hm-datetime');
      if (dtEl) {
        dtEl.addEventListener('change', function () {
          const ts = new Date(dtEl.value).getTime();
          if (!Number.isNaN(ts)) {
            const curMode = State.get().data.timeMode;
            State.update('data', {
              timeMode: curMode === 'auto' ? 'manual_freeze' : curMode,
              manualTimestamp: ts,
              manualBaseRealTime: Date.now()
            });
            renderBody();
          }
        });
      }

      body.querySelectorAll('#hm-loc-mode .chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          State.update('data', { locationMode: btn.dataset.lmode });
          renderBody();
        });
      });

      ['hm-lat', 'hm-lng', 'hm-alt'].forEach(function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('change', function () {
          State.update('data', {
            locationMode: 'manual',
            manualLat: Number(document.getElementById('hm-lat').value),
            manualLng: Number(document.getElementById('hm-lng').value),
            manualAlt: Number(document.getElementById('hm-alt').value)
          });
          renderBody();
        });
      });

      const liveGpsBtn = document.getElementById('hm-use-live-gps');
      if (liveGpsBtn) {
        liveGpsBtn.addEventListener('click', function () {
          const live = Sensors.getLive();
          if (live.lat !== null) {
            State.update('data', {
              manualLat: live.lat,
              manualLng: live.lng,
              manualAlt: live.alt !== null ? Math.round(live.alt) : 10
            });
            renderBody();
          } else if (global.TimeMark.App) {
            global.TimeMark.App.toast('Chưa có tín hiệu GPS thực');
          }
        });
      }

      body.querySelectorAll('#hm-addr-mode .chip').forEach(function (btn) {
        btn.addEventListener('click', function () {
          State.update('data', { addressMode: btn.dataset.amode });
          renderBody();
        });
      });

      const addrInput = document.getElementById('hm-address');
      if (addrInput) {
        addrInput.addEventListener('input', function () {
          State.update('data', { addressMode: 'manual', manualAddress: addrInput.value });
        });
      }

      const lookupBtn = document.getElementById('hm-lookup-addr');
      if (lookupBtn) {
        lookupBtn.addEventListener('click', async function () {
          const lat = Number(document.getElementById('hm-lat').value);
          const lng = Number(document.getElementById('hm-lng').value);
          lookupBtn.textContent = 'Đang tìm...';
          const addr = await Sensors.reverseGeocode(lat, lng);
          if (addr) {
            State.update('data', { addressMode: 'manual', manualAddress: addr });
            renderBody();
          } else {
            lookupBtn.textContent = 'Tra từ tọa độ';
          }
        });
      }

      const hMode = document.getElementById('hm-heading-mode');
      const hVal = document.getElementById('hm-heading');
      if (hMode) hMode.addEventListener('change', function () { State.update('data', { headingMode: hMode.value }); });
      if (hVal) hVal.addEventListener('change', function () { State.update('data', { headingMode: 'manual', manualHeading: Number(hVal.value) }); });
    } else if (activeTab === 'presets') {
      const saveBtn = document.getElementById('hm-save-preset');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          const nameInput = document.getElementById('hm-preset-name');
          const name = (nameInput.value || '').trim();
          if (!name) return;
          const d = State.get().data;
          const eff = Sensors.getEffectiveData();
          const list = State.loadPresets();
          list.unshift({
            id: 'p_' + Date.now(),
            name: name,
            lat: eff.lat,
            lng: eff.lng,
            alt: eff.alt || 10,
            address: d.addressMode === 'manual' ? d.manualAddress : eff.address,
            note: d.note,
            projectTitle: d.projectTitle
          });
          State.savePresets(list);
          renderBody();
        });
      }

      body.querySelectorAll('[data-apply-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const list = State.loadPresets();
          const found = list.find(function (p) { return p.id === btn.dataset.applyPreset; });
          if (!found) return;
          State.update('data', {
            locationMode: 'manual',
            manualLat: found.lat,
            manualLng: found.lng,
            manualAlt: found.alt,
            addressMode: 'manual',
            manualAddress: found.address,
            note: found.note || '',
            projectTitle: found.projectTitle || ''
          });
          if (global.TimeMark.App) global.TimeMark.App.toast('Đã áp dụng hồ sơ: ' + found.name);
        });
      });

      body.querySelectorAll('[data-del-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const list = State.loadPresets().filter(function (p) { return p.id !== btn.dataset.delPreset; });
          State.savePresets(list);
          renderBody();
        });
      });
    } else if (activeTab === 'statusbar') {
      const bindCheck = function (id, key) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', function () {
          const patch = {};
          patch[key] = el.checked;
          State.update('statusBar', patch);
        });
      };
      bindCheck('sb-sync-time', 'syncTimeWithOverride');
      bindCheck('sb-real-bat', 'useRealBattery');
      bindCheck('sb-force-chg', 'forceCharging');
      bindCheck('sb-vibrate', 'showVibrateIcon');
      bindCheck('sb-wifi-on', 'wifiEnabled');

      const batRange = document.getElementById('sb-fallback-bat');
      if (batRange) {
        batRange.addEventListener('input', function () {
          document.getElementById('sb-bat-val').textContent = batRange.value;
          State.update('statusBar', { fallbackBattery: Number(batRange.value) });
        });
      }

      const simCount = document.getElementById('sb-sim-count');
      if (simCount) simCount.addEventListener('change', function () { State.update('statusBar', { simCount: Number(simCount.value) }); });

      const netLabel = document.getElementById('sb-net-label');
      if (netLabel) netLabel.addEventListener('change', function () { State.update('statusBar', { networkLabel: netLabel.value }); });

      const sim1 = document.getElementById('sb-sim1');
      if (sim1) sim1.addEventListener('change', function () { State.update('statusBar', { sim1Bars: Number(sim1.value) }); });

      const sim2 = document.getElementById('sb-sim2');
      if (sim2) sim2.addEventListener('change', function () { State.update('statusBar', { sim2Bars: Number(sim2.value) }); });

      const wifiLvl = document.getElementById('sb-wifi-lvl');
      if (wifiLvl) wifiLvl.addEventListener('change', function () { State.update('statusBar', { wifiLevel: Number(wifiLvl.value) }); });
    }
  }

  function renderBody() {
    const body = document.getElementById('hidden-menu-body');
    if (!body) return;
    if (activeTab === 'override') body.innerHTML = renderOverrideTab();
    else if (activeTab === 'presets') body.innerHTML = renderPresetsTab();
    else body.innerHTML = renderStatusBarTab();
    bindTabEvents();
  }

  function initTabs() {
    document.querySelectorAll('#sheet-hidden-menu .htab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeTab = tab.dataset.htab;
        document.querySelectorAll('#sheet-hidden-menu .htab').forEach(function (t) {
          t.classList.toggle('active', t === tab);
        });
        renderBody();
      });
    });
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.HiddenMenu = {
    init: initTabs,
    open: function () {
      lastOpenedAt = Date.now();
      renderBody();
      document.getElementById('sheet-hidden-menu').classList.remove('hidden');
    },
    canCloseFromBackdrop: function () {
      return Date.now() - lastOpenedAt > 350;
    }
  };
})(window);
