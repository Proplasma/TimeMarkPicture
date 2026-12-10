(function (global) {
  'use strict';

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatExifDate(date) {
    return (
      date.getFullYear() +
      ':' + pad(date.getMonth() + 1) +
      ':' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) +
      ':' + pad(date.getMinutes()) +
      ':' + pad(date.getSeconds())
    );
  }

  function toDmsRationals(decimal) {
    const abs = Math.abs(decimal);
    const deg = Math.floor(abs);
    const minFloat = (abs - deg) * 60;
    const min = Math.floor(minFloat);
    const sec = Math.round((minFloat - min) * 60 * 100);
    return [
      [deg, 1],
      [min, 1],
      [sec, 100]
    ];
  }

  function buildExifSegment(meta) {
    const date = meta.date || new Date();
    const dateStr = formatExifDate(date);
    const lat = Number(meta.lat) || 0;
    const lng = Number(meta.lng) || 0;
    const alt = meta.alt !== null && meta.alt !== undefined ? Number(meta.alt) : 0;

    const bytes = [];
    function pushU8(v) { bytes.push(v & 0xff); }
    function pushU16LE(v) { bytes.push(v & 0xff, (v >> 8) & 0xff); }
    function pushU32LE(v) {
      bytes.push(v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >> 24) & 0xff);
    }
    function setU32LE(idx, v) {
      bytes[idx] = v & 0xff;
      bytes[idx + 1] = (v >> 8) & 0xff;
      bytes[idx + 2] = (v >> 16) & 0xff;
      bytes[idx + 3] = (v >> 24) & 0xff;
    }
    function pushAscii(str) {
      for (let i = 0; i < str.length; i++) pushU8(str.charCodeAt(i));
      pushU8(0);
    }

    // TIFF Header (Little-Endian)
    pushU8(0x49); pushU8(0x49); // "II"
    pushU16LE(42);
    pushU32LE(8); // Offset to IFD0

    const pendingData = [];
    function writeIfd(entries, nextIfdOffsetPos) {
      const count = entries.length;
      pushU16LE(count);
      entries.forEach(function (e) {
        pushU16LE(e.tag);
        pushU16LE(e.type);
        pushU32LE(e.count);
        if (e.inline !== undefined) {
          pushU32LE(e.inline);
        } else {
          const offsetPos = bytes.length;
          pushU32LE(0);
          pendingData.push({ offsetPos: offsetPos, writer: e.writer });
        }
      });
      const nextPos = bytes.length;
      pushU32LE(0);
      if (nextIfdOffsetPos !== null) {
        setU32LE(nextIfdOffsetPos, nextPos);
      }
      return nextPos;
    }

    function flushPending() {
      while (pendingData.length) {
        const item = pendingData.shift();
        setU32LE(item.offsetPos, bytes.length);
        item.writer();
      }
    }

    // IFD0
    const exifPtrEntryIdx = { pos: 0 };
    const gpsPtrEntryIdx = { pos: 0 };

    const ifd0Entries = [
      { tag: 0x010f, type: 2, count: 8, writer: function () { pushAscii('samsung'); } },
      { tag: 0x0110, type: 2, count: 7, writer: function () { pushAscii('Galaxy'); } },
      { tag: 0x0112, type: 3, count: 1, inline: 1 }, // Orientation
      { tag: 0x0131, type: 2, count: 16, writer: function () { pushAscii('TimeMark Camera'); } },
      { tag: 0x0132, type: 2, count: dateStr.length + 1, writer: function () { pushAscii(dateStr); } },
      { tag: 0x8769, type: 4, count: 1, inline: 0 }, // ExifIFD pointer
      { tag: 0x8825, type: 4, count: 1, inline: 0 }  // GPSInfoIFD pointer
    ];

    writeIfd(ifd0Entries, null);
    // Locate ExifIFD & GPSInfoIFD value positions in IFD0
    // IFD0 starts at offset 8, 2 bytes count, each entry 12 bytes, value at +8
    exifPtrEntryIdx.pos = 8 + 2 + 5 * 12 + 8;
    gpsPtrEntryIdx.pos = 8 + 2 + 6 * 12 + 8;
    flushPending();

    // ExifIFD
    setU32LE(exifPtrEntryIdx.pos, bytes.length);
    writeIfd([
      { tag: 0x9003, type: 2, count: dateStr.length + 1, writer: function () { pushAscii(dateStr); } },
      { tag: 0x9004, type: 2, count: dateStr.length + 1, writer: function () { pushAscii(dateStr); } }
    ], null);
    flushPending();

    // GPSInfoIFD
    setU32LE(gpsPtrEntryIdx.pos, bytes.length);
    const latRef = lat >= 0 ? 'N' : 'S';
    const lngRef = lng >= 0 ? 'E' : 'W';
    const latDms = toDmsRationals(lat);
    const lngDms = toDmsRationals(lng);
    const altRef = alt < 0 ? 1 : 0;
    const altNum = Math.round(Math.abs(alt) * 10);
    const utcDateStr =
      date.getUTCFullYear() + ':' + pad(date.getUTCMonth() + 1) + ':' + pad(date.getUTCDate());

    writeIfd([
      { tag: 0x0000, type: 1, count: 4, inline: 0x00000302 }, // GPSVersionID 2.3.0.0
      { tag: 0x0001, type: 2, count: 2, inline: latRef.charCodeAt(0) },
      {
        tag: 0x0002,
        type: 5,
        count: 3,
        writer: function () {
          latDms.forEach(function (r) { pushU32LE(r[0]); pushU32LE(r[1]); });
        }
      },
      { tag: 0x0003, type: 2, count: 2, inline: lngRef.charCodeAt(0) },
      {
        tag: 0x0004,
        type: 5,
        count: 3,
        writer: function () {
          lngDms.forEach(function (r) { pushU32LE(r[0]); pushU32LE(r[1]); });
        }
      },
      { tag: 0x0005, type: 1, count: 1, inline: altRef },
      {
        tag: 0x0006,
        type: 5,
        count: 1,
        writer: function () { pushU32LE(altNum); pushU32LE(10); }
      },
      {
        tag: 0x0007,
        type: 5,
        count: 3,
        writer: function () {
          pushU32LE(date.getUTCHours()); pushU32LE(1);
          pushU32LE(date.getUTCMinutes()); pushU32LE(1);
          pushU32LE(date.getUTCSeconds()); pushU32LE(1);
        }
      },
      {
        tag: 0x001d,
        type: 2,
        count: utcDateStr.length + 1,
        writer: function () { pushAscii(utcDateStr); }
      }
    ], null);
    flushPending();

    // Wrap in APP1: 0xFF 0xE1 [length_be] "Exif\0\0" [tiff...]
    const totalLen = 2 + 6 + bytes.length;
    const app1 = new Uint8Array(2 + totalLen);
    app1[0] = 0xff;
    app1[1] = 0xe1;
    app1[2] = (totalLen >> 8) & 0xff;
    app1[3] = totalLen & 0xff;
    app1[4] = 0x45; // E
    app1[5] = 0x78; // x
    app1[6] = 0x69; // i
    app1[7] = 0x66; // f
    app1[8] = 0x00;
    app1[9] = 0x00;
    app1.set(bytes, 10);
    return app1;
  }

  function insert(arrayBuffer, meta) {
    const src = new Uint8Array(arrayBuffer);
    if (src.length < 4 || src[0] !== 0xff || src[1] !== 0xd8) {
      return arrayBuffer;
    }

    const app1 = buildExifSegment(meta);
    const rest = src.subarray(2);
    const out = new Uint8Array(2 + app1.length + rest.length);
    out[0] = 0xff;
    out[1] = 0xd8;
    out.set(app1, 2);
    out.set(rest, 2 + app1.length);
    return out.buffer;
  }

  global.TimeMark = global.TimeMark || {};
  global.TimeMark.Exif = {
    insert: insert
  };
})(window);
