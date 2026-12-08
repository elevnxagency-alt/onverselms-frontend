// Small CSV reader: quotes, commas and line breaks inside cells, and a leading BOM.
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = ''; rows.push(row); row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((v) => v.trim() !== ''));
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

export const TEMPLATE_HEADERS = ['Student ID', 'Name', 'Phone', 'Total Fee', 'Closer', 'Status', 'Remark', 'Booking Amount', 'Booking Date',
  'Installment 1 Amount', 'Installment 1 Date', 'Installment 2 Amount', 'Installment 2 Date', 'Installment 3 Amount', 'Installment 3 Date',
  'Installment 4 Amount', 'Installment 4 Date', 'Refund Amount', 'Refund Date'];

export function downloadCsv(filename: string, csv: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = filename;
  a.click();
}

export function downloadTemplate() {
  const ex = [
    ['', 'Asha K', '9876543210', '51000', 'Shaheer', 'Active', '', '5000', '2026-09-07', '20000', '2026-10-09', '', '', '', '', '', '', '', ''],
    ['', 'Ravi M', '9123456780', '51000', 'Minhas', 'Dropped', 'Left after booking', '5000', '2026-09-10', '', '', '', '', '', '', '', '', '5000', '2026-09-20'],
  ];
  downloadCsv('onverse-students-template.csv', [TEMPLATE_HEADERS, ...ex].map((r) => r.join(',')).join('\n'));
}

export function downloadAccountsTemplate() {
  const rows = [
    ['Date', 'Details', 'Category', 'Amount', 'Type'],
    ['2026-06-18', 'Investment Unais', 'Investment', '69000', 'Income'],
    ['', 'Meta ads', 'Marketing', '2000', 'Expense'],
    ['2026-09-04', 'Rent', 'Rent', '30000', 'Expense'],
  ];
  downloadCsv('onverse-accounts-template.csv', rows.map((r) => r.join(',')).join('\n'));
}
