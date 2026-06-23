import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import type { Quote } from "../lib/quotes";
import type { UiStyle } from "../lib/webhook";

const SWIPE_THRESHOLD = 110; // px of drag (or velocity) that commits a swipe

interface Props {
  quote: Quote;
  variant: UiStyle;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

export function QuoteCard({ quote, variant, onSwipeLeft, onSwipeRight }: Props) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-18, 18]);
  const likeOpacity = useTransform(x, [40, 140], [0, 1]);
  const nopeOpacity = useTransform(x, [-140, -40], [1, 0]);

  function flyOut(direction: 1 | -1, commit: () => void) {
    animate(x, direction * window.innerWidth, { type: "tween", duration: 0.28, onComplete: commit });
  }

  const glass = variant === "glass";

  const inner = (
    <>
      <blockquote className="card__quote">“{quote.content}”</blockquote>
      <p className="card__author">— {quote.author}</p>
    </>
  );

  // The frosted panel keeps its own transform (drag/rotate/fly-off) — that does
  // not disable its backdrop-filter; only a *transformed ancestor* would, and
  // there is none (the full-bleed background is a sibling, not a parent).
  return (
    <motion.article
      className={glass ? "glass-card" : "card"}
      style={{ x, rotate }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.6}
      onDragEnd={(_, info) => {
        const past = Math.abs(info.offset.x) > SWIPE_THRESHOLD;
        const fast = Math.abs(info.velocity.x) > 600;
        if (past || fast) {
          if (info.offset.x > 0) flyOut(1, onSwipeRight);
          else flyOut(-1, onSwipeLeft);
        }
      }}
      whileTap={{ cursor: "grabbing" }}
    >
      <motion.div className="stamp stamp--save" style={{ opacity: likeOpacity }}>
        SAVE
      </motion.div>
      <motion.div className="stamp stamp--skip" style={{ opacity: nopeOpacity }}>
        SKIP
      </motion.div>

      {glass ? <div className="glass-content">{inner}</div> : inner}
    </motion.article>
  );
}
