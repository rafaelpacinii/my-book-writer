import type { ReactNode } from "react";
import { LibraryViewToggle } from "@/components/library/LibraryViewToggle";
import styles from "./panelWorkspace.module.css";

interface Props {
  title: string;
  count: string;
  announceCount?: boolean;
  label: string;
  view: "grid" | "list";
  onChange: (view: "grid" | "list") => void;
  children?: ReactNode;
}

export function CatalogResults({ title, count, announceCount, label, view, onChange, children }: Props) {
  return (
    <div className={styles.results}>
      <div className={styles.summary}>
        <h2>{title} <span role={announceCount ? "status" : undefined}>{count}</span></h2>
        {children}
      </div>
      <LibraryViewToggle label={label} view={view} onChange={onChange} />
    </div>
  );
}
