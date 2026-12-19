import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import "./App.css";
import { auth, db } from "./firebase/firebase";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Dealers from "./pages/Dealers";
import Orders from "./pages/Orders";
import Services from "./pages/Services";

const navigationItems = [
  { id: "overview", label: "Overview", icon: "▦", group: "WORKSPACE" },
  { id: "orders", label: "Orders", icon: "↗", group: "WORKSPACE" },
  { id: "products", label: "Products", icon: "◇", group: "WORKSPACE" },
  { id: "dealers", label: "Dealers", icon: "♧", group: "MANAGEMENT" },
  { id: "services", label: "Service desk", icon: "◷", group: "MANAGEMENT" },
];

const pageDetails = {
  overview: { title: "Overview", subtitle: "A live view of your Califnco operations." },
  orders: { title: "Orders", subtitle: "Track customer and dealer orders as they arrive." },
  products: { title: "Products", subtitle: "Manage your customer and wholesale catalog." },
  dealers: { title: "Dealers", subtitle: "Review dealer applications and access." },
  services: { title: "Service desk", subtitle: "Keep service requests moving from request to resolution." },
};

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAdmin(false);

      if (!currentUser) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const userSnapshot = await getDoc(doc(db, "users", currentUser.uid));
        if (userSnapshot.exists()) {
          const userData = userSnapshot.data();
          setIsAdmin(
            String(userData.role || "").toUpperCase() === "ADMIN" &&
              String(userData.status || "").toUpperCase() === "ACTIVE"
          );
        }
      } catch (error) {
        console.error("Admin verification failed:", error);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Admin logout failed:", error);
    }
  };

  if (loading) {
    return (
      <div className="gate-screen">
        <div className="gate-card loading-card">
          <span className="brand-mark" aria-hidden="true">C</span>
          <div className="loading-spinner" />
          <h1>Opening your workspace</h1>
          <p>Checking your administrator access…</p>
        </div>
      </div>
    );
  }

  if (!user) return <Login />;

  if (!isAdmin) {
    return (
      <div className="gate-screen">
        <div className="gate-card access-card">
          <span className="brand-mark" aria-hidden="true">C</span>
          <div className="access-icon" aria-hidden="true">!</div>
          <p className="eyebrow">ACCOUNT ACCESS</p>
          <h1>Administrator access required</h1>
          <p>This account does not have an active Califnco administrator profile.</p>
          <button className="button button-secondary" onClick={handleLogout}>Sign out</button>
        </div>
      </div>
    );
  }

  const activePage = pageDetails[activeView] || pageDetails.overview;
  const displayName = user.email?.split("@")[0] || "Administrator";

  return (
    <div className="admin-app">
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={`sidebar${sidebarOpen ? " sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand-copy">
            <strong>CALIFNCO</strong>
            <small>ADMIN WORKSPACE</small>
          </span>
          <button
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >×</button>
        </div>

        {[
          ...new Set(navigationItems.map((item) => item.group)),
        ].map((group) => (
          <div className="nav-group" key={group}>
            <p className="nav-group-label">{group}</p>
            <nav aria-label={group === "WORKSPACE" ? "Workspace" : "Management"}>
              {navigationItems.filter((item) => item.group === group).map((item) => (
                <button
                  key={item.id}
                  className={`nav-item${activeView === item.id ? " nav-item-active" : ""}`}
                  aria-current={activeView === item.id ? "page" : undefined}
                  onClick={() => {
                    setActiveView(item.id);
                    setSidebarOpen(false);
                  }}
                >
                  <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                  {item.id === "overview" && <span className="nav-live-dot" aria-label="Live" />}
                </button>
              ))}
            </nav>
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="sidebar-help-icon" aria-hidden="true">i</div>
          <div><strong>Califnco operations</strong><span>Firestore connected</span></div>
          <span className="connection-dot" aria-label="Connected" />
        </div>
      </aside>

      <div className="admin-main">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >☰</button>
          <div className="page-heading">
            <span className="breadcrumb">Califnco <span>/</span> Admin</span>
            <h1>{activePage.title}</h1>
          </div>
          <div className="topbar-actions">
            <span className="live-status"><span className="connection-dot" /> Live data</span>
            <div className="topbar-divider" />
            <div className="user-chip">
              <span className="user-avatar">{displayName.charAt(0).toUpperCase()}</span>
              <span className="user-details"><strong>{displayName}</strong><small>Administrator</small></span>
            </div>
            <button className="logout-icon-button" onClick={handleLogout} title="Sign out" aria-label="Sign out">↗</button>
          </div>
        </header>

        <main className="page-content" id="admin-content">
          <div className="page-intro">
            <div>
              <p className="eyebrow">CALIFNCO ADMIN</p>
              <p className="page-subtitle">{activePage.subtitle}</p>
            </div>
          </div>
          {activeView === "overview" && <Dashboard onNavigate={setActiveView} />}
          {activeView === "orders" && <Orders />}
          {activeView === "products" && <Products />}
          {activeView === "dealers" && <Dealers />}
          {activeView === "services" && <Services />}
        </main>
      </div>
    </div>
  );
}

export default App;
