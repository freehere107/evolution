// Keep the LZW dictionary within nine bits, resetting it before a width change.
function compress(pixels) {
  const bytes = [];
  let bits = 0;
  let width = 0;
  function emit(code) {
    bits |= code << width;
    width += 9;
    while (width >= 8) {
      bytes.push(bits & 255);
      bits >>>= 8;
      width -= 8;
    }
  }
  const clear = 256;
  const end = 257;
  const dict = new Map();
  let nextCode = 258;
  emit(clear);
  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const pixel = pixels[i];
    const key = prefix * 2 + pixel;
    if (dict.has(key)) {
      prefix = dict.get(key);
      continue;
    }
    emit(prefix);
    if (nextCode < 510) {
      dict.set(key, nextCode++);
    } else {
      emit(clear);
      nextCode = 258;
      dict.clear();
    }
    prefix = pixel;
  }
  emit(prefix);
  emit(end);
  if (width) bytes.push(bits & 255);
  return bytes;
}

export function animatedGif(frames, side, delay, colors) {
  const scale = 12;
  const size = side * scale;
  const word = value => [value & 255, value >>> 8];
  const ascii = value => Array.from(value, ch => ch.charCodeAt(0));
  const out = [...ascii("GIF89a"), ...word(size), ...word(size), 0x80, 0, 0];
  for (const color of colors) {
    out.push(...color.slice(1).match(/../g).map(pair => parseInt(pair, 16)));
  }
  out.push(0x21, 0xff, 11, ...ascii("NETSCAPE2.0"), 3, 1, 0, 0, 0);
  for (const frame of frames) {
    out.push(0x21, 0xf9, 4, 0, ...word(delay), 0, 0);
    out.push(0x2c, 0, 0, 0, 0, ...word(size), ...word(size), 0, 8);
    const pixels = new Uint8Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        pixels[y*size+x] = frame[Math.floor(y/scale)*side + Math.floor(x/scale)];
      }
    }
    const compressed = compress(pixels);
    for (let i = 0; i < compressed.length; i += 255) {
      const block = compressed.slice(i, i + 255);
      out.push(block.length, ...block);
    }
    out.push(0);
  }
  out.push(0x3b);
  return new Blob([Uint8Array.from(out)], {type:"image/gif"});
}
