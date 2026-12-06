import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CubeIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "admin@smartinv.com", password: "Admin@123" });
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    const res = await login(form.email, form.password);
    if (res.ok) {
      toast.success("Welcome back!");
      navigate("/dashboard");
    } else {
      setErr(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-surface dark:bg-dark-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <CubeIcon className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold text-gray-900 dark:text-white">SmartInventory</span>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Sign in</h2>
          <p className="text-sm text-gray-400 mb-6">Enter your credentials to continue</p>

          {err && (
            <div className="bg-danger/10 border border-danger/20 text-danger rounded-lg px-4 py-2 text-sm mb-4">
              {err}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">Email address</label>
              <input
                type="email" className="input" required
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password" className="input" required
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn-primary w-full py-2.5 justify-center" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="text-center text-sm text-gray-400 mt-5">
            Don't have an account?{" "}
            <Link to="/register" className="text-primary font-medium">Register</Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-4 p-3 bg-gray-50 dark:bg-dark-bg rounded-xl text-xs text-gray-500">
            <p className="font-semibold mb-1">Demo credentials:</p>
            <p>Admin: admin@smartinv.com / Admin@123</p>
            <p>Manager: manager@smartinv.com / Manager@123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
