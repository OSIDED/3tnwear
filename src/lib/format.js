// Format an amount in GHS (Ghana cedi), e.g. 1250 -> "GHS 1,250.00"
export function formatPrice(amount, currency = 'GHS') {
  const n = Number(amount) || 0;
  return `${currency} ${n.toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
