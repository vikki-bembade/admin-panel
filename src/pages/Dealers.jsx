
import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/firebase";
import { sendPushNotification } from "../utils/pushNotifications";

function Dealers() {
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "dealers"),
      (snapshot) => {
        setDealers(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setLoading(false);
      },
      (error) => {
        console.error(error);
        setLoading(false);
        alert("Failed to load dealers: " + error.message);
      }
    );

    return () => unsubscribe();
  }, []);

  const updateDealerStatus = async (dealerId, status) => {
    const action = status === "APPROVED" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this dealer?`)) {
      return;
    }

    try {
      const dealer = dealers.find((item) => item.id === dealerId);

      if (!dealer) {
        alert("Dealer not found.");
        return;
      }

      await updateDoc(doc(db, "dealers", dealerId), {
        status,
        reviewedAt: serverTimestamp(),
      });

      alert(`Dealer ${status.toLowerCase()} successfully.`);

      // Send notification to dealer
      const title =
        status === "APPROVED"
          ? "Dealer Application Approved"
          : "Dealer Application Rejected";

      const message =
        status === "APPROVED"
          ? "Congratulations! Your dealer account has been approved. You can now log in."
          : "Your dealer application has been rejected. Please contact our team for more information.";

      const notificationSent = await sendPushNotification(
        dealerId,
        title,
        message,
        {
          type: "DEALER_STATUS",
          status,
        }
      );

      if (notificationSent) {
        console.log("Dealer notification sent:", dealerId);
      } else {
        console.log(
          "Dealer status updated, but push notification was not sent."
        );
      }
    } catch (error) {
      console.error(error);
      alert("Failed to update dealer: " + error.message);
    }
  };

  return (
    <div style={{ padding: "25px" }}>
      <h2>Dealer Management</h2>

      <h3>Total Dealers: {dealers.length}</h3>

      {loading ? (
        <p>Loading dealers...</p>
      ) : dealers.length === 0 ? (
        <p>No dealer applications found.</p>
      ) : (
        <table border="1" cellPadding="10">
          <thead>
            <tr>
              <th>Dealer Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Business Name</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {dealers.map((dealer) => (
              <tr key={dealer.id}>
                <td>{dealer.name || "-"}</td>
                <td>{dealer.email || "-"}</td>
                <td>{dealer.phone || "-"}</td>
                <td>{dealer.businessName || "-"}</td>
                <td>{dealer.status || "PENDING"}</td>
                <td>
                  {dealer.status !== "APPROVED" && (
                    <button
                      onClick={() =>
                        updateDealerStatus(dealer.id, "APPROVED")
                      }
                    >
                      Approve
                    </button>
                  )}

                  {dealer.status !== "REJECTED" && (
                    <button
                      onClick={() =>
                        updateDealerStatus(dealer.id, "REJECTED")
                      }
                    >
                      Reject
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Dealers;
