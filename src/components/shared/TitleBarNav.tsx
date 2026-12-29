import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { useTitleBarCrumbs } from "@/hooks/useTitleBarCrumbs";
import { useCompactCrumbs } from "@/hooks/useCompactCrumbs";
import { TitleBarCrumbOverflow } from "@/components/shared/TitleBarCrumbOverflow";
import type { TitleBarCrumb } from "@/types/navigation";

function CrumbNode({ crumb, isLast, showChevron }: { crumb: TitleBarCrumb; isLast: boolean; showChevron: boolean }) {
  return (
    <li className="titlebar-crumb-item">
      {showChevron && <ChevronRight size={11} className="titlebar-chevron" aria-hidden="true" />}
      {crumb.href && !isLast ? (
        <Link to={crumb.href} data-motion="link" className="titlebar-link">
          {crumb.label}
        </Link>
      ) : (
        <span className="titlebar-current" aria-current={isLast ? "page" : undefined}>
          {crumb.label}
        </span>
      )}
    </li>
  );
}

export function TitleBarNav() {
  const crumbs = useTitleBarCrumbs();
  const { navRef, listRef, leading, hidden, trailing } = useCompactCrumbs(crumbs);
  if (crumbs.length === 0) return null;

  return (
    <nav ref={navRef} aria-label="Caminho contextual" className="titlebar-nav">
      <ol ref={listRef} className="titlebar-crumbs">
        {leading.map((crumb, index) => (
          <CrumbNode key={`l-${index}-${crumb.label}`} crumb={crumb}
            isLast={hidden.length === 0 && trailing.length === 0 && index === leading.length - 1}
            showChevron={index > 0} />
        ))}
        {hidden.length > 0 && (
          <li className="titlebar-crumb-item">
            <ChevronRight size={11} className="titlebar-chevron" aria-hidden="true" />
            <TitleBarCrumbOverflow items={hidden} />
          </li>
        )}
        {trailing.map((crumb, index) => (
          <CrumbNode key={`t-${index}-${crumb.label}`} crumb={crumb}
            isLast={index === trailing.length - 1} showChevron />
        ))}
      </ol>
    </nav>
  );
}

