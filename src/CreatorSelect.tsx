import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

export type CreatorOption = {
  id: string;
  name: string;
  mid: string;
  videoCount: number;
  placeCount: number;
};

type Props = {
  creators: CreatorOption[];
  selectedId: string;
  onSelect: (id: string) => void;
};

function CreatorSelect({ creators, selectedId, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = creators.find((creator) => creator.id === selectedId) ?? creators[0];

  useEffect(() => {
    if (!open) return;
    function onDocumentMouseDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocumentMouseDown);
    return () => document.removeEventListener("mousedown", onDocumentMouseDown);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return creators;
    return creators.filter(
      (creator) => creator.name.toLowerCase().includes(q) || creator.mid.includes(q),
    );
  }, [creators, query]);

  function toggleOpen() {
    setOpen((isOpen) => {
      if (!isOpen) {
        window.setTimeout(() => inputRef.current?.focus(), 0);
      }
      return !isOpen;
    });
  }

  function choose(id: string) {
    onSelect(id);
    setOpen(false);
    setQuery("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Enter" && filtered.length > 0) {
      choose(filtered[0].id);
    }
  }

  return (
    <div className="creator-select" ref={rootRef}>
      <button
        type="button"
        className="creator-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleOpen}
      >
        <span className="creator-select-name">{selected.name}</span>
        <span className="creator-select-caret">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="creator-select-panel" role="listbox" aria-label="选择 UP 主">
          <input
            ref={inputRef}
            className="creator-select-search"
            type="search"
            placeholder="搜索 UP 主名称或 uid…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <ul className="creator-select-list">
            {filtered.map((creator) => (
              <li key={creator.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={creator.id === selectedId}
                  className={creator.id === selectedId ? "is-selected" : ""}
                  onClick={() => choose(creator.id)}
                >
                  <span className="creator-select-name">{creator.name}</span>
                  <span className="creator-select-meta">
                    {creator.videoCount} 条视频 · {creator.placeCount} 个地点 · uid {creator.mid}
                  </span>
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="creator-select-empty">没有匹配的 UP 主</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default CreatorSelect;
