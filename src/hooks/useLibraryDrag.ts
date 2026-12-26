import { useState } from "react";
import { useLiveOrder } from "@/hooks/drag/useLiveOrder";
import type { DragIntent } from "@/hooks/drag/intent";
import type { Book } from "@/types/book";
import type { LibraryCollection, LibraryDragSource, LibraryMoveTarget, LibraryScope } from "@/types/library";

const targetKey = (target: LibraryMoveTarget) => target.kind === "root" ? "root"
  : `${target.kind}:${target.collection.id}:${target.direct ? "direct" : "card"}`;
const targetName = (target: LibraryMoveTarget) => target.kind === "root" ? "Biblioteca" : target.collection.name;

export function useLibraryDrag(
  scope: LibraryScope, collections: LibraryCollection[], books: Book[], view: "grid" | "list",
  disabled: boolean, filtered: boolean,
  canMove: (source: LibraryDragSource, target: LibraryMoveTarget) => boolean,
  move: (source: LibraryDragSource, target: LibraryMoveTarget) => Promise<void | boolean>,
  reorder: (ids: string[]) => Promise<void | boolean>,
) {
  const [hover, setHover] = useState<string>();
  const [openMenu, setOpenMenu] = useState<string>();
  const scopeId = "collection" in scope ? scope.collection.id : scope.kind;
  const targets: LibraryMoveTarget[] = [{ kind: "root" }, ...collections,
    ...collections.map(target => ({ ...target, direct: true }))];
  const byKey = new Map(targets.map(target => [targetKey(target), target]));
  const sourceFor = (id: string): LibraryDragSource | undefined => {
    if (books.some(book => book.id === id)) return { id, kind: "book" };
    if (collections.some(entry => entry.kind === "series" && entry.collection.id === id)) return { id, kind: "series" };
  };
  const toIntent = (id: string, to: string): DragIntent =>
    ({ id, from: scopeId, to, kind: "move", anchor: null, side: "after" });
  const drag = useLiveOrder({
    id: scopeId, ids: scope.kind === "series" ? scope.books.map(book => book.id) : [],
    disabled, layout: view, reorderDisabled: filtered, commit: reorder,
    alternate: {
      accepts: id => {
        setHover(undefined);
        setOpenMenu(undefined);
        return Boolean(sourceFor(id));
      },
      pick(id, { x, y }) {
        const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-library-drop], [data-library-drag-menu]");
        const menu = hit?.dataset.libraryDragMenu;
        const key = hit?.dataset.libraryDrop;
        setHover(key);
        if (menu) setOpenMenu(menu);
        else if (!hit?.closest("[data-library-menu-owner]")) setOpenMenu(undefined);
        const target = key && byKey.get(key);
        const source = sourceFor(id);
        if (key && target && source && canMove(source, target)) return toIntent(id, key);
        return null;
      },
      step(id, current, direction) {
        const source = sourceFor(id);
        if (!source) return null;
        const valid = targets.filter(target => (target.kind === "root" || target.direct) && canMove(source, target));
        const currentIndex = valid.findIndex(target => targetKey(target) === current?.to);
        const index = currentIndex < 0 ? (direction > 0 ? 0 : valid.length - 1) : currentIndex + direction;
        return valid[index] ? toIntent(id, targetKey(valid[index])) : current;
      },
      describe(intent) {
        const target = byKey.get(intent.to);
        return target ? `Mover para ${targetName(target)}.` : "";
      },
      async commit(intent) {
        const target = byKey.get(intent.to);
        const source = sourceFor(intent.id);
        if (intent.from !== scopeId || !target || !source || !canMove(source, target)) return false;
        return move(source, target);
      },
    },
  });
  const dragging = drag.state ? sourceFor(drag.state.id) : undefined;
  const hovered = dragging && hover ? byKey.get(hover) : undefined;
  return {
    ...drag, dragging, menu: dragging ? openMenu : undefined,
    feedback: hovered && dragging && !canMove(dragging, hovered)
      ? `Destino indisponível. ${dragging.kind === "series" && hovered.kind === "series"
        ? "Uma série não pode ficar dentro de outra série." : "O item já está neste destino ou o acervo está ocupado."}`
      : drag.state?.intent?.kind === "move" ? drag.message : "",
    target(target: LibraryMoveTarget) {
      const key = targetKey(target);
      return {
        "data-library-drop": key,
        "data-drop-ready": Boolean(dragging && canMove(dragging, target)),
        "data-drop-active": drag.state?.intent?.kind === "move" && drag.state.intent.to === key,
      };
    },
  };
}
