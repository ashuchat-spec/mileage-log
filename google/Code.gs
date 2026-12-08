/**
 * Mileage Log receiver: a tiny, free web service that runs in YOUR Google account.
 * Overland sends GPS points here; they are stored in a spreadsheet in your own Google Drive.
 * The Mileage Log app reads them back. Nobody else can read or write without the key below.
 *
 * Setup: paste this into a new project at script.google.com, then Deploy > New deployment >
 * Web app, Execute as: Me, Who has access: Anyone. Copy the web app URL and add ?key=<KEY> to it.
 */
const KEY = 'REPLACE_WITH_KEY';        // your private key: keep it secret
const KEEP_DAYS = 120;                  // points older than this are deleted automatically

function doPost(e) {
  if (!okKey(e)) return json({error: 'bad key'});
  const body = JSON.parse((e.postData && e.postData.contents) || '{}');
  const locs = body.locations || [];
  const rows = [];
  for (const f of locs) {
    const p = f.properties || {}, c = f.geometry && f.geometry.coordinates;
    if (!c || !p.timestamp || p.type === 'trip') continue;
    rows.push([p.timestamp, c[1], c[0], num(p.speed), num(p.horizontal_accuracy), (p.motion || []).join(' ')]);
  }
  if (rows.length) {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { const sh = sheet(); sh.getRange(sh.getLastRow() + 1, 1, rows.length, 6).setValues(rows); }
    finally { lock.releaseLock(); }
  }
  return json({result: 'ok'});
}

function doGet(e) {
  if (!okKey(e)) return json({error: 'bad key'});
  const since = e.parameter.since ? new Date(e.parameter.since).getTime() : 0;
  const sh = sheet(), n = sh.getLastRow() - 1;
  const features = [];
  if (n > 0) {
    for (const r of sh.getRange(2, 1, n, 6).getValues()) {
      const t = r[0] instanceof Date ? r[0] : new Date(r[0]);
      if (isNaN(t) || t.getTime() <= since) continue;
      features.push({type: 'Feature', geometry: {type: 'Point', coordinates: [r[2], r[1]]},
        properties: {timestamp: t.toISOString(), speed: r[3] === '' ? null : r[3], horizontal_accuracy: r[4] === '' ? null : r[4],
                     motion: r[5] ? String(r[5]).split(' ') : []}});
    }
  }
  prune(sh);
  return json({type: 'FeatureCollection', features: features});
}

function okKey(e) { return e && e.parameter && e.parameter.key === KEY && KEY.indexOf('REPLACE') !== 0; }
function num(v) { return typeof v === 'number' && v >= 0 ? v : ''; }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function sheet() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Mileage Log - GPS points (private)');
    ss.getSheets()[0].getRange(1, 1, 1, 6).setValues([['timestamp', 'lat', 'lon', 'speed_mps', 'accuracy_m', 'motion']]);
    ss.getSheets()[0].getRange('A:A').setNumberFormat('@'); // keep timestamps as text exactly as sent
    props.setProperty('SHEET_ID', ss.getId());
  }
  return ss.getSheets()[0];
}

function prune(sh) {
  const n = sh.getLastRow() - 1; if (n < 5000) return;
  const cutoff = Date.now() - KEEP_DAYS * 86400000;
  const ts = sh.getRange(2, 1, n, 1).getValues();
  let old = 0; while (old < n && new Date(ts[old][0]).getTime() < cutoff) old++;
  if (old > 0) sh.deleteRows(2, old);
}

/** Optional: run once from the editor to check everything works and create the spreadsheet. */
function test() { sheet(); Logger.log('OK. Spreadsheet: ' + SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')).getUrl()); }
