const SHEET_NAME = 'PersonalWorkHub';

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    if (payload.action === 'save') {
      return saveData(payload.data);
    }
    if (payload.action === 'load') {
      return loadData();
    }
    return jsonOutput({ ok: false, error: 'Unknown action' });
  } catch (error) {
    return jsonOutput({ ok: false, error: String(error.message || error) });
  }
}

function doGet() {
  return loadData();
}

function saveData(data) {
  const sheet = getSheet();
  const updatedAt = new Date().toISOString();
  const appData = Object.assign({}, data, { updatedAt });

  sheet.getRange('A1').setValue('updatedAt');
  sheet.getRange('B1').setValue(updatedAt);
  sheet.getRange('A2').setValue('json');
  sheet.getRange('B2').setValue(JSON.stringify(appData));
  sheet.autoResizeColumns(1, 2);

  return jsonOutput({ ok: true, updatedAt });
}

function loadData() {
  const sheet = getSheet();
  const updatedAt = sheet.getRange('B1').getValue();
  const raw = sheet.getRange('B2').getValue();
  if (!raw) {
    return jsonOutput({ ok: true, data: null, updatedAt: null });
  }
  return jsonOutput({ ok: true, data: JSON.parse(raw), updatedAt });
}

function getSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }
  return sheet;
}

function jsonOutput(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
