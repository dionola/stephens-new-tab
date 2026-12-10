import React, { FC } from "react";
import { useCompanion } from "../../shared/companion";
import { API } from "../../types";
import { Data, Response, defaultData } from "./types";

const AppleNotesSettings: FC<API<Data>> = ({ data = defaultData, setData }) => {
  const { data: res } = useCompanion<Response>("/notes?limit=60", 0);
  return (
    <div className="plus-settings">
      <label>
        Show
        <select value={data.mode} onChange={(e) => setData({ ...data, mode: e.target.value as Data["mode"] })}>
          <option value="recent">Recent notes</option>
          <option value="pinned">One pinned note</option>
        </select>
      </label>
      {data.mode === "pinned" ? (
        <label>
          Note
          <select
            value={data.pinnedId ?? ""}
            onChange={(e) => {
              const n = res?.notes.find((x) => x.id === e.target.value);
              setData({ ...data, pinnedId: n?.id ?? null, pinnedTitle: n?.title ?? "" });
            }}
          >
            <option value="">Choose a note…</option>
            {res?.notes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title} — {n.folder}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <label>
            Folder
            <select value={data.folder} onChange={(e) => setData({ ...data, folder: e.target.value })}>
              <option value="">All folders</option>
              {[...new Set(res?.folders.filter((f) => f.count).map((f) => f.name))].map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label>
            Number of notes
            <input type="number" min={1} max={12} value={data.max} onChange={(e) => setData({ ...data, max: Number(e.target.value) || 4 })} />
          </label>
        </>
      )}
      <label>
        <input type="checkbox" checked={data.showSnippets} onChange={(e) => setData({ ...data, showSnippets: e.target.checked })} /> Show previews
      </label>
      <label>
        <input type="checkbox" checked={data.showCapture} onChange={(e) => setData({ ...data, showCapture: e.target.checked })} /> Quick capture box
      </label>
      <p className="plus-hint">Click a title to open it in Notes. ⚡ asks Claude to summarise it.</p>
    </div>
  );
};

export default AppleNotesSettings;
