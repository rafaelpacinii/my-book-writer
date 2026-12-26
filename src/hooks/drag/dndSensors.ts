import { KeyboardSensor, PointerActivationConstraints, PointerSensor } from "@dnd-kit/dom";

export const dndSensors = [
  PointerSensor.configure({
    activationConstraints: [
      new PointerActivationConstraints.Distance({ value: 6 }),
    ],
  }),
  KeyboardSensor,
];

export function setBodyDragActive(active: boolean) {
  if (typeof document === "undefined") return;
  if (active) document.body.dataset.dragActive = "true";
  else delete document.body.dataset.dragActive;
}

export function restoreHandleFocus(id: string) {
  requestAnimationFrame(() => {
    const target = [...document.querySelectorAll<HTMLButtonElement>("[data-drag-handle]")]
      .find((button) => button.dataset.dragHandle === id);
    target?.focus({ preventScroll: true });
  });
}

export function arraysEqual(a: string[], b: string[]) {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}
