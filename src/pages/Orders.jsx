
import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase/firebase";
import { sendPushNotification } from "../utils/pushNotifications";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const ordersQuery = query(
      collection(db, "orders"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((orderDoc) => ({
            id: orderDoc.id,
            ...orderDoc.data(),
          }))
        );
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Orders loading error:", err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const updateOrderStatus = async (orderId, status) => {
    try {
      const order = orders.find((item) => item.id === orderId);

      if (!order) {
        alert("Order not found.");
        return;
      }

      const previousStatus = order.orderStatus || "PLACED";

      if (previousStatus === status) return;

      // Update order status in Firestore
      await updateDoc(doc(db, "orders", orderId), {
        orderStatus: status,
      });

      alert("Order status updated successfully.");

      // Send push notification to customer or dealer
      if (order.userId) {
        const recipientName =
          order.dealerName || order.customerName || "User";

        const notificationSent = await sendPushNotification(
          order.userId,
          "Order Status Updated",
          `Hello ${recipientName}, your order status is now ${status}.`,
          {
            type: "ORDER_STATUS",
            orderId: orderId,
            status: status,
          }
        );

        if (notificationSent) {
          console.log("Order notification sent:", orderId);
        } else {
          console.log(
            "Order updated, but push notification was not sent."
          );
        }
      } else {
        console.log("No userId found for this order.");
      }
    } catch (err) {
      console.error("Status update failed:", err);
      alert("Failed to update order status: " + err.message);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp?.toDate) return "Date unavailable";
    return timestamp.toDate().toLocaleString();
  };

  if (loading) return <p>Loading orders...</p>;

  if (error) return <p style={{ color: "red" }}>Error: {error}</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h2>Order Management</h2>
      <p>Total Orders: {orders.length}</p>

      {orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        orders.map((order) => (
          <div
            key={order.id}
            style={{
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "16px",
              marginBottom: "16px",
            }}
          >
            <h3>Order ID: {order.id}</h3>

            <p>
              <strong>Type:</strong>{" "}
              {order.orderType === "DEALER_BULK"
                ? "Dealer Bulk Order"
                : "Customer Order"}
            </p>

            <p>
              <strong>Name:</strong>{" "}
              {order.dealerName || order.customerName || "N/A"}
            </p>

            <p><strong>Email:</strong> {order.email || "N/A"}</p>
            <p><strong>Phone:</strong> {order.phone || "N/A"}</p>
            <p><strong>Date:</strong> {formatDate(order.createdAt)}</p>

            <h4>Items</h4>

            {order.items?.map((item, index) => (
              <div key={item.productId || index}>
                <p>
                  {item.productName || item.name || "Product"} —{" "}
                  Quantity: {item.quantity} — ₹
                  {item.totalPrice ??
                    (item.unitPrice || item.price || 0) *
                      (item.quantity || 0)}
                </p>
              </div>
            ))}

            <p>
              <strong>Total Units:</strong> {order.totalItems || 0}
            </p>

            <p>
              <strong>Total Amount:</strong> ₹
              {Number(order.totalAmount || 0).toLocaleString("en-IN")}
            </p>

            <p>
              <strong>Payment:</strong>{" "}
              {order.paymentMethod || "N/A"} (
              {order.paymentStatus || "N/A"})
            </p>

            <label>
              <strong>Order Status: </strong>
              <select
                value={order.orderStatus || "PLACED"}
                onChange={(e) =>
                  updateOrderStatus(order.id, e.target.value)
                }
              >
                <option value="PLACED">PLACED</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="SHIPPED">SHIPPED</option>
                <option value="DELIVERED">DELIVERED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </label>
          </div>
        ))
      )}
    </div>
  );
}

export default Orders;
