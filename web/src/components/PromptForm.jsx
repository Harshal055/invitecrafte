import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wand2 } from "lucide-react";
import { useInviteStore } from "../store/useInviteStore";
import { pickTemplateForPrompt } from "../utils/pickTemplate";

/** "Describe your event" box: creates an invitation and opens it in the editor. */
export default function PromptForm({ label = "Describe your event", suggestions = [], className = "" }) {
  const navigate = useNavigate();
  const createEventFromTemplate = useInviteStore((s) => s.createEventFromTemplate);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(text) {
    const query = text.trim();
    if (!query || busy) return;
    setBusy(true);
    try {
      const evt = await createEventFromTemplate(pickTemplateForPrompt(query), query);
      navigate(`/editor/${evt.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          create(prompt);
        }}
      >
        <label htmlFor="event-prompt" className="field-label">
          {label}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="event-prompt"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Marathi wedding for Arjun & Kavya, emerald green"
            className="field min-h-12 flex-1"
          />
          <button type="submit" disabled={busy || !prompt.trim()} className="btn btn-primary min-h-12 px-5">
            <Wand2 className="h-4 w-4" />
            {busy ? "Creating…" : "Create invitation"}
          </button>
        </div>
      </form>
      {suggestions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <span className="text-muted">Try:</span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy}
              onClick={() => create(s)}
              className="cursor-pointer font-medium text-brand underline decoration-line underline-offset-4 hover:decoration-brand disabled:opacity-60"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
