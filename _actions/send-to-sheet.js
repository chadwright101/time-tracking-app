"use server";

const formatDateStamp = (date) => {
  const day = date.getDate();
  const month = date.toLocaleString("en-US", { month: "short" });
  const year = String(date.getFullYear()).slice(-2);
  return `${day} ${month} '${year}`;
};

export const exportData = async (timeEntries) => {
  try {
    if (!timeEntries || timeEntries.length === 0) {
      return { success: false, error: "No time entries found." };
    }

    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
    if (!scriptUrl) {
      return { success: false, error: "Missing GOOGLE_APPS_SCRIPT_URL." };
    }

    const sortedEntries = [...timeEntries].sort((a, b) => {
      const clientCompare = (a.client ?? "").localeCompare(b.client ?? "", undefined, {
        sensitivity: "base",
      });
      if (clientCompare !== 0) return clientCompare;
      return new Date(b.startTime) - new Date(a.startTime);
    });

    const headers = ["Client", "Date", "Description", "Duration"];
    const dateStampRow = [formatDateStamp(new Date()), "", "", ""];
    const dataRows = sortedEntries.map((entry) => [
      entry.client ?? "",
      entry.startTime ?? "",
      entry.project ?? "",
      entry.duration ?? "",
    ]);
    const spacerRow = ["", "", "", ""];
    const rows = [spacerRow, dateStampRow, ...dataRows];

    const clientMinutesMap = new Map();
    for (const entry of sortedEntries) {
      const client = String(entry.client ?? "").trim();
      const minutes = Number(entry.duration) || 0;
      if (!client || minutes <= 0) continue;

      const key = client.toLowerCase();
      if (clientMinutesMap.has(key)) {
        clientMinutesMap.get(key).minutes += minutes;
      } else {
        clientMinutesMap.set(key, { client, minutes });
      }
    }

    const monthlyEarningsUpdates = Array.from(clientMinutesMap.values());

    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sheetName: "Time Tracking",
        headers,
        rows,
        monthlyEarnings: {
          sheetName: "Monthly Earnings",
          updates: monthlyEarningsUpdates,
        },
      }),
      redirect: "follow",
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Google Sheets request failed (${response.status}).`,
      };
    }

    const data = await response.json().catch(() => null);
    if (data && data.success === false) {
      return {
        success: false,
        error: data.error || "Failed to send data to Google Sheets.",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Error sending data to Google Sheets:", error);
    return {
      success: false,
      error: error.message || "Failed to send data to Google Sheets.",
    };
  }
};
