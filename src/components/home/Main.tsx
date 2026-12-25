import { useProfile } from "@/hooks/useProfile";
import { useBooks } from "@/hooks/useBooks";
import { libraryRecentBooks } from "@/utils/libraryRecentBooks";
import { PageContent } from "@/components/shared/PageContent";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRegion } from "@/components/ui/LoadingRegion";
import { Greeting } from "./Greeting";
import { ContinueCard } from "./ContinueCard";
import { EmptyHomeCard } from "./EmptyHomeCard";
import { RecentBooks } from "./RecentBooks";
import { PersistenceNotice } from "./PersistenceNotice";
import { HomeSkeleton } from "./HomeSkeleton";
import { HomeWritingGoalsCard } from "./HomeWritingGoalsCard";
import { useHomeFocus } from "./useHomeFocus";
import styles from "./home.module.css";

export function Main() {
  const profile = useProfile();
  const books = useBooks(profile.profile?.id);
  const isLoading = profile.isLoading || books.isLoading;
  const error = profile.error || books.error;
  const [latest, ...others] = libraryRecentBooks(books.books, { kind: "root" }, 4);
  const focus = useHomeFocus(isLoading, error);

  function retry() {
    focus.afterRetry();
    if (profile.error) void profile.refreshProfile();
    if (books.error) void books.refreshBooks();
  }

  return (
    <PageContent className={styles.page}>
      <div ref={focus.ref} className={styles.home}>
        <Greeting name={profile.profile?.display_name} loading={profile.isLoading}
          showLibrary={!others.length} showCreate={Boolean(latest || error)} />
        {error && <div className={styles.notice}><ErrorState message={error} onRetry={retry} /></div>}
        {(!error || latest) && (
          <LoadingRegion isLoading={isLoading} label="Carregando seus livros" skeleton={<HomeSkeleton />}>
            <div className={styles.work}>
              {latest ? <ContinueCard book={latest} /> : <EmptyHomeCard />}
              <HomeWritingGoalsCard key={latest?.id} profileId={profile.profile?.id}
                latestBookId={latest?.id} latestBookTitle={latest?.title} />
            </div>
            {others.length > 0 && <RecentBooks books={others} />}
          </LoadingRegion>
        )}
        <PersistenceNotice />
      </div>
    </PageContent>
  );
}
