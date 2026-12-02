import { motion, AnimatePresence } from "framer-motion";
import { Outlet, useLocation } from "@tanstack/react-router";

interface PageTransitionProps {
  className?: string;
  duration?: number;
  yOffset?: number;
}

export default function PageTransition({
  className = "",
  duration = 0.3,
  yOffset = 15,
}: PageTransitionProps) {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: yOffset }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -yOffset }}
        transition={{
          duration,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`w-full h-full ${className}`.trim()}
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  );
}