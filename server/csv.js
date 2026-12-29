export function toCsv(columns, rows) {
  const lines = [columns, ...rows.map((row) => columns.map((column) => row[column]))];
  return lines.map((line) => line.map(toCell).join(',')).join('\r\n');
}

function toCell(value) {
  const text = String(value);
  // A leading apostrophe stops spreadsheets from running guest input as a formula.
  const safe = /^[=+\-@\t]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
