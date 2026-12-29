import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { MoreHorizontal } from "lucide-react";
import type { TitleBarCrumb } from "@/types/navigation";

export function TitleBarCrumbOverflow({ items }: { items: TitleBarCrumb[] }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>("a, span")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setOpen(false); btnRef.current?.focus(); }
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !btnRef.current?.contains(target)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onClick); };
  }, [open]);

  function toggle() {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: Math.max(8, Math.min(rect.left, window.innerWidth - 220)) });
    }
    setOpen((v) => !v);
  }

  return (
    <>
      <button ref={btnRef} type="button" data-motion="nav" onClick={toggle}
        aria-label="Mostrar caminhos intermediários" aria-expanded={open} aria-haspopup="menu"
        className="titlebar-overflow-btn">
        <MoreHorizontal size={13} aria-hidden="true" />
      </button>
      {open && createPortal(
        <div ref={menuRef} role="menu" aria-label="Caminhos intermediários"
          style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
          className="titlebar-overflow-menu">
          {items.map((item, idx) => item.href ? (
            <Link key={`${idx}-${item.label}`} role="menuitem" to={item.href}
              onClick={() => setOpen(false)} className="titlebar-overflow-item">
              {item.label}
            </Link>
          ) : (
            <span key={`${idx}-${item.label}`} role="menuitem" tabIndex={-1} className="titlebar-overflow-item text-muted">
              {item.label}
            </span>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
