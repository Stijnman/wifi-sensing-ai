// Convert captures to elapsed seconds and mean channel magnitude. Discard metadata.
globalThis.parseCSI = function parseCSI(text) {
  "use strict";
  if (typeof text !== "string" || text.length > 5 * 1024 * 1024) {
    throw new Error("Choose a text capture up to 5 MiB.");
  }

  const frames = [];
  let format, header, divisor = 1, start, previous, offset = 0;
  let lineNo = 0;
  function fail(reason) {
    throw new Error(`Line ${lineNo}: ${reason}`);
  }
  function number(value) {
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value?.trim())
        || !Number.isFinite(Number(value))) fail("Expected a finite number.");
    return Number(value);
  }

  // Espressif esp-csi csi_recv emits a quoted list of alternating imaginary/real values.
  function packet(line) {
    const bracket = line.indexOf("[");
    if (bracket < 0) fail("Expected a decimal CSI_DATA array.");
    const meta = line.slice(0, bracket).trim().replace(/"$/, "").trim();
    if (!meta.endsWith(",")) fail("Missing CSI_DATA delimiter.");
    const fields = meta.slice(0, -1).split(",").map(x => x.trim());
    const timeIndex = header ? header.indexOf("local_timestamp")
      : ({24: 18, 14: 9})[fields.length];
    if (timeIndex == null || (header && fields.length !== header.length - 1)) {
      fail("Unknown ESP32 layout. Include the type,…,local_timestamp,…,data header.");
    }
    const timestamp = number(fields[timeIndex]);
    const data = line.slice(bracket).replace(/"$/, "");
    if (!data.endsWith("]")) fail("Incomplete CSI_DATA array.");
    const iq = data.slice(1, -1).trim().split(/\s*,\s*|\s+/).map(number);
    const lenIndex = header ? header.indexOf("len") : fields.length - 2;
    const flagIndex = header ? header.findIndex(s => /^first_word(_invalid)?$/.test(s))
      : fields.length - 1;
    const flag = flagIndex < 0 ? 0 : number(fields[flagIndex]);
    if ((lenIndex >= 0 && number(fields[lenIndex]) !== iq.length) ||
        ![0, 1].includes(flag) || iq.length % 2 || iq.length <= flag * 4 ||
        iq.some(v => !Number.isInteger(v) || v < -32768 || v > 32767)) {
      fail("Invalid or truncated ESP32 I/Q data.");
    }
    // A flagged first word contains four unusable bytes in standard ESP32 captures.
    let sum = 0;
    for (let i = flag * 4; i < iq.length; i += 2) {
      sum += Math.hypot(iq[i], iq[i + 1]);
    }
    return [timestamp, 2 * sum / (iq.length - flag * 4)];
  }

  for (const raw of text.split(/\r?\n/)) {
    lineNo++;
    const line = raw.trim();
    if (!line || line.startsWith("#") || /^[IWEDV] \(\d+\) /.test(line)) continue;
    if (line.length > 32768) fail("Frame is too large.");
    if (!format && /^type,/i.test(line)) {
      header = line.toLowerCase().split(",").map(s => s.trim());
      if (!header.includes("local_timestamp") || header.at(-1) !== "data") {
        fail("Missing local_timestamp or final data column.");
      }
      format = "esp";
      continue;
    }
    if (!format && /^(?:t|time|timestamp)(?:_s|_ms|_us)?\s*,/i.test(line)) {
      const field = line.split(",")[0].trim().toLowerCase();
      divisor = field.endsWith("_us") ? 1e6 : field.endsWith("_ms") ? 1000 : 1;
      format = "amplitude";
      continue;
    }
    const kind = line.startsWith("CSI_DATA,") ? "esp" : "amplitude";
    format ??= kind;
    if (kind !== format) fail("Mixed capture formats.");
    let time, a;
    if (kind === "esp") {
      divisor = 1e6;
      [time, a] = packet(line);
      // The ESP32 receive clock wraps after roughly 71.6 minutes.
      if (previous > 0xf0000000 && time < 0x10000000) offset += 2 ** 32;
    } else {
      const [stamp, ...values] = line.replace(/^t=/, "").split(/\s*,\s*|\s+/);
      time = number(stamp);
      if (!values.length) fail("Missing amplitude.");
      const amplitudes = values.map(number);
      if (amplitudes.some(v => v < 0 || v > 1e9)) fail("Invalid amplitude.");
      a = amplitudes.reduce((sum, v) => sum + v, 0) / amplitudes.length;
    }
    if (time < 0 || time > Number.MAX_SAFE_INTEGER) fail("Invalid timestamp.");
    start ??= time;
    const t = (time + offset - start) / divisor;
    if (frames.length && t <= frames.at(-1).t) fail("Timestamps must increase.");
    if (frames.length >= 100000) fail("Maximum 100,000 frames per capture.");
    frames.push({t, a});
    previous = time;
  }
  if (frames.length < 2) throw new Error("Choose a capture with at least two frames.");
  return frames;
};
