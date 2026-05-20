import { useEffect, useRef } from 'react';
import type { GeneratedWorld } from '@/game/procgen';
import type { RacerState } from '@/game/racing';

interface MinimapProps {
  world: GeneratedWorld;
  racers: RacerState[];
}

export function Minimap({ world, racers }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const points = world.points.filter((_, i) => i % 4 === 0);

    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const p of points) {
      minX = Math.min(minX, p.position.x);
      maxX = Math.max(maxX, p.position.x);
      minZ = Math.min(minZ, p.position.z);
      maxZ = Math.max(maxZ, p.position.z);
    }
    const pad = 20;
    const scaleX = (w - pad * 2) / (maxX - minX || 1);
    const scaleZ = (h - pad * 2) / (maxZ - minZ || 1);
    const scale = Math.min(scaleX, scaleZ);

    const toScreen = (x: number, z: number) => ({
      x: pad + (x - minX) * scale,
      y: pad + (z - minZ) * scale,
    });

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0, 10, 20, 0.85)';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(0, 245, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((p, i) => {
      const s = toScreen(p.position.x, p.position.z);
      if (i === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    });
    ctx.closePath();
    ctx.stroke();

    for (const racer of racers) {
      const s = toScreen(racer.position.x, racer.position.z);
      ctx.beginPath();
      ctx.arc(s.x, s.y, racer.isPlayer ? 5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = racer.color;
      ctx.fill();
      if (racer.isPlayer) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }, [world, racers]);

  return <canvas ref={canvasRef} className="minimap" width={140} height={140} aria-label="Race minimap" />;
}
