// التكلفة بالدولار من الرموز وسعر المليون؛ null بلا سعر
export function dollars(input, output, { priceIn, priceOut } = {}) {
  if (priceIn == null || priceOut == null) return null;
  return (input * priceIn + output * priceOut) / 1e6;
}

export const money = (v) => (v == null ? '—' : v < 0.01 ? `${v.toFixed(4)} $` : `${v.toFixed(2)} $`);
export const tokens = (n) => (n || 0).toLocaleString('en-US');
