import { motion } from 'framer-motion';

export default function AnimatedBackground() {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <motion.div
        style={{
          position: 'absolute',
          width: 520,
          height: 520,
          left: -160,
          top: -140,
          borderRadius: 999,
          background: 'radial-gradient(circle at 30% 30%, rgba(109,94,243,0.75), rgba(109,94,243,0.0) 60%)',
          filter: 'blur(2px)',
        }}
        animate={{ x: [0, 40, 0], y: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        style={{
          position: 'absolute',
          width: 560,
          height: 560,
          right: -180,
          top: -180,
          borderRadius: 999,
          background: 'radial-gradient(circle at 30% 30%, rgba(56,189,248,0.55), rgba(56,189,248,0.0) 60%)',
        }}
        animate={{ x: [0, -30, 0], y: [0, 35, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        style={{
          position: 'absolute',
          width: 620,
          height: 620,
          left: '35%',
          bottom: -260,
          borderRadius: 999,
          background: 'radial-gradient(circle at 30% 30%, rgba(168,85,247,0.45), rgba(168,85,247,0.0) 62%)',
        }}
        animate={{ x: [0, 25, 0], y: [0, -20, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}
