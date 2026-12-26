import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { EVENT_CATEGORIES } from "@shared-types/index.js";
import { useInviteStore } from "../store/useInviteStore";
import InvitationCard from "../components/InvitationCard";
import PromptForm from "../components/PromptForm";

export default function TemplateGalleryPage() {
  const [category, setCategory] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const { user, templates, createEventFromTemplate } = useInviteStore();
  const navigate = useNavigate();

  const isFreePlan = String(user?.plan || user?.subscription?.plan || "free").toLowerCase() === "free";
  const filtered = category === "all" ? templates : templates.filter((t) => t.category === category);

  async function handleSelectTemplate(tpl) {
    if (tpl.tier === "premium" && isFreePlan) {
      navigate("/pricing");
      return;
    }
    setBusyId(tpl.id);
    try {
      const evt = await createEventFromTemplate(tpl.id);
      navigate(`/editor/${evt.id}`);
    } catch (err) {
      if (err.code === "UPGRADE_REQUIRED") navigate("/pricing");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight">Choose a design</h1>
      <p className="mt-2 text-muted">Wording, colours and language can all be changed afterwards.</p>

      <PromptForm label="Or describe what you want" className="panel mt-6 p-5" />

      <div role="group" aria-label="Filter by occasion" className="mt-8 flex gap-6 no-scrollbar overflow-x-auto border-b border-line">
        {EVENT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            aria-pressed={category === cat.id}
            onClick={() => setCategory(cat.id)}
            className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm font-medium ${
              category === cat.id ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tpl) => {
          const needsUpgrade = tpl.tier === "premium" && isFreePlan;
          return (
            <li key={tpl.id} className="flex flex-col">
              <div className="flex justify-center rounded-xl bg-sunken p-6">
                <InvitationCard designData={tpl.designData} guestName="Amit" compact className="w-full max-w-60" />
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">{tpl.title}</h2>
                {tpl.tier === "premium" && (
                  <span className="shrink-0 rounded-md bg-accent-soft px-2 py-1 text-xs font-semibold text-accent-ink">
                    Premium
                  </span>
                )}
              </div>
              <p className="mb-4 mt-1 text-sm leading-relaxed text-muted">{tpl.description}</p>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => handleSelectTemplate(tpl)}
                className={`btn mt-auto ${needsUpgrade ? "btn-secondary" : "btn-primary"}`}
              >
                {needsUpgrade ? "Unlock from ₹99" : busyId === tpl.id ? "Creating…" : "Use this design"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
