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
function doPost(e) {
  var payload = JSON.parse(e.postData.contents);
  var sheetName = payload.sheetName || "TimeEntries";
  var headers = payload.headers || [];
  var rows = payload.rows || [];

  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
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
    if (lastRow > 1) {
      sheet.insertRowsBefore(2, rows.length);
    }
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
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
