"use client";

import React from "react";
import { motion, useScroll, useSpring, useReducedMotion } from "framer-motion";

export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const prefersReduced = useReducedMotion();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      style={{
        scaleX,
        background: "linear-gradient(90deg, #2C6779 0%, #EC9D38 50%, #A1373B 100%)",
      }}
      className="fixed top-0 left-0 right-0 h-[3px] z-50 origin-left"
      aria-hidden="true"
    />
  );
}
