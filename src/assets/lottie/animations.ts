import type { LottieAnimationKey } from '../../types/domain';

type Rgba = [number, number, number, number];

const SAGE: Rgba = [0.231, 0.431, 0.361, 1]; // #3B6E5C
const SAGE_MID: Rgba = [0.553, 0.706, 0.643, 1]; // #8DB4A4
const SAGE_LIGHT: Rgba = [0.788, 0.867, 0.831, 1]; // #C9DDD4
const SAGE_TINT: Rgba = [0.933, 0.957, 0.945, 1]; // #EEF4F1

function easeVec3(
  t: number,
  s: [number, number, number],
  isEnd = false,
): Record<string, unknown> {
  if (isEnd) {
    return { t, s };
  }
  return {
    i: { x: [0.58, 0.58, 0.58], y: [1, 1, 1] },
    o: { x: [0.42, 0.42, 0.42], y: [0, 0, 0] },
    t,
    s,
  };
}

function easeScalar(t: number, s: number, isEnd = false): Record<string, unknown> {
  if (isEnd) {
    return { t, s: [s] };
  }
  return {
    i: { x: [0.58], y: [1] },
    o: { x: [0.42], y: [0] },
    t,
    s: [s],
  };
}

function linearScalar(t: number, s: number, isEnd = false): Record<string, unknown> {
  if (isEnd) {
    return { t, s: [s] };
  }
  return {
    i: { x: [1], y: [1] },
    o: { x: [0], y: [0] },
    t,
    s: [s],
  };
}

const groupTransform = {
  ty: 'tr',
  p: { a: 0, k: [0, 0] },
  a: { a: 0, k: [0, 0] },
  s: { a: 0, k: [100, 100] },
  r: { a: 0, k: 0 },
  o: { a: 0, k: 100 },
  sk: { a: 0, k: 0 },
  sa: { a: 0, k: 0 },
  nm: 'Transform',
};

