import { ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { Skeleton } from "@/components/ui/Skeleton";
import { LinkButton } from "@/components/ui/LinkButton";
import styles from "./home.module.css";

interface Props {
  name?: string;
  loading: boolean;
  showLibrary: boolean;
  showCreate: boolean;
}

export function LibraryLink() {
  return (
    <Link to="/library" className={styles.library}>
      Explorar biblioteca <ArrowUpRight size={16} aria-hidden="true" />
    </Link>
  );
}

export function Greeting({ name, loading, showLibrary, showCreate }: Props) {
  const firstName = name?.trim().split(/\s+/)[0];
  return (
    <header className={styles.header}>
      <LoadingRegion isLoading={loading} label="Carregando seu espaço"
        className="min-w-0 flex-1" skeleton={<Skeleton className="h-9 w-full max-w-64" />}>
        <h1>{firstName ? `Bom te ver, ${firstName}.` : "Seu estúdio de escrita."}</h1>
      </LoadingRegion>
      {showLibrary && <LibraryLink />}
      {showCreate && (
        <LinkButton variant="outline" to="/books/new">
          <Plus size={16} aria-hidden="true" />Criar um livro
        </LinkButton>
      )}
    </header>
  );
}
