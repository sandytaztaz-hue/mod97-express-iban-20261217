import { readFileSync, writeSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const norm = new Uint8Array(34);

function run(buf) {
  const n = buf.length;
  let cap = n > 65536 ? n : 65536;
  let out = Buffer.allocUnsafe(cap);
  let pos = 0;
  let len = 0;

  for (let i = 0; i <= n; i++) {
    let c = i < n ? buf[i] : 10;
    if (c !== 10) {
      if (c === 32) continue;
      if (c === 13 && (i + 1 >= n || buf[i + 1] === 10)) continue;
      if (c >= 97 && c <= 122) c -= 32;
      if (len < 34) norm[len] = c;
      len++;
      continue;
    }
    // End of a line. A trailing newline (or empty input) makes no extra line.
    if (i === n && (n === 0 || buf[n - 1] === 10)) break;

    if (pos + 11 > cap) {
      const bigger = Buffer.allocUnsafe(cap * 2);
      out.copy(bigger, 0, 0, pos);
      out = bigger;
      cap *= 2;
    }

    const a = norm[0];
    const b = norm[1];
    let valid = false;
    if (len >= 2 && a >= 65 && a <= 90 && b >= 65 && b <= 90) {
      out[pos] = a;
      out[pos + 1] = b;
      out[pos + 2] = 32;
      pos += 3;
      if (len >= 15 && len <= 34) {
        const d0 = norm[2];
        const d1 = norm[3];
        if (d0 >= 48 && d0 <= 57 && d1 >= 48 && d1 <= 57) {
          let acc = 0;
          let ok = true;
          // Rearranged order: positions 4..end, then 0..3. Reduction is
          // deferred until acc nears the exact-integer limit.
          for (let k = 4; k < len; k++) {
            const ch = norm[k];
            if (ch >= 48 && ch <= 57) {
              acc = acc * 10 + (ch - 48);
            } else if (ch >= 65 && ch <= 90) {
              acc = acc * 100 + (ch - 55);
            } else {
              ok = false;
              break;
            }
            if (acc >= 90000000000000) acc %= 97;
          }
          if (ok) {
            for (let k = 0; k < 4; k++) {
              const ch = norm[k];
              if (ch >= 48 && ch <= 57) {
                acc = acc * 10 + (ch - 48);
              } else {
                acc = acc * 100 + (ch - 55);
              }
              if (acc >= 90000000000000) acc %= 97;
            }
            valid = acc % 97 === 1;
          }
        }
      }
    } else {
      out[pos] = 88;
      out[pos + 1] = 88;
      out[pos + 2] = 32;
      pos += 3;
    }

    if (valid) {
      out[pos] = 86;
      out[pos + 1] = 65;
      out[pos + 2] = 76;
      out[pos + 3] = 73;
      out[pos + 4] = 68;
      out[pos + 5] = 10;
      pos += 6;
    } else {
      out[pos] = 73;
      out[pos + 1] = 78;
      out[pos + 2] = 86;
      out[pos + 3] = 65;
      out[pos + 4] = 76;
      out[pos + 5] = 73;
      out[pos + 6] = 68;
      out[pos + 7] = 10;
      pos += 8;
    }
    len = 0;
  }
  return out.subarray(0, pos);
}

const arg = process.argv[2];
if (arg) {
  writeSync(1, run(readFileSync(arg)));
} else {
  let names = null;
  try {
    names = readdirSync('/input');
  } catch {
    names = null;
  }
  let handled = false;
  if (names !== null) {
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      if (name.length > 3 && name.endsWith('.in')) {
        if (!handled) {
          mkdirSync('/output', { recursive: true });
          handled = true;
        }
        const data = readFileSync('/input/' + name);
        writeFileSync('/output/' + name.slice(0, -3) + '.out', run(data));
      }
    }
  }
  if (!handled) {
    writeSync(1, run(readFileSync(0)));
  }
}
