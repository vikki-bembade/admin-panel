
import { useState } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1. Authenticate user
      const result = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = result.user;

      // 2. Get user profile from Firestore
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      // 3. Check whether profile exists
      if (!userSnap.exists()) {
        await signOut(auth);
        setError("User profile not found.");
        return;
      }

      const userData = userSnap.data();

      // 4. Verify admin role and status
      if (userData.role !== "ADMIN" || userData.status !== "ACTIVE") {
        await signOut(auth);
        setError("Access denied. Admin only.");
        return;
      }

      console.log("Admin login successful:", user.uid);
      alert("Welcome to Califnco Admin Panel!");

    } catch (error) {
      console.error(error);
      setError("Invalid email or password, or login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "350px", margin: "100px auto" }}>
      <h2>Califnco Admin Login</h2>

      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <br /><br />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <br /><br />

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}

export default Login;
