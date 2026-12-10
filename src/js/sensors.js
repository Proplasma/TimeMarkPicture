(function (global) {
  'use strict';

  const State = global.TimeMark.State;

  const live = {
    lat: null,
    lng: null,
    alt: null,
    accuracy: null,
    heading: null,
    address: '',
    lastGeocodeKey: ''
  };

  const geocodeCache = {};
  let watchId = null;
  let geocodeTimer = null;

  function formatCompassDir(deg) {
    if (deg === null || deg === undefined || Number.isNaN(deg)) return '';
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
    return Math.round(((deg % 360) + 360) % 360) + '° ' + dirs[idx];
  }

  async function reverseGeocode(lat, lng) {
    const key = lat.toFixed(4) + ',' + lng.toFixed(4);
    if (geocodeCache[key]) return geocodeCache[key];
    if (!navigator.onLine) return '';

    try {
      const url =
        'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
        encodeURIComponent(lat) +
        '&lon=' +
        encodeURIComponent(lng) +
        '&accept-language=vi';
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) return '';
      const json = await res.json();
      const addr = json.address || {};
      const parts = [
        addr.house_number && addr.road
          ? addr.house_number + ' ' + addr.road
          : addr.road || addr.neighbourhood || addr.suburb,
        addr.quarter || addr.village || addr.town || addr.city_district,
        addr.city || addr.state || addr.province
      ].filter(Boolean);
      const formatted = parts.length ? parts.join(', ') : json.display_name || '';
      if (formatted) geocodeCache[key] = formatted;
      return formatted;
    } catch (_) {
      return '';
    }
  }

  function scheduleGeocode(lat, lng) {
    const key = lat.toFixed(4) + ',' + lng.toFixed(4);
    if (key === live.lastGeocodeKey) return;
    live.lastGeocodeKey = key;
    clearTimeout(geocodeTimer);
    geocodeTimer = setTimeout(async function () {
      const addr = await reverseGeocode(lat, lng);
      if (addr) live.address = addr;
    }, 600);
  }

  function startGPS() {
    if (!('geolocation' in navigator) || !window.isSecureContext) return;
    if (watchId !== null) return;
    watchId = navigator.geolocation.watchPosition(
      function (pos) {
        live.lat = pos.coords.latitude;
        live.lng = pos.coords.longitude;
        live.alt = pos.coords.altitude;
        live.accuracy = pos.coords.accuracy;
        if (typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading)) {
          live.heading = pos.coords.heading;
        }
        scheduleGeocode(live.lat, live.lng);
      },
      function () {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
    );
  }

  function handleOrientation(ev) {
    if (typeof ev.webkitCompassHeading === 'number') {
      live.heading = ev.webkitCompassHeading;
    } else if (ev.alpha !== null && typeof ev.alpha === 'number') {
      live.heading = (360 - ev.alpha) % 360;
    }
  }

  function startCompass() {
    if (typeof DeviceOrientationEvent === 'undefined') return;
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      // iOS requires user gesture; attached lazily on first tap if needed
      return;
    }
    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);
  }

  function getEffectiveData() {
    const d = State.get().data;
    const date = State.getEffectiveDate();
    const lat = d.locationMode === 'manual' ? d.manualLat : (live.lat !== null ? live.lat : d.manualLat);
    const lng = d.locationMode === 'manual' ? d.manualLng : (live.lng !== null ? live.lng : d.manualLng);
    const alt = d.locationMode === 'manual' ? d.manualAlt : (live.alt !== null ? live.alt : d.manualAlt);
    const accuracy = d.locationMode === 'manual' ? 4 : (live.accuracy !== null ? live.accuracy : null);
    const heading = d.headingMode === 'manual' ? d.manualHeading : live.heading;

    let address = '';
    if (d.addressMode === 'manual') {
      address = d.manualAddress;
    } else {
      address = live.address || d.manualAddress || 'Đang xác định vị trí...';
    }

    return {
      date: date,
      lat: lat,
      lng: lng,
      alt: alt,
      accuracy: accuracy,
      heading: heading,
      compassText: formatCompassDir(heading),
      address: address,
      note: d.note,
      projectTitle: d.projectTitle
    };
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.Sensors = {
    init: function () {
      startGPS();
      startCompass();
    },
    getLive: function () {
      return live;
    },
    getEffectiveData: getEffectiveData,
    reverseGeocode: reverseGeocode,
    formatCompassDir: formatCompassDir
  };
})(window);
