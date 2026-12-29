import { AnimatePresence, motion } from "motion/react";

/** HTML tooltip that springs between points. x, y are in host pixels. */
export function Tip({ show, x, y, hostW, children, side }) {
  const w = 190;
  let left = x - w / 2, top = y - 18;
  let tx = "0%", ty = "-100%";
  if (side || x + w / 2 > hostW - 4) { left = x - 18; tx = "-100%"; ty = "-50%"; top = y; }
  if (left < 4 && !side) left = 4;
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="htip on" role="status" aria-live="polite"
          style={{ translateX: tx, translateY: ty, width: tx === "-100%" ? "auto" : undefined }}
          initial={{ opacity: 0, scale: 0.94, left, top }} animate={{ opacity: 1, scale: 1, left, top }} exit={{ opacity: 0, scale: 0.94 }}
          transition={{ type: "spring", stiffness: 500, damping: 38, opacity: { duration: 0.15 } }}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useHoverIndex(W, L, step, n, onIndex) {
  const idxAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    return Math.max(0, Math.min(n - 1, Math.floor((x - L) / step)));
  };
  return {
    onPointerMove: (e) => onIndex(idxAt(e)),
    onPointerLeave: () => onIndex(null),
    onFocus: () => onIndex(n - 1),
    onBlur: () => onIndex(null),
  };
}

export function keyStep(cur, n, e, set) {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  e.preventDefault();
  set(Math.max(0, Math.min(n - 1, (cur ?? n - 1) + (e.key === "ArrowRight" ? 1 : -1))));
}
