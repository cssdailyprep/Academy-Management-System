function csvValue(value) {
  const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename, rows) {
  const list = Array.isArray(rows) ? rows : [];
  const columns = Array.from(new Set(list.flatMap((row) => Object.keys(row || {}))));
  if (!columns.length) return false;
  const csv = [columns.map(csvValue).join(','), ...list.map((row) => columns.map((key) => csvValue(row?.[key])).join(','))].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
