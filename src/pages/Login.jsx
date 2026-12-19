import { useState } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../firebase/firebase";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password);
      const profile = await getDoc(doc(db, "users", result.user.uid));
      if (!profile.exists()) {
        await signOut(auth);
        setError("No Califnco administrator profile is linked to this account.");
        return;
      }
      const userData = profile.data();
      if (String(userData.role || "").toUpperCase() !== "ADMIN" || String(userData.status || "").toUpperCase() !== "ACTIVE") {
        await signOut(auth);
        setError("Access denied. This workspace is for active administrators only.");
      }
    } catch (loginError) {
      console.error("Admin sign in failed:", loginError);
      setError("Sign in failed. Check your email and password, then try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-screen">
      <section className="login-brand-panel">
        <div className="sidebar-brand"><span className="brand-mark" aria-hidden="true">C</span><span className="brand-copy"><strong>CALIFNCO</strong><small>ADMIN WORKSPACE</small></span></div>
        <div className="login-brand-copy">
          <p className="eyebrow">OPERATIONS, MADE CLEAR</p>
          <h1>Everything your store needs, in one view.</h1>
          <p>Manage orders, catalog, dealer applications, and service requests from the Califnco operations workspace.</p>
        </div>
        <div className="login-brand-art" aria-hidden="true" />
        <span className="login-brand-footer">Califnco · Administrator access</span>
      </section>
      <section className="login-content">
        <div className="login-card">
          <p className="eyebrow">WELCOME BACK</p>
          <h2>Sign in to your workspace</h2>
          <p>Use the administrator email associated with your Califnco account.</p>
          <form className="login-form" onSubmit={handleLogin}>
            <div className="form-field"><label htmlFor="admin-email">Email address</label><input id="admin-email" className="form-control" type="email" autoComplete="username" placeholder="admin@califnco.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
            <div className="form-field"><label htmlFor="admin-password">Password</label><input id="admin-password" className="form-control" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
            {error && <div className="login-error" role="alert">{error}</div>}
            <button className="button button-primary" type="submit" disabled={loading}>{loading ? <><span className="button-spinner" /> Signing in…</> : <>Sign in <span aria-hidden="true">→</span></>}</button>
          </form>
          <div className="login-help"><span aria-hidden="true">ⓘ</span><span>Access is limited to active administrator profiles. If you need access, contact your Califnco project administrator.</span></div>
        </div>
      </section>
    </main>
  );
}

export default Login;
