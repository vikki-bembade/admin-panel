import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";

import { db } from "../firebase/firebase";

const SERVICE_STATUSES = ["REQUESTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const SERVICE_FILTERS = ["All", "REQUESTED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Date unavailable";
  return timestamp.toDate().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function Services() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [queryText, setQueryText] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "serviceBookings"),
      (snapshot) => {
        const rows = snapshot.docs.map((booking) => ({ id: booking.id, ...booking.data() }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setBookings(rows);
        setLoading(false);
        setError("");
      },
      (loadError) => {
        console.error("Service requests loading error:", loadError);
        setLoading(false);
        setError("Unable to load service requests. Check your connection or access.");
      }
    );
    return () => unsubscribe();
  }, []);

  const filteredBookings = useMemo(() => {
    const search = queryText.trim().toLowerCase();
    return bookings.filter((booking) => {
      const status = String(booking.status || "REQUESTED").toUpperCase();
      const statusMatches = filter === "All" || status === filter;
      const searchMatches = !search || [booking.productName, booking.customerName, booking.email, booking.phone, booking.serviceAddress, booking.issueDescription]
        .some((value) => String(value || "").toLowerCase().includes(search));
      return statusMatches && searchMatches;
    });
  }, [bookings, filter, queryText]);

  const updateStatus = async (booking, status) => {
    if (!SERVICE_STATUSES.includes(status) || booking.status === status) return;
    setUpdatingId(booking.id);
    try {
      await updateDoc(doc(db, "serviceBookings", booking.id), { status, updatedAt: serverTimestamp() });
    } catch (updateError) {
      console.error("Service request update failed:", updateError);
      alert("Unable to update this service request.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="content-card">
      <div className="panel-heading">
        <div><h2>Service requests</h2><p>Track customer aftercare through to completion.</p></div>
        <span className="toolbar-count">{bookings.length} total requests</span>
      </div>
      <div className="toolbar"><div className="toolbar-left"><label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search service requests" value={queryText} onChange={(event) => setQueryText(event.target.value)} placeholder="Search customer, product, address or issue" /></label></div></div>
      <div className="filter-pills" role="tablist" aria-label="Filter service requests">
        {SERVICE_FILTERS.map((status) => <button key={status} type="button" role="tab" aria-selected={filter === status} className={`filter-pill${filter === status ? " filter-pill-active" : ""}`} onClick={() => setFilter(status)}>{status === "All" ? "All requests" : status.replaceAll("_", " ")}{status === "All" && <span> {bookings.length}</span>}</button>)}
      </div>
      {error && <div className="inline-alert" role="alert">{error}</div>}
      {loading ? <div className="table-empty"><span className="loading-spinner small" />Loading service requests…</div> : filteredBookings.length === 0 ? (
        <div className="table-empty"><span className="empty-illustration">◷</span><strong>{bookings.length ? "No matching requests" : "No service requests yet"}</strong><span>{bookings.length ? "Try another status or search term." : "New customer requests will appear here."}</span></div>
      ) : (
        <div className="service-grid">
          {filteredBookings.map((booking) => (
            <article className="service-card" key={booking.id}>
              <div className="service-card-top"><div><h3>{booking.productName || "Purifier service request"}</h3><p>Request #{booking.id.slice(-7).toUpperCase()}</p></div><span className={`status-badge status-${String(booking.status || "REQUESTED").toLowerCase().replaceAll("_", "-")}`}>{String(booking.status || "REQUESTED").replaceAll("_", " ")}</span></div>
              <div className="service-meta">
                <span><small>Customer</small>{booking.customerName || "Not provided"}</span>
                <span><small>Submitted</small>{formatDate(booking.createdAt)}</span>
                <span><small>Email</small>{booking.email || "Not provided"}</span>
                <span><small>Phone</small>{booking.phone || "Not provided"}</span>
                <span className="service-address"><small>Service address</small>{booking.serviceAddress || "Not provided"}</span>
              </div>
              <div className="service-issue"><strong>Issue: </strong>{booking.issueDescription || "No issue details provided."}</div>
              <div className="service-footer"><small>Status changes save immediately.</small><select className="status-select" aria-label="Update service request status" value={booking.status || "REQUESTED"} disabled={updatingId === booking.id} onChange={(event) => updateStatus(booking, event.target.value)}>{SERVICE_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Services;
