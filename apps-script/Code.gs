const SHEET_NAME = 'Участники';
// ID таблицы (из её адреса: docs.google.com/spreadsheets/d/<ID>/edit). Нужен, если скрипт создан
// отдельно от таблицы; если скрипт открыт через «Расширения → Apps Script», можно оставить пустым.
const SPREADSHEET_ID = '';
// Ключ для адреса со статистикой (?key=...). Пусто = статистика выключена.
// Можно задать и свойством скрипта STATS_KEY.
const STATS_KEY = '';
// Окно регистрации. Переопределяется свойствами скрипта OPEN / CLOSE (ISO, например 2026-12-15T00:00:00+06:00).
const DEFAULT_OPEN = '2026-12-15T00:00:00+06:00';
const DEFAULT_CLOSE = '2027-01-06T23:59:59+06:00';
const GRADES = ['7', '8', '9', '10', '11'];
const REGIONS = {
  'bishkek': 'г. Бишкек', 'osh-city': 'г. Ош', 'batken': 'Баткенская область',
  'jalal-abad': 'Джалал-Абадская область', 'issyk-kul': 'Иссык-Кульская область',
  'naryn': 'Нарынская область', 'osh': 'Ошская область', 'talas': 'Таласская область', 'chui': 'Чуйская область',
};
const HEADERS = ['Время', 'Фамилия', 'Имя', 'Отчество', 'Класс', 'Область', 'Город/район', 'Школа', 'E-mail', 'Телефон', 'Наставник', 'Язык',
  'Родитель', 'Телефон родителя', 'Согласие на публикацию', 'Согласие на фото/видео'];
const EMAIL_COL = 9;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'invalid' });
  }

  if (str(d.website)) return json({ ok: true });

  const props = PropertiesService.getScriptProperties();
  const ignoreWindow = props.getProperty('IGNORE_WINDOW') === 'true';
  const open = new Date(props.getProperty('OPEN') || DEFAULT_OPEN);
  const close = new Date(props.getProperty('CLOSE') || DEFAULT_CLOSE);
  const now = new Date();
  if (!ignoreWindow && (now < open || now > close)) return json({ ok: false, error: 'closed' });

  const email = str(d.email).toLowerCase();
  const phone = normPhone(str(d.phone));
  const valid =
    str(d.lastName) && str(d.firstName) && GRADES.indexOf(str(d.grade)) !== -1 &&
    REGIONS[str(d.region)] && str(d.district) && str(d.school) &&
    EMAIL_RE.test(email) && phone && d.consent === true;
  // Parent consent block (added 15.12.2026). Older cached pages don't send it, so it's checked only when present.
  const hasParent = d.parentName !== undefined || d.parentPhone !== undefined;
  const parentPhone = hasParent ? normPhone(str(d.parentPhone)) : '';
  if (valid && hasParent && !(str(d.parentName) && parentPhone)) return json({ ok: false, error: 'invalid' });
  if (!valid) return json({ ok: false, error: 'invalid' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet();
    const last = sheet.getLastRow();
    if (last > 1) {
      const emails = sheet.getRange(2, EMAIL_COL, last - 1, 1).getValues();
      for (let i = 0; i < emails.length; i++) {
        if (String(emails[i][0]).trim().toLowerCase() === email) return json({ ok: false, error: 'duplicate' });
      }
    }
    sheet.appendRow([
      now, str(d.lastName), str(d.firstName), str(d.patronymic), str(d.grade), REGIONS[str(d.region)],
      str(d.district), str(d.school), email, phone, str(d.mentor), ['ru', 'kg', 'en'].indexOf(str(d.lang)) !== -1 ? str(d.lang).toUpperCase() : 'RU',
      str(d.parentName), parentPhone, d.consentPublish === true ? 'да' : 'нет', d.consentPhoto === true ? 'да' : 'нет',
    ].map(safe));
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true });
}

// Статистика без персональных данных: GET <адрес веб-приложения>?key=<STATS_KEY>
function doGet(e) {
  const expected = STATS_KEY || PropertiesService.getScriptProperties().getProperty('STATS_KEY') || '';
  const key = (e && e.parameter && e.parameter.key) || '';
  if (!expected || key !== expected) return json({ ok: false, error: 'forbidden' });
  const rows = getSheet().getDataRange().getValues().slice(1).filter((r) => r[EMAIL_COL - 1]);
  const count = (pick) => rows.reduce((acc, r) => {
    const k = String(pick(r) || '—');
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
  return json({
    ok: true,
    total: rows.length,
    byDay: count((r) => Utilities.formatDate(new Date(r[0]), 'Asia/Bishkek', 'yyyy-MM-dd')),
    byGrade: count((r) => r[4]),
    byRegion: count((r) => r[5]),
    byLang: count((r) => r[11]),
    withParent: rows.filter((r) => r[12]).length,
    updated: Utilities.formatDate(new Date(), 'Asia/Bishkek', 'yyyy-MM-dd HH:mm'),
  });
}

function getSheet() {
  const ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < HEADERS.length) {
    // Sheet created before new columns were added: extend the header row.
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
  return sheet;
}

function str(v) {
  return v === undefined || v === null ? '' : String(v).trim().slice(0, 300);
}

function normPhone(v) {
  const m = /^(?:\+?996|0)?(\d{9})$/.exec(v.replace(/[\s()-]/g, ''));
  return m ? '+996' + m[1] : '';
}

// Защита от формул в ячейках (=, +, -, @ в начале строки).
function safe(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Запустить один раз из редактора: создаёт лист «Участники» и включает тестовый режим
// (заявки принимаются вне окна регистрации). Этот же запуск выдаёт скрипту разрешения.
function startTestMode() {
  getSheet();
  PropertiesService.getScriptProperties().setProperty('IGNORE_WINDOW', 'true');
}

// Запустить после теста: заявки снова принимаются только в окне регистрации.
function endTestMode() {
  PropertiesService.getScriptProperties().deleteProperty('IGNORE_WINDOW');
}
