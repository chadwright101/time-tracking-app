# Time Tracking App

A PWA (Progressive Web App) time tracking application built with Next.js 15 and React 19.

## Features

- ⏱️ Start/stop timer with project tracking
- 📊 Automatic 15-minute time rounding
- 💾 Client-side data persistence with IndexedDB
- ✏️ Inline editing of project names and durations
- 📊 Google Sheets export via Apps Script (newest entries on top)
- 🌙 Dark mode support
- 📱 PWA capabilities (offline support, installable)

## Tech Stack

- **Next.js 15** with App Router
- **React 19**
- **IndexedDB** for data persistence
- **TailwindCSS** for styling
- **PWA** with service worker
- **Server Actions** for Google Sheets export

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build production application
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Google Sheets Export Setup

1. Open your Google Sheet and go to **Extensions → Apps Script**.
2. Replace the default code with:

```javascript
const MONTH_YEAR_REGEX =
  /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)\s+['’]?\d{2,4}$/i;

function updateMonthlyEarnings(spreadsheet, config) {
  var updates = config.updates || [];
  if (updates.length === 0) return;

  var sheet = spreadsheet.getSheetByName(config.sheetName || "Monthly Earnings");
  if (!sheet) return;

  var values = sheet.getDataRange().getValues();
  var firstMonthRow = -1;
  for (var i = 0; i < values.length; i++) {
    var cellA = String(values[i][0] || "").trim();
    if (MONTH_YEAR_REGEX.test(cellA)) {
      firstMonthRow = i;
      break;
    }
  }
  if (firstMonthRow === -1) return;

  var headerRow = -1;
  var minutesCol = 2;
  for (var r = firstMonthRow + 1; r < values.length; r++) {
    var label = String(values[r][0] || "").trim().toLowerCase();
    if (label === "client (ongoing)") {
      headerRow = r;
      for (var c = 1; c < values[r].length; c++) {
        if (String(values[r][c] || "").trim().toLowerCase() === "minutes") {
          minutesCol = c + 1;
          break;
        }
      }
      break;
    }
  }
  if (headerRow === -1) return;

  var clientRowMap = {};
  for (var rowIdx = headerRow + 1; rowIdx < values.length; rowIdx++) {
    var name = String(values[rowIdx][0] || "").trim();
    if (!name) continue;
    if (MONTH_YEAR_REGEX.test(name)) break;
    var key = name.toLowerCase();
    if (!clientRowMap[key]) {
      clientRowMap[key] = rowIdx + 1;
    }
  }

  for (var u = 0; u < updates.length; u++) {
    var item = updates[u];
    var clientKey = String(item.client || "").trim().toLowerCase();
    var minutes = Number(item.minutes) || 0;
    var targetRow = clientRowMap[clientKey];
    if (!targetRow || minutes <= 0) continue;

    var cell = sheet.getRange(targetRow, minutesCol);
    var formula = cell.getFormula();
    var currentValue = cell.getValue();

    if (formula) {
      cell.setFormula(formula + "+" + minutes);
    } else if (currentValue !== "" && currentValue !== null && currentValue !== undefined) {
      cell.setFormula("=" + currentValue + "+" + minutes);
    } else {
      cell.setFormula("=" + minutes);
    }
  }
}

function colToLetter(col) {
  var letter = "";
  var temp = col;
  while (temp > 0) {
    var rem = (temp - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

function addClientToMonthlyEarnings(spreadsheet, rawClientName) {
  var clientName = String(rawClientName || "").trim();
  if (!clientName) {
    return { success: false, error: "Client name is required." };
  }

  var sheet = spreadsheet.getSheetByName("Monthly Earnings");
  if (!sheet) {
    return { success: false, error: "Monthly Earnings sheet not found." };
  }

  var values = sheet.getDataRange().getValues();
  var firstMonthRow = -1;
  for (var i = 0; i < values.length; i++) {
    var cellA = String(values[i][0] || "").trim();
    if (MONTH_YEAR_REGEX.test(cellA)) {
      firstMonthRow = i;
      break;
    }
  }
  if (firstMonthRow === -1) {
    return { success: false, error: "No month section found." };
  }

  var headerRow = -1;
  var minutesCol = -1;
  var hoursCol = -1;
  var rateCol = -1;
  var discountCol = -1;
  var incomeCol = -1;
  var numCols = 1;

  for (var r = firstMonthRow + 1; r < values.length; r++) {
    var label = String(values[r][0] || "").trim().toLowerCase();
    if (label === "client (ongoing)") {
      headerRow = r;
      for (var c = 1; c < values[r].length; c++) {
        var colLabel = String(values[r][c] || "").trim().toLowerCase();
        if (!colLabel) break;
        numCols = c + 1;
        if (colLabel === "minutes") minutesCol = c + 1;
        else if (colLabel === "hours") hoursCol = c + 1;
        else if (colLabel === "rate") rateCol = c + 1;
        else if (colLabel === "discount") discountCol = c + 1;
        else if (colLabel === "income") incomeCol = c + 1;
      }
      break;
    }
  }
  if (headerRow === -1) {
    return { success: false, error: "Client header row not found." };
  }

  var clientRows = [];
  for (var rowIdx = headerRow + 1; rowIdx < values.length; rowIdx++) {
    var name = String(values[rowIdx][0] || "").trim();
    if (!name) break;
    if (MONTH_YEAR_REGEX.test(name)) break;
    if (name.toLowerCase() === "total" || name.toLowerCase() === "totals") break;
    clientRows.push({ name: name, row: rowIdx + 1 });
  }

  var newKey = clientName.toLowerCase();
  for (var j = 0; j < clientRows.length; j++) {
    if (clientRows[j].name.toLowerCase() === newKey) {
      return { success: false, error: "Client already exists." };
    }
  }

  var insertRow;
  var templateRow;

  if (clientRows.length === 0) {
    insertRow = headerRow + 2;
    sheet.getRange(insertRow, 1, 1, numCols).insertCells(SpreadsheetApp.Dimension.ROWS);
    templateRow = -1;
  } else {
    var insertBeforeIndex = -1;
    for (var k = 0; k < clientRows.length; k++) {
      if (clientName.localeCompare(clientRows[k].name, undefined, { sensitivity: "base" }) < 0) {
        insertBeforeIndex = k;
        break;
      }
    }

    if (insertBeforeIndex !== -1) {
      insertRow = clientRows[insertBeforeIndex].row;
      sheet.getRange(insertRow, 1, 1, numCols).insertCells(SpreadsheetApp.Dimension.ROWS);
      templateRow = insertRow + 1;
    } else {
      var lastRow = clientRows[clientRows.length - 1].row;
      insertRow = lastRow + 1;
      sheet.getRange(insertRow, 1, 1, numCols).insertCells(SpreadsheetApp.Dimension.ROWS);
      templateRow = lastRow;
    }
  }

  if (templateRow !== -1) {
    var sourceRange = sheet.getRange(templateRow, 1, 1, numCols);
    var targetRange = sheet.getRange(insertRow, 1, 1, numCols);
    sourceRange.copyTo(targetRange);
  }

  sheet.getRange(insertRow, 1).setValue(clientName);

  if (minutesCol !== -1) {
    sheet.getRange(insertRow, minutesCol).clearContent();
  }

  if (discountCol !== -1) {
    sheet.getRange(insertRow, discountCol).clearContent();
  }

  if (rateCol !== -1) {
    var rateCell = sheet.getRange(insertRow, rateCol);
    rateCell.setValue(550);
    rateCell.setBackground(null);
  }

  if (hoursCol !== -1 && minutesCol !== -1) {
    var hoursCell = sheet.getRange(insertRow, hoursCol);
    if (!hoursCell.getFormula()) {
      hoursCell.setFormula("=" + colToLetter(minutesCol) + insertRow + "/60");
    }
  }

  if (incomeCol !== -1 && hoursCol !== -1 && rateCol !== -1) {
    var incomeCell = sheet.getRange(insertRow, incomeCol);
    if (!incomeCell.getFormula()) {
      incomeCell.setFormula(
        "=" + colToLetter(hoursCol) + insertRow + "*" + colToLetter(rateCol) + insertRow
      );
    }
  }

  return { success: true, client: clientName };
}

function doPost(e) {
  var payload = JSON.parse(e.postData.contents);
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

  if (payload.action === "addClient") {
    var result = addClientToMonthlyEarnings(spreadsheet, payload.clientName);
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var sheetName = payload.sheetName || "Time Tracking";
  var headers = payload.headers || [];
  var rows = payload.rows || [];

  var sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }

  if (rows.length === 0) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: "No rows provided." }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  } else {
    var dateStamp = rows.length > 1 ? String(rows[1][0] || "").trim() : "";
    var dataRows = rows.length > 2 ? rows.slice(2) : [];
    var existingDateRow = -1;

    if (dateStamp && lastRow > 1) {
      var colA = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var d = 0; d < colA.length; d++) {
        var val = String(colA[d][0] || "").trim();
        if (!val) continue;
        if (val.toLowerCase() === dateStamp.toLowerCase()) {
          existingDateRow = d + 2;
        }
        break;
      }
    }

    if (existingDateRow !== -1 && dataRows.length > 0) {
      sheet.insertRowsBefore(existingDateRow + 1, dataRows.length);
      sheet.getRange(existingDateRow + 1, 1, dataRows.length, dataRows[0].length).setValues(dataRows);
    } else {
      if (lastRow > 1) {
        sheet.insertRowsBefore(2, rows.length);
      }
      sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
    }
  }

  if (payload.monthlyEarnings) {
    updateMonthlyEarnings(spreadsheet, payload.monthlyEarnings);
  }

  return ContentService
    .createTextOutput(JSON.stringify({ success: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Click **Deploy → New deployment**, select **Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Copy the Web App URL and add it to `.env.local`:

```bash
GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/your-deployment-id/exec
```

## Architecture

- `app/` - Next.js App Router pages and layout
- `_components/` - React components (Timer, DataManager, DarkModeToggle)
- `_hooks/` - Custom hooks (useTimeTracker, useDarkMode)
- `_lib/` - Services (IndexedDB abstraction)
- `_actions/` - Server Actions (Google Sheets export)
