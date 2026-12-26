export interface DragIntent {
  id: string;
  from: string;
  to: string;
  anchor: string | null;
  side: "before" | "after";
  kind: "order" | "move" | "stage";
}

export function projectOrder(ids: string[], intent: DragIntent): string[] {
  if (!ids.includes(intent.id) || intent.anchor === intent.id) return ids;
  const next = ids.filter(id => id !== intent.id);
  const anchor = intent.anchor === null ? -1 : next.indexOf(intent.anchor);
  if (intent.anchor !== null && anchor === -1) return ids;
  next.splice(anchor === -1 ? next.length : anchor + Number(intent.side === "after"), 0, intent.id);
  return next.every((id, index) => id === ids[index]) ? ids : next;
}
