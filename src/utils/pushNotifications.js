
export async function sendPushNotification(
  userId,
  title,
  body,
  data = {}
) {
  try {
    const response = await fetch(
      "http://localhost:5000/send-notification",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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

    console.log("Notification Server Response:", result);

    if (!response.ok) {
      console.error("Notification failed:", result);
      return false;
    }

    return result.success === true;
  } catch (error) {
    console.error("Notification server connection error:", error);
    return false;
  }
}
