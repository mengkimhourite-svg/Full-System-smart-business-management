import React, { memo, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useTheme } from '../../hooks/useTheme.js';

const glowOrbs = [
  { color: 'rgba(59,130,246,0.15)', size: 400, x: '15%', y: '20%', duration: 20 },
  { color: 'rgba(6,182,212,0.12)', size: 350, x: '75%', y: '60%', duration: 18 },
  { color: 'rgba(139,92,246,0.10)', size: 300, x: '60%', y: '15%', duration: 22 },
  { color: 'rgba(59,130,246,0.08)', size: 250, x: '30%', y: '75%', duration: 25 },
  { color: 'rgba(244,63,94,0.06)', size: 200, x: '85%', y: '25%', duration: 28 },
];

const lightOrbs = [
  { color: 'rgba(59,130,246,0.06)', size: 400, x: '15%', y: '20%', duration: 20 },
  { color: 'rgba(6,182,212,0.05)', size: 350, x: '75%', y: '60%', duration: 18 },
  { color: 'rgba(139,92,246,0.04)', size: 300, x: '60%', y: '15%', duration: 22 },
  { color: 'rgba(59,130,246,0.03)', size: 250, x: '30%', y: '75%', duration: 25 },
  { color: 'rgba(244,63,94,0.02)', size: 200, x: '85%', y: '25%', duration: 28 },
];

const darkGridStyle = {
  backgroundImage:
    'linear-gradient(rgba(59,130,246,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.04) 1px, transparent 1px)',
  backgroundSize: '60px 60px',
};

const lightGridStyle = {
  backgroundImage:
    'linear-gradient(rgba(59,130,246,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.06) 1px, transparent 1px)',
  backgroundSize: '60px 60px',
};

const AnimatedBackground = memo(function AnimatedBackground() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const rafRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 50, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 50, damping: 20 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };

      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      rafRef.current = requestAnimationFrame(() => {
        const { x, y } = mouseRef.current;
        mouseX.set(x);
        mouseY.set(y);
        setMousePosition({ x, y });
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [mouseX, mouseY]);

  const activeOrbs = isDark ? glowOrbs : lightOrbs;
  const gridStyle = isDark ? darkGridStyle : lightGridStyle;

  if (!isDark) {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ background: 'linear-gradient(135deg, var(--color-bg), var(--color-surface-secondary), var(--color-bg))' }}>
        <div className="absolute inset-0 opacity-30" style={gridStyle} />

        {activeOrbs.map((orb, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: orb.size,
              height: orb.size,
              left: orb.x,
              top: orb.y,
              background: `radial-gradient(circle, ${orb.color} 0%, transparent 70%)`,
              filter: 'blur(60px)',
              willChange: 'transform, opacity',
            }}
            animate={{
              x: [0, 40, -30, 20, 0],
              y: [0, -35, 25, -15, 0],
              opacity: [0.4, 0.6, 0.3, 0.5, 0.4],
              scale: [1, 1.1, 0.95, 1.05, 1],
            }}
            transition={{
              duration: orb.duration,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}

        <div className="absolute bottom-0 left-0 right-0 h-1/3 opacity-10"
          style={{ background: 'linear-gradient(to top, rgba(59,130,246,0.05) 0%, transparent 100%)' }}
        />
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ background: 'linear-gradient(135deg, var(--color-bg), var(--color-surface), var(--color-bg))' }}>
      {/* Animated grid overlay */}
      <div className="absolute inset-0 opacity-40" style={gridStyle} />

      {/* Main ambient gradient that shifts with mouse */}
      <motion.div
        className="absolute inset-0"
        style={{ willChange: 'transform, opacity' }}
        animate={{
          background: [
            'radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.06) 0%, transparent 60%)',
            'radial-gradient(ellipse at 80% 50%, rgba(139,92,246,0.05) 0%, transparent 60%)',
            'radial-gradient(ellipse at 50% 20%, rgba(6,182,212,0.05) 0%, transparent 60%)',
            'radial-gradient(ellipse at 20% 50%, rgba(59,130,246,0.06) 0%, transparent 60%)',
          ],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
      />

      {/* Mouse-following glow effect */}
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          x: springX,
          y: springY,
          translateX: '-50%',
          translateY: '-50%',
          background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)',
          filter: 'blur(60px)',
          willChange: 'transform',
        }}
      />

      {/* Vertical light beams */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background: 'linear-gradient(180deg, rgba(59,130,246,0.03) 0%, transparent 40%, rgba(139,92,246,0.02) 100%)',
        }}
      />

      {/* Floating orbs with parallax */}
      {activeOrbs.map((orb, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: orb.size,
            height: orb.size,
            left: orb.x,
            top: orb.y,
            background: `radial-gradient(circle, ${orb.color} 0%, transparent 70%)`,
            filter: 'blur(60px)',
            willChange: 'transform, opacity',
          }}
          animate={{
            x: [0, 40, -30, 20, 0],
            y: [0, -35, 25, -15, 0],
            opacity: [0.6, 0.9, 0.5, 0.8, 0.6],
            scale: [1, 1.1, 0.95, 1.05, 1],
          }}
          transition={{
            duration: orb.duration,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Bottom gradient fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-1/3 opacity-20"
        style={{
          background: 'linear-gradient(to top, rgba(59,130,246,0.08) 0%, transparent 100%)',
        }}
      />

      {/* Horizontal light beams */}
      <motion.div
        className="absolute left-1/2 top-1/4 h-px w-[60%] -translate-x-1/2"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(59,130,246,0.3) 50%, transparent 100%)',
          willChange: 'transform, opacity',
        }}
        animate={{
          opacity: [0.1, 0.3, 0.1],
          scaleX: [0.8, 1.1, 0.8],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className="absolute left-1/2 top-2/3 h-px w-[40%] -translate-x-1/2"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.2) 50%, transparent 100%)',
          willChange: 'transform, opacity',
        }}
        animate={{
          opacity: [0.05, 0.2, 0.05],
          scaleX: [0.7, 1.0, 0.7],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
      />

      {/* Subtle noise texture */}
      <div
        className="absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundSize: '128px 128px',
        }}
      />

      {/* Vignette effect */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 0%, var(--color-overlay) 100%)',
        }}
      />

      {/* Corner accent glows */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500/[0.03] rounded-full blur-[100px]" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-violet-500/[0.03] rounded-full blur-[100px]" />
    </div>
  );
});

export default AnimatedBackground;
