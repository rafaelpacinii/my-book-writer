import { formatLastEdited } from "@/utils/format";
import { libraryBookUpdateTimestamp } from "@/utils/libraryRecentBooks";

export function updatedLabel(value: string) {
  const timestamp = libraryBookUpdateTimestamp(value);
  const label = formatLastEdited(timestamp ? new Date(timestamp).toISOString() : undefined);
  return label.startsWith("em ") ? label.slice(3) : label[0].toUpperCase() + label.slice(1);
}
