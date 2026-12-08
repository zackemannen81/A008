interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface ProjectedPoint {
  x: number;
  y: number;
  perspective: number;
}

interface Star extends Point3D {
  size: number;
  hue: number;
  streak: number;
}

interface PlanetDot extends Point3D {
  size: number;
  phase: number;
}

interface RenderedPlanetDot {
  dot: PlanetDot;
  rotated: Point3D;
  projected: ProjectedPoint;
}

interface PointerState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  down: boolean;
}

export interface SpaceFxOptions {
  readonly reducedMotion?: boolean;
}

export function startSpaceFx(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  options: SpaceFxOptions = {},
): () => void {
  const context = canvas.getContext('2d');
  if (!context) {
    return () => {};
  }
  const ctx: CanvasRenderingContext2D = context;

  let stars: Star[] = [];
  let planetDots: PlanetDot[] = [];
  const pointer: PointerState = { x: 0, y: 0, targetX: 0, targetY: 0, down: false };
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let animationFrameId = 0;

  function randomStar(reset = false): Star {
    return {
      x: (Math.random() - 0.5) * 2700,
      y: (Math.random() - 0.5) * 1800,
      z: reset ? 2400 : Math.random() * 2400 + 40,
      size: Math.random() * 1.8 + 0.2,
      hue: 185 + Math.random() * 85,
      streak: Math.random() * 0.8 + 0.2,
    };
  }

  function makePlanet(): PlanetDot[] {
    const dots: PlanetDot[] = [];
    const count = 1500;
    const golden = Math.PI * (3 - Math.sqrt(5));

    for (let index = 0; index < count; index += 1) {
      const y = 1 - (index / (count - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const angle = golden * index;

      dots.push({
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        size: Math.random() * 1.45 + 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return dots;
  }

  function resize(): void {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = host.clientWidth || window.innerWidth;
    height = host.clientHeight || window.innerHeight;
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    pointer.x = pointer.targetX = width / 2;
    pointer.y = pointer.targetY = height / 2;
    stars = Array.from({ length: 1100 }, () => randomStar());
    planetDots = makePlanet();
  }

  function onPointerMove(event: PointerEvent): void {
    pointer.targetX = event.clientX;
    pointer.targetY = event.clientY;
  }

  function onPointerDown(event: PointerEvent): void {
    pointer.down = true;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerUp(): void {
    pointer.down = false;
  }

  window.addEventListener('resize', resize);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  function rotate(point: Point3D, yaw: number, pitch: number, roll = 0): Point3D {
    const x1 = point.x * Math.cos(yaw) - point.z * Math.sin(yaw);
    let z = point.x * Math.sin(yaw) + point.z * Math.cos(yaw);
    const y1 = point.y * Math.cos(pitch) - z * Math.sin(pitch);
    z = point.y * Math.sin(pitch) + z * Math.cos(pitch);

    return {
      x: x1 * Math.cos(roll) - y1 * Math.sin(roll),
      y: x1 * Math.sin(roll) + y1 * Math.cos(roll),
      z,
    };
  }

  function project(point: Point3D, scale: number, depth = 1100): ProjectedPoint {
    const perspective = depth / (depth + point.z);
    return {
      x: width / 2 + point.x * scale * perspective,
      y: height / 2 + point.y * scale * perspective,
      perspective,
    };
  }

  function renderFrame(time: number): void {
    const seconds = options.reducedMotion ? 0 : time * 0.001;
    const centerX = width / 2;
    const centerY = height / 2;

    ctx.fillStyle = 'rgba(2, 3, 10, .38)';
    ctx.fillRect(0, 0, width, height);

    pointer.x += (pointer.targetX - pointer.x) * 0.055;
    pointer.y += (pointer.targetY - pointer.y) * 0.055;

    const tiltX = (pointer.y / height - 0.5) * 0.42;
    const tiltY = (pointer.x / width - 0.5) * 0.42;
    const speed = options.reducedMotion ? 0 : pointer.down ? 24 : 5.5;

    for (const star of stars) {
      star.z -= speed;
      if (star.z < 24) {
        Object.assign(star, randomStar(true));
      }

      const current = project(
        {
          x: star.x + (pointer.x - centerX) * 0.16,
          y: star.y + (pointer.y - centerY) * 0.16,
          z: star.z - 1150,
        },
        1,
        1150,
      );

      if (
        current.x < -30 ||
        current.x > width + 30 ||
        current.y < -30 ||
        current.y > height + 30
      ) {
        continue;
      }

      const alpha = Math.min(0.95, current.perspective * 1.25);
      const radius = Math.max(0.35, star.size * current.perspective);

      ctx.strokeStyle = `hsla(${star.hue}, 92%, 84%, ${alpha})`;
      ctx.lineWidth = radius;
      ctx.beginPath();
      ctx.moveTo(current.x - 1, current.y - 1);
      ctx.lineTo(current.x, current.y);
      ctx.stroke();
    }

    const radius = Math.min(width, height) * 0.245;
    const atmosphere = ctx.createRadialGradient(
      centerX - radius * 0.36,
      centerY - radius * 0.42,
      radius * 0.08,
      centerX,
      centerY,
      radius * 1.65,
    );
    atmosphere.addColorStop(0, 'rgba(82, 195, 255, .22)');
    atmosphere.addColorStop(0.56, 'rgba(35, 85, 210, .1)');
    atmosphere.addColorStop(1, 'rgba(2, 3, 10, 0)');

    ctx.fillStyle = atmosphere;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 1.7, 0, Math.PI * 2);
    ctx.fill();

    const planet: RenderedPlanetDot[] = [];
    for (const dot of planetDots) {
      const rotated = rotate(
        dot,
        seconds * 0.3 + tiltY,
        tiltX,
        Math.sin(seconds * 0.2) * 0.08,
      );
      if (rotated.z < -0.18) continue;
      planet.push({ dot, rotated, projected: project(rotated, radius, 900) });
    }

    planet.sort((a, b) => a.rotated.z - b.rotated.z);

    for (const item of planet) {
      const { dot, rotated, projected } = item;
      const shimmer = 0.72 + Math.sin(seconds * 2.5 + dot.phase) * 0.22;
      const alpha = Math.max(0.13, (rotated.z + 1) * 0.48) * shimmer;

      ctx.fillStyle = `hsla(${190 + rotated.y * 42}, 92%, ${64 + rotated.y * 18}%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(
        projected.x,
        projected.y,
        dot.size * (1 + projected.perspective * 0.42),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    animationFrameId = requestAnimationFrame(renderFrame);
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  animationFrameId = requestAnimationFrame(renderFrame);

  return () => {
    cancelAnimationFrame(animationFrameId);
    observer.disconnect();
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
  };
}