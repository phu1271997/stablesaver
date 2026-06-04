// Convert floating point string amount into integer base units string
export function toBaseUnits(amount: string, decimals?: number): string {
  if (!amount || isNaN(Number(amount))) return '0';
  const dec = decimals ?? 9;
  const parts = amount.split('.');
  const integerPart = parts[0] || '0';
  let fractionalPart = parts[1] || '';
  if (fractionalPart.length > dec) {
    fractionalPart = fractionalPart.slice(0, dec);
  } else {
    fractionalPart = fractionalPart.padEnd(dec, '0');
  }
  // Remove leading zeros from integer part
  const combined = integerPart + fractionalPart;
  const result = combined.replace(/^0+/, '');
  return result || '0';
}

// Convert integer base units back to a display string (default 2 decimals or custom)
export function fromBaseUnits(baseUnits: string, decimals?: number, displayDecimals: number = 2): string {
  if (!baseUnits || isNaN(Number(baseUnits))) return '0.00';
  const dec = decimals ?? 9;
  const value = parseFloat(baseUnits) / 10 ** dec;
  return value.toLocaleString(undefined, {
    minimumFractionDigits: displayDecimals,
    maximumFractionDigits: displayDecimals,
  });
}
