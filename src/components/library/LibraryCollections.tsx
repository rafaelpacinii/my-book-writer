import { useLocation } from "react-router";
import { ChevronDown, Library } from "lucide-react";
import { useSidePanelMotion } from "@/hooks/useSidePanelMotion";
import { LibraryArchives } from "./LibraryArchives";
import { LibraryTypeFilter } from "@/components/library/LibraryTypeFilter";
import { LibraryFilters } from "@/components/library/LibraryFilters";
import { LibraryRecentBooks } from "@/components/library/LibraryRecentBooks";
import type { useLibrary } from "@/hooks/useLibrary";
import panels from "@/components/shared/panelWorkspace.module.css";
import styles from "@/components/library/libraryWorkspace.module.css";

export function LibraryCollections({ lib }: { lib: ReturnType<typeof useLibrary> }) {
  const { pathname } = useLocation();
  const drawerMotion = useSidePanelMotion({ isOpen: lib.navigation.isOpen, side: "top", mode: "fixed", routeKey: pathname });

  return (
    <nav aria-label="Navegação da biblioteca" className={`${panels.navigation} ${styles.navigation}`}
      data-open={lib.navigation.isOpen} data-drawer-mounted={drawerMotion.isMounted}>
      <button type="button" className={panels.filterToggle} onClick={lib.navigation.toggle}
        aria-expanded={lib.navigation.isOpen} aria-controls="library-navigation">
        <Library size={16} aria-hidden="true" />Navegação e filtros<ChevronDown size={14} aria-hidden="true" />
      </button>
      <div id="library-navigation" className={styles.navigationContent}
        onTransitionEnd={drawerMotion.onTransitionEnd} {...drawerMotion.panelAttrs}>
        <div className={styles.typeNavigation}>
          <LibraryTypeFilter value={lib.typeFilter} onChange={lib.setTypeFilter} scopeKind={lib.scope.kind} />
        </div>
        <LibraryFilters lib={lib} />
        {lib.scope.kind !== "root" && <LibraryRecentBooks lib={lib} />}
        <LibraryArchives />
      </div>
    </nav>
  );
}
