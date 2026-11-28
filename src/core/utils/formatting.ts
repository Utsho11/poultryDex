export function formatCurrency(amount: number | string = 0, currencySymbol = '৳'): string {
  const numeric = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  return `${currencySymbol}${numeric.toLocaleString('en-US', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  })}`;
}

export function formatNumber(val: number | string = 0): string {
  const numeric = typeof val === 'number' ? val : parseFloat(val) || 0;
  return numeric.toLocaleString('en-US');
}

export function formatDate(dateStr?: string | Date): string {
  if (!dateStr) return '';
  if (typeof dateStr === 'string') {
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
    if (isoMatch) {
      return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
    }
  }
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  if (isNaN(d.getTime())) return String(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function getTodayDateString(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
