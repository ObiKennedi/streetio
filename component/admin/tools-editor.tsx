"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

export type ToolDraft = { name: string; url: string; description: string };

export default function ToolsEditor({ initial, error }: { initial: ToolDraft[]; error?: string }) {
  const [tools, setTools] = useState<ToolDraft[]>(initial);

  const update = (i: number, patch: Partial<ToolDraft>) =>
    setTools((list) => list.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const move = (i: number, dir: -1 | 1) =>
    setTools((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });
  const remove = (i: number) => setTools((list) => list.filter((_, j) => j !== i));

  return (
    <div className="tools-editor">
      <input type="hidden" name="tools" value={JSON.stringify(tools)} />

      {tools.length === 0 && (
        <p className="a-field__hint">No tools yet. Add the links readers need to follow along.</p>
      )}

      <ol className="tools-editor__list">
        {tools.map((tool, i) => (
          <li key={i} className="tools-editor__item">
            <div className="tools-editor__head">
              <span className="tools-editor__num">Tool {i + 1}</span>
              <div className="tools-editor__controls">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move tool ${i + 1} up`}>
                  <ArrowUp size={16} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === tools.length - 1} aria-label={`Move tool ${i + 1} down`}>
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => remove(i)} aria-label={`Remove tool ${i + 1}`}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="tools-editor__fields">
              <label className="a-field">
                <span className="a-field__label">Name</span>
                <input className="a-field__input" value={tool.name} maxLength={80} onChange={(e) => update(i, { name: e.target.value })} placeholder="e.g. Have I Been Pwned" />
              </label>
              <label className="a-field">
                <span className="a-field__label">Link</span>
                <input className="a-field__input" type="url" value={tool.url} onChange={(e) => update(i, { url: e.target.value })} placeholder="https://" />
              </label>
              <label className="a-field tools-editor__wide">
                <span className="a-field__label">What it&rsquo;s for <span className="a-field__optional">(optional)</span></span>
                <input className="a-field__input" value={tool.description} maxLength={280} onChange={(e) => update(i, { description: e.target.value })} placeholder="e.g. Check if your email appeared in a data breach" />
              </label>
            </div>
          </li>
        ))}
      </ol>

      {error && <p className="a-field__err" role="alert">{error}</p>}

      <button
        type="button"
        className="btn btn--quiet"
        onClick={() => setTools((list) => [...list, { name: "", url: "", description: "" }])}
        disabled={tools.length >= 30}
      >
        <Plus aria-hidden="true" size={16} />
        Add tool
      </button>
    </div>
  );
}
