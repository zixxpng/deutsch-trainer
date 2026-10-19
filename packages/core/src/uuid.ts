// UUID v7 generator (RFC 9562, time-ordered for learning events).

let counter = 0;
let lastTs = 0;

export function createUuid(): string {
  let now = Date.now();
  if (now > lastTs) {
    lastTs = now;
    counter = 0;
  } else {
    // Same millisecond or clock moved backwards
    counter++;
    now = lastTs;
  }

  // 48-bit ms timestamp
  const hi = Math.floor(now / 0x10000);
  const lo = now & 0xffff;

  const hex = (n: number, len: number) => n.toString(16).padStart(len, "0");
  const timeHex = hex(hi, 8) + hex(lo, 4);
  const t1 = timeHex.slice(0, 8);
  const t2 = timeHex.slice(8, 12);

  // 12-bit monotonic counter in rand_a (version 7)
  const r1 = hex(0x7000 | (counter & 0x0fff), 4);

  // Random bytes for rand_b
  const rand = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(rand);
  } else {
    for (let i = 0; i < 8; i++) {
      rand[i] = Math.floor(Math.random() * 256);
    }
  }

  const b0 = rand[0] ?? 0;
  const b1 = rand[1] ?? 0;
  const b2 = rand[2] ?? 0;
  const b3 = rand[3] ?? 0;
  const b4 = rand[4] ?? 0;
  const b5 = rand[5] ?? 0;
  const b6 = rand[6] ?? 0;
  const b7 = rand[7] ?? 0;

  // Variant bits: 10xx in high 2 bits of r2 (0x8000..0xbfff)
  const rand14 = ((b0 << 8) | b1) & 0x3fff;
  const r2 = hex(0x8000 | rand14, 4);

  // 48 bits of random node
  const r3 = hex((b2 << 8) | b3, 4) + hex((b4 << 8) | b5, 4) + hex((b6 << 8) | b7, 4);

  return `${t1}-${t2}-${r1}-${r2}-${r3}`;
}
