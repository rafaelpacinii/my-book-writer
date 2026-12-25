import { ShieldCheck } from "lucide-react";
import styles from "./home.module.css";

export function PersistenceNotice() {
  return (
    <footer className={styles.noticeFooter}>
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
      <p>Local por princípio. Seu, por inteiro.</p>
    </footer>
  );
}
