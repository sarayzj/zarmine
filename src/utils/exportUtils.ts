import type { MineFile, TaskItem } from '../types/zarmine';

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toFaDigits(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return '';
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

export function formatToman(millionToman: number): string {
  if (millionToman >= 1000) {
    const billion = (millionToman / 1000).toFixed(1).replace(/\.0$/, '');
    return `${toFaDigits(billion)} میلیارد تومان`;
  }
  return `${toFaDigits(millionToman.toLocaleString('en-US'))} میلیون تومان`;
}

export function exportMinesToExcelCSV(mines: MineFile[], getStageTitle: (id: string) => string, getUserName: (id: string) => string) {
  const headers = [
    'نام محدوده',
    'کد کاداستر',
    'استان',
    'ماده معدنی',
    'وضعیت مالکیتی',
    'مرحله فعلی',
    'وضعیت',
    'آخرین اقدام',
    'تاریخ آخرین اقدام',
    'اقدام بعدی',
    'مسئول اقدام بعدی',
    'موعد پیگیری داخلی',
    'مهلت قانونی مجوز',
    'موانع و مشکلات',
    'بودجه مصوب (میلیون تومان)',
    'هزینه شده (میلیون تومان)',
    'پیشرفت مرحله',
  ];

  const rows = mines.map((m) => [
    m.name,
    m.cadastreCode,
    m.province,
    m.mineral,
    m.ownershipType,
    getStageTitle(m.stageId),
    m.status,
    m.lastAction,
    m.lastActionDate,
    m.nextAction,
    getUserName(m.nextActionOwnerId),
    m.nextActionDueDate,
    m.licenseExpiryDate || '—',
    m.obstacles || 'بدون مانع',
    String(m.budgetAllocatedMillion),
    String(m.budgetSpentMillion),
    `${m.stageTasksCompleted} از ${m.stageTasksTotal} فعالیت`,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ZarMine-Report-1405-10-05.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportMinesToWordDoc(
  mines: MineFile[],
  tasks: TaskItem[],
  getStageTitle: (id: string) => string,
  getUserName: (id: string) => string
) {
  const html = `
  <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' dir="rtl" lang="fa">
  <head>
    <meta charset="utf-8" />
    <title>گزارش مدیریتی سامانه ZarMine</title>
    <style>
      body { font-family: Tahoma, Arial, sans-serif; direction: rtl; text-align: right; color: #1e293b; }
      h1 { color: #12333D; border-bottom: 2px solid #1D7A6E; padding-bottom: 8px; }
      h2 { color: #1D7A6E; margin-top: 20px; }
      table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
      th { background: #12333D; color: #ffffff; padding: 8px; border: 1px solid #cbd5e1; }
      td { padding: 7px; border: 1px solid #cbd5e1; }
      .meta { color: #64748b; font-size: 12px; margin-bottom: 16px; }
    </style>
  </head>
  <body>
    <h1>گزارش جامع وضعیت محدوده‌های معدنی — شرکت زر مس کانسار کیمیا (ZarMine)</h1>
    <div class="meta">تاریخ گزارش: ۵ دی ۱۴۰۵ | تعداد محدوده‌ها: ${toFaDigits(mines.length)} | تعداد فعالیت‌های ثبت‌شده: ${toFaDigits(tasks.length)}</div>
    <h2>خلاصه وضعیت محدوده‌ها</h2>
    <table>
      <thead>
        <tr>
          <th>محدوده</th>
          <th>کاداستر</th>
          <th>مرحله و وضعیت</th>
          <th>آخرین اقدام</th>
          <th>اقدام بعدی و مسئول</th>
          <th>موانع / تصمیم مدیریت</th>
          <th>هزینه‌کرد / بودجه</th>
        </tr>
      </thead>
      <tbody>
        ${mines
          .map(
            (m) => `
          <tr>
            <td><strong>${m.name}</strong><br/>${m.province} - ${m.mineral}</td>
            <td>${m.cadastreCode}</td>
            <td>${getStageTitle(m.stageId)}<br/>${m.status} (${toFaDigits(m.stageTasksCompleted)} از ${toFaDigits(m.stageTasksTotal)} فعالیت)</td>
            <td>${m.lastAction} (${m.lastActionDate})</td>
            <td>${m.nextAction}<br/>مسئول: ${getUserName(m.nextActionOwnerId)} — موعد: ${m.nextActionDueDate}</td>
            <td>${m.obstacles || 'بدون مانع'}${m.managerDecisionRequest ? `<br/><b>تصمیم مدیر:</b> ${m.managerDecisionRequest}` : ''}</td>
            <td>${formatToman(m.budgetSpentMillion)} از ${formatToman(m.budgetAllocatedMillion)}</td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  </body>
  </html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ZarMine-Executive-Report-1405-10-05.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJsonBackup(data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ZarMine-Backup-1405-10-05.json`;
  a.click();
  URL.revokeObjectURL(url);
}
