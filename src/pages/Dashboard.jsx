import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";

import { db } from "../firebase/firebase";

const EMPTY_DATA = { products: null, orders: null, dealers: null, services: null };

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Just now";
  return timestamp.toDate().toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function statusClass(status) {
  return String(status || "PLACED").toLowerCase().replaceAll("_", "-");
}

function Dashboard({ onNavigate }) {
  const [data, setData] = useState(EMPTY_DATA);
  const [error, setError] = useState("");

  useEffect(() => {
    const sources = [
      ["products", "products"],
      ["orders", "orders"],
      ["dealers", "dealers"],
      ["services", "serviceBookings"],
    ];
    const unsubscribes = sources.map(([key, collectionName]) =>
      onSnapshot(
        collection(db, collectionName),
        (snapshot) => {
          setData((previous) => ({
            ...previous,
            [key]: snapshot.docs.map((item) => ({ id: item.id, ...item.data() })),
          }));
        },
        (loadError) => {
          console.error(`Dashboard ${collectionName} listener failed:`, loadError);
          setError("Some dashboard data could not be loaded. Check your connection or access.");
          setData((previous) => ({ ...previous, [key]: [] }));
        }
      )
    );

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, []);

  const metrics = useMemo(() => {
    const products = data.products || [];
    const orders = data.orders || [];
    const dealers = data.dealers || [];
    const services = data.services || [];
    const pendingOrders = orders.filter((order) =>
      ["PLACED", "CONFIRMED"].includes(String(order.orderStatus || "PLACED").toUpperCase())
    ).length;
    const pendingDealers = dealers.filter((dealer) =>
      ["PENDING", "SUBMITTED"].includes(String(dealer.status || "PENDING").toUpperCase())
    ).length;
    const openServices = services.filter((booking) =>
      !["COMPLETED", "CANCELLED"].includes(String(booking.status || "REQUESTED").toUpperCase())
    ).length;
    const collected = orders
      .filter((order) => String(order.paymentStatus || "").toUpperCase() === "PAID")
      .reduce((total, order) => total + Number(order.totalAmount || 0), 0);

    return { products: products.length, orders: orders.length, pendingOrders, pendingDealers, openServices, collected };
  }, [data]);

  const isLoading = Object.values(data).some((items) => items === null);
  const recentOrders = useMemo(() =>
    [...(data.orders || [])]
      .sort((first, second) => (second.createdAt?.toMillis?.() || 0) - (first.createdAt?.toMillis?.() || 0))
      .slice(0, 5), [data.orders]
  );

  return (
    <div className="dashboard-view">
      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-kicker"><span className="connection-dot" /> YOUR STORE, AT A GLANCE</span>
          <h2>Good to see you.</h2>
          <p>Keep Califnco orders, products, and service moving from one place.</p>
          <button className="button button-light" onClick={() => onNavigate("orders")}>
            Review orders <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <span className="art-orbit orbit-one" />
          <span className="art-orbit orbit-two" />
          <span className="art-drop">C</span>
          <span className="art-spark spark-one" />
          <span className="art-spark spark-two" />
        </div>
        <div className="welcome-footnote"><span>●</span> Updates are live from Firestore</div>
      </section>

      {error && <div className="inline-alert" role="status">{error}</div>}

      <section className="section-block">
        <div className="section-heading">
          <div><h2>Store performance</h2><p>Today’s operational snapshot</p></div>
          <span className="last-updated"><span className="connection-dot" /> Live</span>
        </div>
        <div className="metric-grid">
          <article className="metric-card">
            <div className="metric-top"><span className="metric-icon icon-teal">◇</span><span className="metric-caption">CATALOG</span></div>
            <strong>{isLoading ? "—" : metrics.products}</strong>
            <span className="metric-label">Products listed</span>
            <button className="metric-link" onClick={() => onNavigate("products")}>Manage products <span>→</span></button>
          </article>
          <article className="metric-card">
            <div className="metric-top"><span className="metric-icon icon-blue">↗</span><span className="metric-caption">FULFILMENT</span></div>
            <strong>{isLoading ? "—" : metrics.orders}</strong>
            <span className="metric-label">Orders received</span>
            <span className="metric-note">{metrics.pendingOrders} need attention</span>
          </article>
          <article className="metric-card">
            <div className="metric-top"><span className="metric-icon icon-amber">♧</span><span className="metric-caption">PARTNERS</span></div>
            <strong>{isLoading ? "—" : metrics.pendingDealers}</strong>
            <span className="metric-label">Dealer reviews pending</span>
            <button className="metric-link" onClick={() => onNavigate("dealers")}>Review applications <span>→</span></button>
          </article>
          <article className="metric-card">
            <div className="metric-top"><span className="metric-icon icon-violet">◷</span><span className="metric-caption">AFTERCARE</span></div>
            <strong>{isLoading ? "—" : metrics.openServices}</strong>
            <span className="metric-label">Open service requests</span>
            <button className="metric-link" onClick={() => onNavigate("services")}>Open service desk <span>→</span></button>
          </article>
        </div>
      </section>

      <section className="dashboard-lower-grid">
        <div className="panel-card recent-orders-card">
          <div className="panel-heading">
            <div><h2>Recent orders</h2><p>The latest customer activity</p></div>
            <button className="text-button" onClick={() => onNavigate("orders")}>View all <span>→</span></button>
          </div>
          {isLoading ? (
            <div className="table-empty"><span className="loading-spinner small" /> Loading orders…</div>
          ) : recentOrders.length === 0 ? (
            <div className="table-empty"><span className="empty-illustration">↗</span><strong>No orders yet</strong><span>New orders will appear here automatically.</span></div>
          ) : (
            <div className="table-scroll">
              <table className="data-table compact-table">
                <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>DATE</th><th>AMOUNT</th><th>STATUS</th></tr></thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td><span className="primary-cell">#{order.id.slice(-8).toUpperCase()}</span><small className="secondary-cell">{order.orderType === "DEALER_BULK" ? "Dealer bulk" : "Customer"}</small></td>
                      <td>{order.dealerName || order.customerName || "Customer"}</td>
                      <td className="muted-cell">{formatDate(order.createdAt)}</td>
                      <td className="amount-cell">{formatCurrency(order.totalAmount)}</td>
                      <td><span className={`status-badge status-${statusClass(order.orderStatus)}`}>{String(order.orderStatus || "PLACED").replaceAll("_", " ")}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel-card quick-actions-card">
          <div className="panel-heading"><div><h2>Quick actions</h2><p>Common tasks, one click away</p></div></div>
          <button className="quick-action" onClick={() => onNavigate("products")}>
            <span className="quick-action-icon icon-teal">＋</span><span><strong>Add a product</strong><small>Update the customer catalog</small></span><b>→</b>
          </button>
          <button className="quick-action" onClick={() => onNavigate("dealers")}>
            <span className="quick-action-icon icon-amber">♧</span><span><strong>Review dealers</strong><small>{isLoading ? "Checking applications" : `${metrics.pendingDealers} awaiting review`}</small></span><b>→</b>
          </button>
          <button className="quick-action" onClick={() => onNavigate("services")}>
            <span className="quick-action-icon icon-violet">◷</span><span><strong>Service desk</strong><small>{isLoading ? "Checking requests" : `${metrics.openServices} open requests`}</small></span><b>→</b>
          </button>
          <div className="revenue-note"><span>PAID ORDERS</span><strong>{isLoading ? "—" : formatCurrency(metrics.collected)}</strong><small>Collected total from paid orders</small></div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
