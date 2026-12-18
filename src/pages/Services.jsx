import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

const SERVICE_STATUSES = [
  "REQUESTED",
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Date unavailable";
  return timestamp.toDate().toLocaleString();
}

function Services() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "serviceBookings"),
      (snapshot) => {
        const rows = snapshot.docs.map((booking) => ({
          id: booking.id,
          ...booking.data(),
        }));
        rows.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || 0) -
            (a.createdAt?.toMillis?.() || 0)
        );
        setBookings(rows);
        setLoading(false);
        setError("");
      },
      () => {
        setLoading(false);
        setError("Unable to load service requests.");
      }
    );

    return () => unsubscribe();
  }, []);

  const updateStatus = async (booking, status) => {
    if (!SERVICE_STATUSES.includes(status) || booking.status === status) return;

    try {
      await updateDoc(doc(db, "serviceBookings", booking.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch {
      alert("Unable to update this service request.");
    }
  };

  return (
    <section style={{ padding: "20px", borderTop: "1px solid #ddd" }}>
      <h2>Service Desk</h2>
      <p>Total service requests: {bookings.length}</p>

      {loading ? (
        <p>Loading service requests...</p>
      ) : error ? (
        <p style={{ color: "#b42318" }}>{error}</p>
      ) : bookings.length === 0 ? (
        <p>No service requests have been submitted.</p>
      ) : (
        bookings.map((booking) => (
          <article
            key={booking.id}
            style={{
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "16px",
              marginBottom: "14px",
            }}
          >
            <h3>{booking.productName || "Purifier service request"}</h3>
            <p><strong>Customer:</strong> {booking.customerName || "N/A"}</p>
            <p><strong>Email:</strong> {booking.email || "N/A"}</p>
            <p><strong>Phone:</strong> {booking.phone || "N/A"}</p>
            <p><strong>Address:</strong> {booking.serviceAddress || "N/A"}</p>
            <p><strong>Issue:</strong> {booking.issueDescription || "N/A"}</p>
            <p>
              <strong>Preferred visit:</strong>{" "}
              {booking.preferredDate || "N/A"} at {booking.preferredTime || "N/A"}
            </p>
            <p><strong>Submitted:</strong> {formatDate(booking.createdAt)}</p>
            <label>
              <strong>Status: </strong>
              <select
                value={booking.status || "REQUESTED"}
                onChange={(event) => updateStatus(booking, event.target.value)}
              >
                {SERVICE_STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
          </article>
        ))
      )}
    </section>
  );
}

export default Services;