function makeCircleLayer(opts: {
  ind: number;
  name: string;
  op: number;
  size: number;
  pos?: [number, number];
  fill?: Rgba;
  stroke?: { color: Rgba; width: number };
  scale?: Record<string, unknown>;
  opacity?: Record<string, unknown>;
  position?: Record<string, unknown>;
  rotation?: Record<string, unknown>;
}): Record<string, unknown> {
  const items: Record<string, unknown>[] = [
    {
      d: 1,
      ty: 'el',
      s: { a: 0, k: [opts.size, opts.size] },
      p: { a: 0, k: [0, 0] },
      nm: 'Ellipse',
      hd: false,
    },
  ];

  if (opts.stroke) {
    items.push({
      ty: 'st',
      c: { a: 0, k: opts.stroke.color },
      o: { a: 0, k: 100 },
      w: { a: 0, k: opts.stroke.width },
      lc: 2,
      lj: 2,
      nm: 'Stroke',
      hd: false,
    });
  }

  if (opts.fill) {
    items.push({
      ty: 'fl',
      c: { a: 0, k: opts.fill },
      o: { a: 0, k: 100 },
      r: 1,
      nm: 'Fill',
      hd: false,
    });
  }

  items.push(groupTransform);

  const [px, py] = opts.pos ?? [60, 60];

  return {
    ddd: 0,
    ind: opts.ind,
    ty: 4,
    nm: opts.name,
    sr: 1,
    ks: {
      o: opts.opacity ?? { a: 0, k: 100 },
      r: opts.rotation ?? { a: 0, k: 0 },
      p: opts.position ?? { a: 0, k: [px, py, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: opts.scale ?? { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [
      {
        ty: 'gr',
        it: items,
        nm: `${opts.name}Group`,
        np: items.length,
        cix: 2,
        bm: 0,
        ix: 1,
        hd: false,
      },
    ],
    ip: 0,
    op: opts.op,
    st: 0,
    bm: 0,
  };
}

function makeRoundedRectLayer(opts: {
  ind: number;
  name: string;
  op: number;
  width: number;
  height: number;
  radius: number;
  pos?: [number, number];
  fill?: Rgba;
  stroke?: { color: Rgba; width: number };
  scale?: Record<string, unknown>;
  opacity?: Record<string, unknown>;
  rotation?: Record<string, unknown>;
}): Record<string, unknown> {
  const items: Record<string, unknown>[] = [
    {
      ty: 'rc',
      d: 1,
      s: { a: 0, k: [opts.width, opts.height] },
      p: { a: 0, k: [0, 0] },
      r: { a: 0, k: opts.radius },
      nm: 'Rect',
      hd: false,
    },
  ];

  if (opts.stroke) {
    items.push({
      ty: 'st',
      c: { a: 0, k: opts.stroke.color },
      o: { a: 0, k: 100 },
      w: { a: 0, k: opts.stroke.width },
      lc: 2,
      lj: 2,
      nm: 'Stroke',
      hd: false,
    });
  }

  if (opts.fill) {
    items.push({
      ty: 'fl',
      c: { a: 0, k: opts.fill },
      o: { a: 0, k: 100 },
      r: 1,
      nm: 'Fill',
      hd: false,
    });
  }

  items.push(groupTransform);
  const [px, py] = opts.pos ?? [60, 60];

  return {
    ddd: 0,
    ind: opts.ind,
    ty: 4,
    nm: opts.name,
    sr: 1,
    ks: {
      o: opts.opacity ?? { a: 0, k: 100 },
      r: opts.rotation ?? { a: 0, k: 0 },
      p: { a: 0, k: [px, py, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: opts.scale ?? { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [
      {
        ty: 'gr',
        it: items,
        nm: `${opts.name}Group`,
        np: items.length,
        cix: 2,
        bm: 0,
        ix: 1,
        hd: false,
      },
    ],
    ip: 0,
    op: opts.op,
    st: 0,
    bm: 0,
  };
}

/** 1. Calm breathing concentric circles (4s cycle) */
const breathAnimation: Record<string, unknown> = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 120,
  w: 120,
  h: 120,
  nm: 'CalmBreath',
  ddd: 0,
  assets: [],
  layers: [
    makeCircleLayer({
      ind: 1,
      name: 'Core',
      op: 120,
      size: 28,
      fill: SAGE,
      scale: {
        a: 1,
        k: [
          easeVec3(0, [85, 85, 100]),
          easeVec3(60, [118, 118, 100]),
          easeVec3(120, [85, 85, 100], true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 2,
      name: 'MidRing',
      op: 120,
      size: 58,
      fill: SAGE_LIGHT,
      scale: {
        a: 1,
        k: [
          easeVec3(0, [74, 74, 100]),
          easeVec3(60, [112, 112, 100]),
          easeVec3(120, [74, 74, 100], true),
        ],
      },
      opacity: {
        a: 1,
        k: [
          easeScalar(0, 75),
          easeScalar(60, 42),
          easeScalar(120, 75, true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 3,
      name: 'OuterHalo',
      op: 120,
      size: 86,
      fill: SAGE_TINT,
      stroke: { color: SAGE_MID, width: 2 },
      scale: {
        a: 1,
        k: [
          easeVec3(0, [68, 68, 100]),
          easeVec3(60, [104, 104, 100]),
          easeVec3(120, [68, 68, 100], true),
        ],
      },
    }),
  ],
};

/** 2. Minimalist rotating pause capsule (hourglass feel) */
const hourglassAnimation: Record<string, unknown> = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 120,
  w: 120,
  h: 120,
  nm: 'PauseHourglass',
  ddd: 0,
  assets: [],
  layers: [
    makeCircleLayer({
      ind: 1,
      name: 'CenterDot',
      op: 120,
      size: 14,
      fill: SAGE,
      scale: {
        a: 1,
        k: [
          easeVec3(0, [90, 90, 100]),
          easeVec3(60, [115, 115, 100]),
          easeVec3(120, [90, 90, 100], true),
        ],
      },
    }),
    makeRoundedRectLayer({
      ind: 2,
      name: 'InnerFrame',
      op: 120,
      width: 44,
      height: 44,
      radius: 14,
      stroke: { color: SAGE, width: 3 },
      rotation: {
        a: 1,
        k: [
          easeScalar(0, 0),
          easeScalar(55, 180),
          easeScalar(65, 180),
          easeScalar(120, 360, true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 3,
      name: 'SoftTrack',
      op: 120,
      size: 88,
      fill: SAGE_TINT,
      stroke: { color: SAGE_LIGHT, width: 2 },
    }),
  ],
};

/** 3. Serene three-dot wave rhythm (for walks / breaks) */
const waveAnimation: Record<string, unknown> = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 90,
  w: 120,
  h: 120,
  nm: 'CalmWave',
  ddd: 0,
  assets: [],
  layers: [
    makeCircleLayer({
      ind: 1,
      name: 'DotLeft',
      op: 90,
      size: 14,
      fill: SAGE,
      position: {
        a: 1,
        k: [
          easeVec3(0, [34, 64, 0]),
          easeVec3(30, [34, 52, 0]),
          easeVec3(60, [34, 64, 0]),
          easeVec3(90, [34, 64, 0], true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 2,
      name: 'DotCenter',
      op: 90,
      size: 14,
      fill: SAGE,
      position: {
        a: 1,
        k: [
          easeVec3(0, [60, 64, 0]),
          easeVec3(15, [60, 64, 0]),
          easeVec3(45, [60, 52, 0]),
          easeVec3(75, [60, 64, 0]),
          easeVec3(90, [60, 64, 0], true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 3,
      name: 'DotRight',
      op: 90,
      size: 14,
      fill: SAGE,
      position: {
        a: 1,
        k: [
          easeVec3(0, [86, 64, 0]),
          easeVec3(30, [86, 64, 0]),
          easeVec3(60, [86, 52, 0]),
          easeVec3(90, [86, 64, 0], true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 4,
      name: 'BackDisc',
      op: 90,
      size: 92,
      fill: SAGE_TINT,
      stroke: { color: SAGE_LIGHT, width: 2 },
    }),
  ],
};

/** 4. Gentle water ripple (for hydration) */
const dropAnimation: Record<string, unknown> = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 90,
  w: 120,
  h: 120,
  nm: 'WaterDrop',
  ddd: 0,
  assets: [],
  layers: [
    makeCircleLayer({
      ind: 1,
      name: 'DropletCore',
      op: 90,
      size: 24,
      fill: SAGE,
      scale: {
        a: 1,
        k: [
          easeVec3(0, [92, 92, 100]),
          easeVec3(45, [106, 106, 100]),
          easeVec3(90, [92, 92, 100], true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 2,
      name: 'Ripple',
      op: 90,
      size: 82,
      stroke: { color: SAGE_MID, width: 2.5 },
      scale: {
        a: 1,
        k: [
          easeVec3(0, [34, 34, 100]),
          easeVec3(85, [105, 105, 100]),
          easeVec3(90, [105, 105, 100], true),
        ],
      },
      opacity: {
        a: 1,
        k: [
          easeScalar(0, 85),
          easeScalar(75, 10),
          easeScalar(90, 0, true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 3,
      name: 'Base',
      op: 90,
      size: 92,
      fill: SAGE_TINT,
    }),
  ],
};

/** 5. Soft focus orbital pulse (for work timer / focus routines) */
const pulseAnimation: Record<string, unknown> = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 120,
  w: 120,
  h: 120,
  nm: 'SoftFocus',
  ddd: 0,
  assets: [],
  layers: [
    makeCircleLayer({
      ind: 1,
      name: 'Center',
      op: 120,
      size: 20,
      fill: SAGE,
    }),
    makeRoundedRectLayer({
      ind: 2,
      name: 'OrbitAccent',
      op: 120,
      width: 62,
      height: 62,
      radius: 31,
      stroke: { color: SAGE_MID, width: 2.5 },
      rotation: {
        a: 1,
        k: [linearScalar(0, 0), linearScalar(120, 360, true)],
      },
      scale: {
        a: 1,
        k: [
          easeVec3(0, [94, 94, 100]),
          easeVec3(60, [104, 104, 100]),
          easeVec3(120, [94, 94, 100], true),
        ],
      },
    }),
    makeCircleLayer({
      ind: 3,
      name: 'BackCircle',
      op: 120,
      size: 90,
      fill: SAGE_TINT,
      stroke: { color: SAGE_LIGHT, width: 2 },
    }),
  ],
};

export const LOTTIE_ANIMATIONS: Record<LottieAnimationKey, Record<string, unknown>> = {
  hourglass: hourglassAnimation,
  breath: breathAnimation,
  wave: waveAnimation,
  drop: dropAnimation,
  pulse: pulseAnimation,
};

export const LOTTIE_ANIMATION_KEYS: LottieAnimationKey[] = [
  'hourglass',
  'breath',
  'wave',
  'drop',
  'pulse',
];
