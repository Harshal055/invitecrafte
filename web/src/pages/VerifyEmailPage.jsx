import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { inviteApi } from "../services/api";
import { useInviteStore } from "../store/useInviteStore";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const markEmailVerified = useInviteStore((s) => s.markEmailVerified);
  const [status, setStatus] = useState(token ? "checking" : "failed");
  const started = useRef(false);

  useEffect(() => {
    // A link can only be used once, so don't send it twice (React dev mode runs effects twice)
    if (!token || started.current) return;
    started.current = true;
    inviteApi
      .verifyEmail(token)
      .then((data) => {
        markEmailVerified(data.user);
        setStatus("done");
      })
      .catch(() => setStatus("failed"));
  }, [token, markEmailVerified]);

  return (
    <div className="mx-auto max-w-sm px-4 py-24" role="status">
      {status === "checking" && <h1 className="font-display text-3xl font-bold tracking-tight">Confirming your email…</h1>}
      {status === "done" && (
        <>
          <h1 className="font-display text-3xl font-bold tracking-tight">Email confirmed</h1>
          <p className="mt-2 text-muted">Thanks. Your account is all set.</p>
          <Link to="/dashboard" className="btn btn-primary mt-6 min-h-12 w-full">
            Go to your events
          </Link>
        </>
      )}
      {status === "failed" && (
        <>
          <h1 className="font-display text-3xl font-bold tracking-tight">This link didn&apos;t work</h1>
          <p className="mt-2 text-muted">
            It may have expired or already been used. Sign in and use &quot;Send a new link&quot; on your events page.
          </p>
          <Link to="/dashboard" className="btn btn-primary mt-6 min-h-12 w-full">
            Go to your events
          </Link>
        </>
      )}
    </div>
  );
}
