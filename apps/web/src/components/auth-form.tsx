"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Leaf, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useDemo } from "@/components/app-shell";
import { ApiUnavailableError, apiConfigured, apiRequest } from "@/lib/api-client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { setData, notify } = useDemo();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(mode === "login" ? "demo@gather.app" : "");
  const [password, setPassword] = useState(mode === "login" ? "Pantry123!" : "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const register = mode === "register";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || password.length < 8 || (register && name.trim().length < 2)) {
      setError(
        register
          ? "Enter your name (at least 2 characters), a valid email, and a password of at least 8 characters."
          : "Enter a valid email and a password of at least 8 characters.",
      );
      return;
    }
    setSubmitting(true);
    try {
      if (apiConfigured()) {
        try {
          const result = await apiRequest<{ accessToken: string; user: { name: string; email: string } }>(
            `/auth/${register ? "register" : "login"}`,
            {
              method: "POST",
              body: JSON.stringify(
                register
                  ? { name: name.trim(), email: email.trim(), password, householdName: `${name.trim().split(" ")[0]}'s Home` }
                  : { email: email.trim(), password },
              ),
            },
            { authenticated: false },
          );
          if (!result?.accessToken) {
            setError("The API did not return an authentication token.");
            return;
          }
          window.localStorage.setItem("gather-api-token", result.accessToken);
          window.localStorage.setItem("gather-demo-user", JSON.stringify({ email: result.user.email, name: result.user.name, authenticated: true }));
          setData((current) => ({
            ...current,
            userName: result.user.name,
            userEmail: result.user.email,
            ...(register ? { household: `${result.user.name.split(" ")[0]}'s Home` } : {}),
          }));
          notify(register ? "Welcome to Gather!" : "Welcome back!");
          router.push("/dashboard");
          return;
        } catch (apiError) {
          if (!(apiError instanceof ApiUnavailableError)) {
            setError(apiError instanceof Error ? apiError.message : "Could not authenticate with the API.");
            return;
          }
          window.localStorage.removeItem("gather-api-token");
          notify("API unavailable. Continuing in browser demo mode.");
        }
      }
      window.localStorage.setItem("gather-demo-user", JSON.stringify({ email: email.trim(), name: register ? name.trim() : "Vinod Kuwar", authenticated: true }));
      setData((current) => ({
        ...current,
        userEmail: email.trim(),
        ...(register ? { userName: name.trim(), household: `${name.trim().split(" ")[0]}'s Home` } : {}),
      }));
      notify(register ? "Welcome to Gather!" : "Welcome back!");
      router.push("/dashboard");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-wrap">
      <div className="auth-back">
        <Link href="/dashboard" className="btn btn-ghost" style={{ color: "#718078", textDecoration: "none", paddingLeft: 4 }}>
          <ArrowLeft size={15} /> Back to app
        </Link>
      </div>
      <div className="auth-card">
        <div className="brand" style={{ padding: 0, margin: 0 }}>
          <div className="brand-mark"><Leaf size={19} /></div>
          <span>gather<span style={{ color: "#7d9584" }}>.</span></span>
        </div>
        <h1>{register ? "Make yourself at home." : "Welcome back."}</h1>
        <p>{register ? "A more thoughtful way to manage your kitchen starts here." : "Sign in to pick up where you left off."}</p>
        <form className="auth-fields" onSubmit={submit}>
          {register && (
            <div className="field">
              <label>Your name</label>
              <div className="search-box" style={{ width: "100%" }}>
                <UserRound size={15} color="#839087" />
                <input autoComplete="name" minLength={2} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Vinod Kuwar" />
              </div>
            </div>
          )}
          <div className="field">
            <label>Email address</label>
            <div className="search-box" style={{ width: "100%" }}>
              <Mail size={15} color="#839087" />
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            </div>
          </div>
          <div className="field">
            <label>Password</label>
            <div className="search-box" style={{ width: "100%" }}>
              <LockKeyhole size={15} color="#839087" />
              <input type="password" autoComplete={register ? "new-password" : "current-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
            </div>
          </div>
          {error && <div role="alert" style={{ color: "#b95742", fontSize: 11 }}>{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={submitting} style={{ marginTop: 5, padding: 12, width: "100%" }}>
            {submitting ? (register ? "Creating account..." : "Signing in...") : (register ? "Create your account" : "Sign in")}
          </button>
        </form>
        {!register && (
          <div style={{ marginTop: 17, padding: 12, background: "#f4f7f3", borderRadius: 9, fontSize: 10, lineHeight: 1.65, color: "#77857b" }}>
            <strong style={{ color: "#3d5947" }}>{apiConfigured() ? "API connected" : "Demo mode"}</strong><br />
            {apiConfigured() ? "Sign in with demo@gather.app · Pantry123! or your registered account." : "Use any valid email and 8+ character password while the API is not configured."}
          </div>
        )}
        <p className="auth-foot">
          {register ? "Already have an account?" : "New to Gather?"}{" "}
          <Link href={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link>
        </p>
        <div style={{ textAlign: "center", fontSize: 9, color: "#9aa59e", marginTop: 20 }}>
          {apiConfigured() ? "AUTHENTICATED API MODE" : "DEMO MODE · DATA STAYS IN THIS BROWSER"}
        </div>
        <div style={{ textAlign: "center", fontSize: 9, color: "#a2aaa4", marginTop: 10 }}>
          Developed by Vinod Kuwar · © 2026
        </div>
      </div>
    </main>
  );
}
