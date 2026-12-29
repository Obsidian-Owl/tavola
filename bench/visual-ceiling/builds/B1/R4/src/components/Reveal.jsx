import { motion } from "motion/react";

export const ease = [0.2, 0.7, 0.2, 1];

export default function Reveal({ as = "div", delay = 0, children, ...rest }) {
  const M = motion[as];
  return (
    <M initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.9, ease, delay }} {...rest}>
      {children}
    </M>
  );
}
