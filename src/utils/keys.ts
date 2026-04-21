export function normalizeToken(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

export function makeRowKey(category: unknown, product: unknown): string {
  return `${normalizeToken(category)}|${normalizeToken(product)}`;
}
