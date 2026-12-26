"use server";

const MONTH_YEAR_REGEX =
  /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)\s+['’]?\d{2,4}$/i;

export const getClients = async () => {
  try {
    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
    if (!scriptUrl) {
      return { success: false, error: "Missing GOOGLE_APPS_SCRIPT_URL.", clients: [] };
    }

    const url = new URL(scriptUrl);
    url.searchParams.set("sheetName", "Monthly Earnings");

    const response = await fetch(url.toString(), {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Google Sheets request failed (${response.status}).`,
        clients: [],
      };
    }

    const data = await response.json().catch(() => null);
    if (!data || data.success === false) {
      return {
        success: false,
        error: data?.error || "Failed to fetch clients from Google Sheets.",
        clients: [],
      };
    }

    const seen = new Set();
    const clients = [];
    for (const value of data.clients || []) {
      const name = String(value ?? "").trim();
      if (!name || MONTH_YEAR_REGEX.test(name)) continue;
      const key = name.toLowerCase();
      if (key === "client (ongoing)") continue;
      if (!seen.has(key)) {
        seen.add(key);
        clients.push(name);
      }
    }

    clients.sort((a, b) => a.localeCompare(b));

    return { success: true, clients };
  } catch (error) {
    console.error("Error fetching clients from Google Sheets:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch clients from Google Sheets.",
      clients: [],
    };
  }
};
