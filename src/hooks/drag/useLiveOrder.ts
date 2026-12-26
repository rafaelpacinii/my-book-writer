import { useRef } from "react";
import { useOrderMotion } from "./useOrderMotion";
import { useDragSensor } from "./useDragSensor";
import { projectOrder, type DragIntent } from "./intent";
import type { Point } from "./autoscroll";

interface Options {
  id: string;
  ids: string[];
  layout: "list" | "grid";
  disabled?: boolean;
  reorderDisabled?: boolean;
  commit: (ids: string[], intent: DragIntent) => Promise<void | boolean>;
  alternate?: {
    accepts: (id: string) => boolean;
    pick: (id: string, point: Point) => DragIntent | null;
    step: (id: string, intent: DragIntent | null, direction: number) => DragIntent | null;
    describe: (intent: DragIntent) => string;
    commit: (intent: DragIntent) => Promise<void | boolean>;
  };
}

export function useLiveOrder(options: Options) {
  const container = useRef<HTMLDivElement>(null);
  const snapshot = useRef<{ scope: string; ids: string[]; slots: DOMRect[] } | null>(null);
  const sameScope = () => snapshot.current?.scope === options.id
    && snapshot.current.ids.length === options.ids.length
    && snapshot.current.ids.every((id, index) => id === options.ids[index]);
  const intentAt = (id: string, anchor: string, side: DragIntent["side"]): DragIntent =>
    ({ id, from: options.id, to: options.id, anchor, side, kind: "order" });

  const drag = useDragSensor({
    disabled: options.disabled,
    begin(id) {
      const node = container.current;
      const alternateSource = options.alternate?.accepts(id);
      if (!options.ids.includes(id) && !alternateSource) return false;
      const bounds = node?.getBoundingClientRect();
      const slots = node && bounds ? [...node.querySelectorAll(":scope > [data-drag-id]")].map(item => {
        const rect = item.getBoundingClientRect();
        return new DOMRect(rect.x - bounds.x + node.scrollLeft, rect.y - bounds.y + node.scrollTop, rect.width, rect.height);
      }) : [];
      snapshot.current = { scope: options.id, ids: options.ids, slots };
      return true;
    },
    pick(id, point) {
      const external = options.alternate?.pick(id, point);
      if (external) return external;
      const node = container.current;
      if (!sameScope() || !node || options.reorderDisabled || !document.elementFromPoint(point.x, point.y) ||
        !node.contains(document.elementFromPoint(point.x, point.y))) return null;
      const bounds = node.getBoundingClientRect();
      const x = point.x - bounds.x + node.scrollLeft;
      const y = point.y - bounds.y + node.scrollTop;
      const slots = snapshot.current!.slots;
      const distance = (r: DOMRect) =>
        Math.hypot(Math.max(r.left - x, x - r.right, 0), Math.max(r.top - y, y - r.bottom, 0));
      const index = slots.reduce((closest, rect, i) =>
        closest === -1 || distance(rect) < distance(slots[closest]) ? i : closest, -1);
      const slot = snapshot.current!.slots[index];
      const anchor = options.ids[index];
      if (!slot || anchor === id) return null;
      const horizontal = options.layout === "grid" && snapshot.current!.slots.some(r => Math.abs(r.y - slot.y) < 2 && r.x !== slot.x);
      const side = (horizontal ? x >= slot.x + slot.width / 2 : y >= slot.y + slot.height / 2) ? "after" : "before";
      const intent = intentAt(id, anchor, side);
      return projectOrder(options.ids, intent) === options.ids ? null : intent;
    },
    step(id, current, direction) {
      if (!sameScope()) return null;
      if (options.reorderDisabled || !options.ids.includes(id) || (current && current.kind !== "order")) {
        return options.alternate?.step(id, current, direction) ?? null;
      }
      const order = current ? projectOrder(options.ids, current) : options.ids;
      const next = order[order.indexOf(id) + direction];
      if (!next) return options.alternate?.step(id, current, direction) ?? current;
      const intent = intentAt(id, next, direction > 0 ? "after" : "before");
      return projectOrder(options.ids, intent) === options.ids ? null : intent;
    },
    describe(intent) {
      return intent.kind === "order"
        ? `Posição ${projectOrder(options.ids, intent).indexOf(intent.id) + 1} de ${options.ids.length}.`
        : options.alternate?.describe(intent) ?? "";
    },
    async commit(intent) {
      if (!sameScope()) return false;
      if (intent.kind !== "order") return options.alternate?.commit(intent);
      if (options.reorderDisabled) return false;
      const next = projectOrder(options.ids, intent);
      if (next !== options.ids) return options.commit(next, intent);
    },
  });
  const ids = drag.state?.intent?.kind === "order" && sameScope()
    ? projectOrder(options.ids, drag.state.intent) : options.ids;

  useOrderMotion(container, drag.state?.id, ids.join("\0"));

  return {
    ...drag, ids,
    item: (id: string) => ({
      ...drag.item(id),
      "data-drop-active": drag.state?.intent?.kind === "order" && drag.state.intent.anchor === id || undefined,
    }),
    scope: { ref: container, "data-drag-active": Boolean(drag.state) || undefined },
  };
}
