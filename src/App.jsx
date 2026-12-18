
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "./firebase/firebase";
import Login from "./pages/Login";
import Products from "./pages/Products";
import Dealers from "./pages/Dealers";
import Orders from "./pages/Orders";
import Services from "./pages/Services";

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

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
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const userData = userSnap.data();

          setIsAdmin(
            userData.role?.toUpperCase() === "ADMIN" &&
            userData.status?.toUpperCase() === "ACTIVE"
          );
        }
      } catch (error) {
        console.error("Admin verification failed:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (loading) {
    return <h2>Checking authentication...</h2>;
  }

  if (!user) {
    return <Login />;
  }

  if (!isAdmin) {
    return (
      <div>
        <h2>Access Denied</h2>
        <p>You are not authorized to access the Admin Panel.</p>
        <button onClick={handleLogout}>Logout</button>
      </div>
    );
  }

  return (
    <div>
      <h1>Califnco Admin Dashboard</h1>
      <p>Welcome, {user.email}</p>

      <button onClick={handleLogout}>Logout</button>

      <hr />
      <Products />

      <hr />
      <Dealers />

      <hr />
      <Orders />
      <Services />
    </div>
  );
}

export default App;

