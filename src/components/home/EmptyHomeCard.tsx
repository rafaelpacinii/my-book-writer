import { ArrowUpRight } from "lucide-react";
import { LinkButton } from "@/components/ui/LinkButton";
import { ContinueArtwork } from "./ContinueArtwork";
import styles from "./home.module.css";

export function EmptyHomeCard() {
  return (
    <section className={styles.lead}>
      <ContinueArtwork />
      <div className="min-w-0">
        <p className="editorial-eyebrow">Primeiro livro</p>
        <h2>Comece sua primeira história</h2>
        <p>Dê um título ao livro. Você poderá mudá-lo depois.</p>
        <LinkButton data-home-primary to="/books/new">
          Criar primeiro livro <ArrowUpRight size={16} aria-hidden="true" />
        </LinkButton>
      </div>
    </section>
  );
}
