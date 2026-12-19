import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";

import { db } from "../firebase/firebase";
import { sendPushNotification } from "../utils/pushNotifications";

const ORDER_STATUSES = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Date unavailable";
  return timestamp.toDate().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [queryText, setQueryText] = useState("");
  const [statusFilter, setStatusFilter] = useState("All orders");
  const [typeFilter, setTypeFilter] = useState("All order types");
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  useEffect(() => {
    const ordersQuery = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        setOrders(snapshot.docs.map((orderDoc) => ({ id: orderDoc.id, ...orderDoc.data() })));
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Orders loading error:", err);
        setError(err.message || "Unable to load orders.");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const filteredOrders = useMemo(() => {
    const search = queryText.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesSearch = !search || [order.id, order.customerName, order.dealerName, order.email, order.phone]
        .some((value) => String(value || "").toLowerCase().includes(search));
      const matchesStatus = statusFilter === "All orders" || String(order.orderStatus || "PLACED").toUpperCase() === statusFilter;
      const dealerOrder = order.orderType === "DEALER_BULK";
      const matchesType = typeFilter === "All order types" || (typeFilter === "Dealer bulk" ? dealerOrder : !dealerOrder);
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [orders, queryText, statusFilter, typeFilter]);

  const updateOrderStatus = async (orderId, status) => {
    const order = orders.find((item) => item.id === orderId);
    if (!order || (order.orderStatus || "PLACED") === status) return;
    setUpdatingId(orderId);
    try {
      await updateDoc(doc(db, "orders", orderId), { orderStatus: status });

      if (order.userId) {
        const recipientName = order.dealerName || order.customerName || "User";
        const notificationSent = await sendPushNotification(
          order.userId,
          "Order Status Updated",
          `Hello ${recipientName}, your order status is now ${status}.`,
          { type: "ORDER_STATUS", orderId, status }
        );
        if (notificationSent) console.log("Order notification sent:", orderId);
        else console.log("Order updated, but push notification was not sent.");
      } else {
        console.log("No userId found for this order.");
      }
    } catch (err) {
      console.error("Status update failed:", err);
      alert(`Failed to update order status: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="content-card">
      <div className="panel-heading">
        <div><h2>Order queue</h2><p>Follow customer and dealer orders through fulfilment.</p></div>
        <span className="toolbar-count">{filteredOrders.length} of {orders.length} orders</span>
      </div>
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search orders" value={queryText} onChange={(event) => setQueryText(event.target.value)} placeholder="Order ID, customer, email or phone" /></label>
        </div>
        <div className="toolbar-right">
          <select className="filter-select" aria-label="Filter order status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option>All orders</option>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
          </select>
          <select className="filter-select" aria-label="Filter order type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option>All order types</option><option>Customer</option><option>Dealer bulk</option>
          </select>
        </div>
      </div>
      {error && <div className="inline-alert" role="alert">Orders could not be loaded: {error}</div>}
      {loading ? <div className="table-empty"><span className="loading-spinner small" />Loading orders…</div> : filteredOrders.length === 0 ? (
        <div className="table-empty"><span className="empty-illustration">↗</span><strong>{orders.length ? "No matching orders" : "No orders yet"}</strong><span>{orders.length ? "Try changing the filters or search." : "New orders will show here when customers check out."}</span></div>
      ) : (
        <div className="order-list">
          {filteredOrders.map((order) => {
            const expanded = expandedOrderId === order.id;
            const orderType = order.orderType === "DEALER_BULK" ? "Dealer bulk" : "Customer";
            return (
              <article className={`order-card${expanded ? " order-card-expanded" : ""}`} key={order.id}>
                <button className="order-summary" onClick={() => setExpandedOrderId(expanded ? null : order.id)} aria-expanded={expanded}>
                  <span className="order-id-block"><span className="order-type-icon">{order.orderType === "DEALER_BULK" ? "♧" : "↗"}</span><span><strong>#{order.id.slice(-8).toUpperCase()}</strong><small>{orderType} · {formatDate(order.createdAt)}</small></span></span>
                  <span className="order-customer"><strong>{order.dealerName || order.customerName || "Customer"}</strong><small>{order.email || order.phone || "Contact not provided"}</small></span>
                  <span className="order-amount">{formatCurrency(order.totalAmount)}<small>{order.totalItems || 0} items</small></span>
                  <span className={`status-badge status-${String(order.orderStatus || "PLACED").toLowerCase().replaceAll("_", "-")}`}>{String(order.orderStatus || "PLACED").replaceAll("_", " ")}</span>
                  <span className={`order-chevron${expanded ? " order-chevron-open" : ""}`} aria-hidden="true">⌄</span>
                </button>
                {expanded && (
                  <div className="order-details">
                    <div className="order-details-grid">
                      <div><span className="detail-label">CUSTOMER DETAILS</span><strong>{order.dealerName || order.customerName || "—"}</strong><span>{order.email || "Email unavailable"}</span><span>{order.phone || "Phone unavailable"}</span></div>
                      <div><span className="detail-label">PAYMENT</span><strong>{order.paymentMethod || "Not specified"}</strong><span>{order.paymentStatus || "Status unavailable"}</span><b>{formatCurrency(order.totalAmount)}</b></div>
                      <div><span className="detail-label">DELIVERY ADDRESS</span><strong>{order.deliveryAddress || order.address || "Address unavailable"}</strong><span>{[order.city, order.state, order.pinCode].filter(Boolean).join(", ") || ""}</span></div>
                    </div>
                    <div className="order-items">
                      <div className="order-items-heading"><strong>Items</strong><span>{order.totalItems || 0} total units</span></div>
                      {(order.items || []).length ? order.items.map((item, index) => (
                        <div className="order-item" key={item.productId || index}><span><strong>{item.productName || item.name || "Product"}</strong><small>Qty {item.quantity || 0}</small></span><b>{formatCurrency(item.totalPrice ?? (item.unitPrice || item.price || 0) * (item.quantity || 0))}</b></div>
                      )) : <p className="order-no-items">No line items attached to this order.</p>}
                    </div>
                    <div className="order-update-row"><span><strong>Update order status</strong><small>Customer notification is sent when an account is linked.</small></span><select className="status-select" value={order.orderStatus || "PLACED"} disabled={updatingId === order.id} onChange={(event) => updateOrderStatus(order.id, event.target.value)} aria-label="Update order status">{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</select></div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Orders;
