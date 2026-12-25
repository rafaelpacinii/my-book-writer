import { Skeleton } from "@/components/ui/Skeleton";
import styles from "./home.module.css";

export function HomeSkeleton() {
  return (
    <div className={styles.work}>
      <div className={styles.lead}>
        <Skeleton className="aspect-[2/3] w-[clamp(86px,9.7cqi,168px)] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-11 w-full max-w-40" />
        </div>
      </div>
    </div>
  );
}
