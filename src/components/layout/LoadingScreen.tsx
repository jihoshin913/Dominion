import { motion } from 'framer-motion';

export function LoadingScreen() {
  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center"
      style={{ background: 'var(--bg-void)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Hex grid animation */}
      <div className="relative mb-10">
        <svg width="140" height="140" viewBox="0 0 120 120" className="animate-spin-slow">
          {[0, 60, 120, 180, 240, 300].map((angle, i) => (
            <motion.polygon
              key={i}
              points="60,35 75,45 75,60 60,70 45,60 45,45"
              fill="none"
              stroke="var(--accent-gold)"
              strokeWidth="1.5"
              opacity={0.3}
              transform={`rotate(${angle} 60 60)`}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: [0.2, 0.6, 0.2], scale: 1 }}
              transition={{ duration: 2, delay: i * 0.15, repeat: Infinity }}
            />
          ))}
          <motion.polygon
            points="60,42 70,48 70,58 60,64 50,58 50,48"
            fill="var(--accent-gold)"
            opacity={0.8}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </svg>
      </div>

      <h1
        className="font-display text-5xl tracking-[0.35em] uppercase mb-5"
        style={{ color: 'var(--accent-gold)', fontWeight: 700 }}
      >
        DOMINION
      </h1>

      <motion.p
        className="text-base font-medium"
        style={{ color: 'var(--text-secondary)' }}
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        Establishing connection...
      </motion.p>
    </motion.div>
  );
}
