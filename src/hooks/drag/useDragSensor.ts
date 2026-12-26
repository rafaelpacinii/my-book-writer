import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { scrollAtEdge, type Point } from "./autoscroll";
import type { DragIntent } from "./intent";

interface Options {
  disabled?: boolean;
  begin: (id: string) => boolean;
  pick: (id: string, point: Point) => DragIntent | null;
  step: (id: string, intent: DragIntent | null, direction: number) => DragIntent | null;
  describe: (intent: DragIntent) => string;
  commit: (intent: DragIntent) => Promise<void | boolean>;
}

interface Gesture {
  id: string;
  button: HTMLButtonElement;
  stop: () => void;
  active: boolean;
  keyboard?: boolean;
  intent: DragIntent | null;
}

export function useDragSensor(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const gesture = useRef<Gesture | null>(null);
  const writing = useRef(false);
  const mounted = useRef(true);
  const [state, setState] = useState<{ id: string; intent: DragIntent | null } | null>(null);
  const [message, setMessage] = useState("");

  function activate(g: Gesture) {
    if (!latest.current.begin(g.id)) return false;
    g.active = true;
    document.body.dataset.dragActive = "true";
    setState({ id: g.id, intent: null });
    setMessage("Use as setas para mover, Espaço ou Enter para confirmar e Escape para cancelar.");
    return true;
  }

  function project(g: Gesture, intent: DragIntent | null) {
    if (JSON.stringify(g.intent) === JSON.stringify(intent)) return;
    g.intent = intent;
    setState({ id: g.id, intent });
    setMessage(intent ? latest.current.describe(intent) : "Sem alteração.");
  }

  async function finish(g: Gesture, confirmed: boolean) {
    if (gesture.current !== g) return;
    gesture.current = null;
    g.stop();
    if (!g.active) return;
    delete document.body.dataset.dragActive;
    setState(null);
    if (confirmed && g.intent && !latest.current.disabled) {
      writing.current = true;
      try {
        const result = await latest.current.commit(g.intent);
        setMessage(result === false ? "Não foi possível mover. Pegue a alça para tentar novamente." : "Movimento confirmado.");
      } catch {
        setMessage("Não foi possível mover. Pegue a alça para tentar novamente.");
      } finally {
        writing.current = false;
      }
    } else {
      setMessage(confirmed ? "Sem alteração." : "Movimento cancelado.");
    }
    requestAnimationFrame(() => {
      if (!mounted.current) return;
      const replacement = [...document.querySelectorAll<HTMLButtonElement>("[data-drag-handle]")]
        .find(button => button.dataset.dragHandle === g.id);
      const target = g.button.isConnected ? g.button : replacement;
      if (target) target.focus({ preventScroll: true });
      else if (document.activeElement === document.body) {
        document.querySelector<HTMLElement>("[data-library-catalog]")?.focus({ preventScroll: true });
      }
    });
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const current = gesture.current;
      if (!current) return;
      gesture.current = null;
      current.stop();
      if (current.active) delete document.body.dataset.dragActive;
    };
  }, []);

  useLayoutEffect(() => {
    const current = gesture.current;
    if (!state || !current?.keyboard) return;
    const button = [...document.querySelectorAll<HTMLButtonElement>("[data-drag-handle]")]
      .find(item => item.dataset.dragHandle === current.id);
    if (button) {
      current.button = button;
      button.focus({ preventScroll: true });
    }
  }, [state]);

  function pointer(id: string, event: PointerEvent<HTMLButtonElement>) {
    if (latest.current.disabled || writing.current || gesture.current || event.button !== 0 || !event.isPrimary) return;
    const button = event.currentTarget;
    const pointerId = event.pointerId;
    const capture = document.body;
    const origin = { x: event.clientX, y: event.clientY };
    let position = origin;
    let frame = 0;
    const g: Gesture = { id, button, active: false, intent: null, stop: cleanup };
    gesture.current = g;
    function tick() {
      if (scrollAtEdge(position)) project(g, latest.current.pick(id, position));
      frame = requestAnimationFrame(tick);
    }
    function move(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) return;
      position = { x: e.clientX, y: e.clientY };
      if (!g.active) {
        if (Math.hypot(position.x - origin.x, position.y - origin.y) < 6) return;
        if (!activate(g)) { cancel(); return; }
        capture.setPointerCapture(pointerId);
        frame = requestAnimationFrame(tick);
      }
      project(g, latest.current.pick(id, position));
    }
    function end(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointerId) return;
      if (g.active) {
        e.preventDefault();
        const suppress = (click: MouseEvent) => {
          click.preventDefault();
          click.stopImmediatePropagation();
        };
        window.addEventListener("click", suppress, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", suppress, true), 0);
        project(g, latest.current.pick(id, { x: e.clientX, y: e.clientY }));
      }
      void finish(g, true);
    }
    function cancel() { void finish(g, false); }
    function escape(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    }
    function cleanup() {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("resize", cancel);
      capture.removeEventListener("lostpointercapture", cancel);
      if (capture.hasPointerCapture(pointerId)) capture.releasePointerCapture(pointerId);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape, true);
    window.addEventListener("blur", cancel);
    window.addEventListener("resize", cancel);
    capture.addEventListener("lostpointercapture", cancel);
  }

  function keyboard(id: string, event: KeyboardEvent<HTMLButtonElement>) {
    const confirm = event.key === " " || event.key === "Enter";
    const g = gesture.current;
    if (!g) {
      if (latest.current.disabled || writing.current || !(confirm && !event.repeat)) return;
      event.preventDefault();
      event.stopPropagation();
      const next = { id, button: event.currentTarget, active: false, keyboard: true, intent: null, stop: () => {} };
      if (activate(next)) gesture.current = next;
      return;
    }
    if (g.id !== id) return;
    const direction = ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1
      : ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : 0;
    if (!confirm && !direction && event.key !== "Escape" && event.key !== "Tab") return;
    if (event.key !== "Tab") event.preventDefault();
    event.stopPropagation();
    if (direction) {
      project(g, latest.current.step(id, g.intent, direction));
      requestAnimationFrame(() => g.button.scrollIntoView({ block: "nearest", inline: "nearest" }));
    } else if (!event.repeat) {
      if (event.key === "Tab") {
        gesture.current = null;
        delete document.body.dataset.dragActive;
        setState(null);
        setMessage("Movimento cancelado.");
      } else void finish(g, confirm);
    }
  }

  return {
    state, message,
    handle: (id: string) => ({
      "data-drag-handle": id,
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => pointer(id, e),
      onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => keyboard(id, e),
      onBlur: (e: React.FocusEvent<HTMLButtonElement>) => {
        const current = gesture.current;
        if (current?.keyboard && e.relatedTarget instanceof HTMLElement) {
          gesture.current = null;
          delete document.body.dataset.dragActive;
          setState(null);
          setMessage("Movimento cancelado.");
        }
      },
      onClick: (e: React.MouseEvent) => { e.stopPropagation(); },
    }),
    item: (id: string) => ({
      "data-drag-id": id,
      "data-dragging": state?.id === id || undefined,
    }),
  };
}

export type DragHandleProps = ReturnType<ReturnType<typeof useDragSensor>["handle"]>;
