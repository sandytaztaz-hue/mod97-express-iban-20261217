import fs from 'node:fs';

const stored = new Uint8Array(34);

function run(buf) {
  const n = buf.length;
  let cap = n + 1024;
  let out = Buffer.allocUnsafe(cap);
  let outPos = 0;
  let len = 0;
  let bad = false;
  let sawByte = false;

  function emit() {
    if (outPos + 11 > cap) {
      cap = cap * 2 + 1024;
      const bigger = Buffer.allocUnsafe(cap);
      out.copy(bigger, 0, 0, outPos);
      out = bigger;
    }
    let c0 = 88;
    let c1 = 88;
    if (len >= 2) {
      const a = stored[0];
      const b = stored[1];
      if (a >= 65 && a <= 90 && b >= 65 && b <= 90) {
        c0 = a;
        c1 = b;
      }
    }
    let valid = false;
    if (!bad && len >= 15 && len <= 34) {
      // Deferred reduction: rem stays far below 2^53 between reductions,
      // so the modulo only runs every few characters instead of per char.
      let rem = 0;
      for (let k = 4; k < len; k++) {
        const c = stored[k];
        if (c >= 65) rem = rem * 100 + c - 55;
        else rem = rem * 10 + c - 48;
        if (rem >= 100000000) rem %= 97;
      }
      for (let k = 0; k < 4; k++) {
        const c = stored[k];
        if (c >= 65) rem = rem * 100 + c - 55;
        else rem = rem * 10 + c - 48;
        if (rem >= 100000000) rem %= 97;
      }
      valid = rem % 97 === 1;
    }
    out[outPos++] = c0;
    out[outPos++] = c1;
    out[outPos++] = 32;
    if (valid) {
      out[outPos++] = 86;
      out[outPos++] = 65;
      out[outPos++] = 76;
      out[outPos++] = 73;
      out[outPos++] = 68;
    } else {
      out[outPos++] = 73;
      out[outPos++] = 78;
      out[outPos++] = 86;
      out[outPos++] = 65;
      out[outPos++] = 76;
      out[outPos++] = 73;
      out[outPos++] = 68;
    }
    out[outPos++] = 10;
    len = 0;
    bad = false;
    sawByte = false;
  }

  for (let i = 0; i < n; i++) {
    let c = buf[i];
    if (c === 10) {
      emit();
      continue;
    }
    sawByte = true;
    if (c === 32) continue;
    if (c === 13 && (i + 1 === n || buf[i + 1] === 10)) continue;
    if (c >= 97 && c <= 122) c -= 32;
    const pos = len;
    if (pos < 34) stored[pos] = c;
    len++;
    if (pos < 2) {
      if (c < 65 || c > 90) bad = true;
    } else if (pos < 4) {
      if (c < 48 || c > 57) bad = true;
    } else if (!((c >= 48 && c <= 57) || (c >= 65 && c <= 90))) {
      bad = true;
    }
  }
  if (sawByte) emit();
  return out.subarray(0, outPos);
}

const arg = process.argv[2];
if (arg !== undefined) {
  fs.writeFileSync(1, run(fs.readFileSync(arg)));
} else {
  let names = null;
  try {
    names = fs.readdirSync('/input');
  } catch {
    names = null;
  }
  let handled = false;
  if (names !== null) {
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      if (name.endsWith('.in')) {
        if (!handled) {
          fs.mkdirSync('/output', { recursive: true });
          handled = true;
        }
        const id = name.slice(0, -3);
        fs.writeFileSync('/output/' + id + '.out', run(fs.readFileSync('/input/' + name)));
      }
    }
  }
  if (!handled) {
    fs.writeFileSync(1, run(fs.readFileSync(0)));
  }
}
