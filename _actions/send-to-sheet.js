"use server";

export const exportData = async (timeEntries) => {
  try {
    if (!timeEntries || timeEntries.length === 0) {
      return { success: false, error: "No time entries found." };
    }

    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
    if (!scriptUrl) {
      return { success: false, error: "Missing GOOGLE_APPS_SCRIPT_URL." };
    }

    const sortedEntries = [...timeEntries].sort(
      (a, b) => new Date(b.startTime) - new Date(a.startTime)
    );

    const headers = ["Date", "Project", "Duration"];
    const rows = sortedEntries.map((entry) => [
      entry.startTime ?? "",
      entry.project ?? "",
      entry.duration ?? "",
    ]);

    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sheetName: "TimeEntries",
        headers,
        rows,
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
