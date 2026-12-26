"use server";

export const addClient = async (clientName) => {
  try {
    const trimmedName = String(clientName ?? "").trim();
    if (!trimmedName) {
      return { success: false, error: "Please enter a client name." };
    }

    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
    if (!scriptUrl) {
      return { success: false, error: "Missing GOOGLE_APPS_SCRIPT_URL." };
    }

    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addClient",
        clientName: trimmedName,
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
    if (!data || data.success === false) {
      return {
        success: false,
        error: data?.error || "Failed to add client to Google Sheets.",
      };
    }

    return { success: true, client: data.client || trimmedName };
  } catch (error) {
    console.error("Error adding client to Google Sheets:", error);
    return {
      success: false,
      error: error.message || "Failed to add client to Google Sheets.",
    };
  }
};
