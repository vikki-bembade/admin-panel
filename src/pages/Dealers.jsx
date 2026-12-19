import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";

import { db } from "../firebase/firebase";
import { sendPushNotification } from "../utils/pushNotifications";

const DEALER_FILTERS = ["All", "Pending", "Approved", "Rejected"];

function Dealers() {
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("All");
  const [queryText, setQueryText] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "dealers"),
      (snapshot) => {
        setDealers(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        setLoading(false);
        setLoadError("");
      },
      (error) => {
        console.error("Dealers loading error:", error);
        setLoading(false);
        setLoadError("Dealer applications could not be loaded. Check your connection or access.");
      }
    );
    return () => unsubscribe();
  }, []);

  const counts = useMemo(() => ({
    All: dealers.length,
    Pending: dealers.filter((dealer) => ["PENDING", "SUBMITTED"].includes(String(dealer.status || "PENDING").toUpperCase())).length,
    Approved: dealers.filter((dealer) => String(dealer.status || "").toUpperCase() === "APPROVED").length,
    Rejected: dealers.filter((dealer) => String(dealer.status || "").toUpperCase() === "REJECTED").length,
  }), [dealers]);

  const filteredDealers = useMemo(() => {
    const search = queryText.trim().toLowerCase();
    return dealers.filter((dealer) => {
      const status = String(dealer.status || "PENDING").toUpperCase();
      const statusMatches = filter === "All" ||
        (filter === "Pending" ? ["PENDING", "SUBMITTED"].includes(status) : status === filter.toUpperCase());
      const searchMatches = !search || [dealer.name, dealer.email, dealer.phone, dealer.businessName]
        .some((value) => String(value || "").toLowerCase().includes(search));
      return statusMatches && searchMatches;
    });
  }, [dealers, filter, queryText]);

  const updateDealerStatus = async (dealerId, status) => {
    const action = status === "APPROVED" ? "approve" : "reject";
    if (!window.confirm(`Are you sure you want to ${action} this dealer?`)) return;
    const dealer = dealers.find((item) => item.id === dealerId);
    if (!dealer) {
      alert("Dealer application not found.");
      return;
    }

    setUpdatingId(dealerId);
    try {
      await updateDoc(doc(db, "dealers", dealerId), { status, reviewedAt: serverTimestamp() });
      const title = status === "APPROVED" ? "Dealer Application Approved" : "Dealer Application Rejected";
      const message = status === "APPROVED"
        ? "Congratulations! Your dealer account has been approved. You can now log in."
        : "Your dealer application has been rejected. Please contact our team for more information.";
      const notificationSent = await sendPushNotification(dealerId, title, message, { type: "DEALER_STATUS", status });
      if (notificationSent) console.log("Dealer notification sent:", dealerId);
      else console.log("Dealer status updated, but push notification was not sent.");
    } catch (error) {
      console.error("Dealer status update failed:", error);
      alert(`Unable to update dealer: ${error.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="content-card">
      <div className="panel-heading">
        <div><h2>Dealer applications</h2><p>Review business details and decide who can use dealer pricing.</p></div>
        <span className="toolbar-count">{counts.Pending} awaiting review</span>
      </div>
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search dealers" value={queryText} onChange={(event) => setQueryText(event.target.value)} placeholder="Search name, business, email or phone" /></label>
        </div>
      </div>
      <div className="filter-pills" role="tablist" aria-label="Filter dealer applications">
        {DEALER_FILTERS.map((item) => <button key={item} type="button" role="tab" aria-selected={filter === item} className={`filter-pill${filter === item ? " filter-pill-active" : ""}`} onClick={() => setFilter(item)}>{item}<span> {counts[item]}</span></button>)}
      </div>
      {loadError && <div className="inline-alert" role="alert">{loadError}</div>}
      {loading ? <div className="table-empty"><span className="loading-spinner small" />Loading dealer applications…</div> : filteredDealers.length === 0 ? (
        <div className="table-empty"><span className="empty-illustration">♧</span><strong>{dealers.length ? "No matching applications" : "No dealer applications yet"}</strong><span>{dealers.length ? "Try a different status or search." : "New dealer registrations will appear here."}</span></div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>DEALER</th><th>BUSINESS</th><th>CONTACT</th><th>STATUS</th><th>DECISION</th></tr></thead>
            <tbody>{filteredDealers.map((dealer) => {
              const status = String(dealer.status || "PENDING").toUpperCase();
              const pending = ["PENDING", "SUBMITTED"].includes(status);
              return (
                <tr key={dealer.id}>
                  <td><div className="dealer-person"><span className="dealer-avatar">{String(dealer.name || dealer.businessName || "D").charAt(0).toUpperCase()}</span><span><strong>{dealer.name || "Unnamed dealer"}</strong><small>Dealer account</small></span></div></td>
                  <td>{dealer.businessName || "—"}</td>
                  <td><span className="dealer-contact">{dealer.email || "Email unavailable"}<small>{dealer.phone || "Phone unavailable"}</small></span></td>
                  <td><span className={`status-badge status-${status.toLowerCase().replaceAll("_", "-")}`}>{status.replaceAll("_", " ")}</span></td>
                  <td><div className="table-actions">{pending ? <><button className="small-button small-button-approve" disabled={updatingId === dealer.id} onClick={() => updateDealerStatus(dealer.id, "APPROVED")}>{updatingId === dealer.id ? "Saving…" : "Approve"}</button><button className="small-button small-button-danger" disabled={updatingId === dealer.id} onClick={() => updateDealerStatus(dealer.id, "REJECTED")}>Reject</button></> : <span className="muted-cell">Reviewed</span>}</div></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default Dealers;
