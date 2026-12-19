
import { auth } from "../firebase/firebase";

const configuredApiUrl = import.meta.env.VITE_ORDER_API_URL?.trim();
const apiBaseUrl = (
  configuredApiUrl || (import.meta.env.DEV ? "http://localhost:5000" : "")
).replace(/\/+$/, "");

export async function sendPushNotification(
  userId,
  title,
  body,
  data = {}
) {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser || !apiBaseUrl) return false;

    const idToken = await currentUser.getIdToken();
    const response = await fetch(
      `${apiBaseUrl}/send-notification`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          userId,
          title,
          body,
          data,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Notification request failed:", result.message || "Request rejected.");
      return false;
    }

    return result.success === true;
  } catch (error) {
    console.error("Notification server connection error:", error);
    return false;
  }
}
