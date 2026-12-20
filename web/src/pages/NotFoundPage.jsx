import React from "react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-muted">Check the address, or head back to your events.</p>
      <Link to="/dashboard" className="btn btn-primary mt-6">
        Go to your events
      </Link>
    </div>
  );
}
