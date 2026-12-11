// High-Accuracy Lightweight 3D Gesture Engine v3 (< 0.04ms/frame, 0 KB extra deps)
// 3D World Landmarks + Pinky-Calibrated Metacarpal Projection + Strict 3-Part OOD Validation
// + Left/Right Spatial-Temporal Hand Tracker + 1-Frame Static 👍/👎 Octave Control

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function toIsotropic3D(screenLandmarks, worldLandmarks = null, aspect = 1.3333) {
  if (worldLandmarks && worldLandmarks.length === 21) {
    return worldLandmarks;
  }
  const out = new Array(21);
  for (let i = 0; i < 21; i++) {
    const p = screenLandmarks[i];
    out[i] = { x: p.x * aspect, y: p.y, z: p.z || 0 };
  }
  return out;
}

function dist3(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z || 0) - (b.z || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function boneCos(a, b, c, d) {
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = (b.z || 0) - (a.z || 0);
  const vx = d.x - c.x;
  const vy = d.y - c.y;
  const vz = (d.z || 0) - (c.z || 0);
  const nu = Math.sqrt(ux * ux + uy * uy + uz * uz);
  const nv = Math.sqrt(vx * vx + vy * vy + vz * vz);
  if (nu < 1e-6 || nv < 1e-6) return 0;
  return (ux * vx + uy * vy + uz * vz) / (nu * nv);
}

function computeFingerActivation(wrist, mcp, pip, dip, tip, palmScale = 0.36) {
  const pmx = mcp.x - wrist.x;
  const pmy = mcp.y - wrist.y;
  const pmz = (mcp.z || 0) - (wrist.z || 0);
  const palmLen = Math.sqrt(pmx * pmx + pmy * pmy + pmz * pmz);
  if (palmLen < 1e-6) return 0;
  const ux = pmx / palmLen;
  const uy = pmy / palmLen;
  const uz = pmz / palmLen;

  const proxRef = Math.max(palmLen * palmScale, dist3(mcp, pip));
  const tipProj =
    ((tip.x - mcp.x) * ux + (tip.y - mcp.y) * uy + ((tip.z || 0) - (mcp.z || 0)) * uz) / proxRef;
  const dipProj =
    ((dip.x - mcp.x) * ux + (dip.y - mcp.y) * uy + ((dip.z || 0) - (mcp.z || 0)) * uz) / proxRef;

  const projAct = clamp01((0.65 * tipProj + 0.35 * dipProj - 0.32) / 1.28);
  const cosRay = boneCos(wrist, mcp, mcp, tip);
  const rayAct = clamp01((cosRay - 0.15) / 0.68);

  return 0.68 * projAct + 0.32 * rayAct;
}

function computeThumbActivation(pts) {
  const cmc = pts[1];
  const mcp = pts[2];
  const ip = pts[3];
  const tip = pts[4];
  const indexMcp = pts[5];
  const pinkyMcp = pts[17];

  const kx = indexMcp.x - pinkyMcp.x;
  const ky = indexMcp.y - pinkyMcp.y;
  const kz = (indexMcp.z || 0) - (pinkyMcp.z || 0);
  const palmWidth = Math.sqrt(kx * kx + ky * ky + kz * kz);
  if (palmWidth < 1e-6) return 0;
  const lx = kx / palmWidth;
  const ly = ky / palmWidth;
  const lz = kz / palmWidth;

  const lateralProj =
    ((tip.x - indexMcp.x) * lx +
      (tip.y - indexMcp.y) * ly +
      ((tip.z || 0) - (indexMcp.z || 0)) * lz) /
    palmWidth;
  const ipProj =
    ((ip.x - indexMcp.x) * lx +
      (ip.y - indexMcp.y) * ly +
      ((ip.z || 0) - (indexMcp.z || 0)) * lz) /
    palmWidth;

  const latAct = clamp01((0.7 * lateralProj + 0.3 * ipProj - 0.08) / 0.56);
  const cosThumb = boneCos(cmc, mcp, mcp, tip);
  const angleAct = clamp01((cosThumb - 0.48) / 0.40);

  return 0.72 * latAct + 0.28 * angleAct;
}

function applyHysteresis(act, prevBool) {
  if (prevBool === true) return act >= 0.42;
  if (prevBool === false) return act >= 0.58;
  return act >= 0.50;
}

export function getFingerStates(screenLandmarks, worldLandmarks = null, prevStates = null, aspect = 1.3333) {
  const pts = toIsotropic3D(screenLandmarks, worldLandmarks, aspect);
  const wrist = pts[0];

  const thumbAct = computeThumbActivation(pts);
  const indexAct = computeFingerActivation(wrist, pts[5], pts[6], pts[7], pts[8]);
  const middleAct = computeFingerActivation(wrist, pts[9], pts[10], pts[11], pts[12]);
  const ringAct = computeFingerActivation(wrist, pts[13], pts[14], pts[15], pts[16]);
  const pinkyAct = computeFingerActivation(wrist, pts[17], pts[18], pts[19], pts[20], 0.27);

  const thumb = applyHysteresis(thumbAct, prevStates?.thumb);
  const index = applyHysteresis(indexAct, prevStates?.index);
  const middle = applyHysteresis(middleAct, prevStates?.middle);
  const ring = applyHysteresis(ringAct, prevStates?.ring);
  const pinky = applyHysteresis(pinkyAct, prevStates?.pinky);

  // Screen-space vertical thumb direction: -1 = straight UP (👍), +1 = straight DOWN (👎)
  const tdx = (screenLandmarks[4].x - screenLandmarks[2].x) * aspect;
  const tdy = screenLandmarks[4].y - screenLandmarks[2].y;
  const tLen = Math.hypot(tdx, tdy);
  const thumbDirY = tLen > 1e-5 ? Number((tdy / tLen).toFixed(3)) : 0;

  const activations = [thumbAct, indexAct, middleAct, ringAct, pinkyAct];
  const claritySum = activations.reduce((s, a) => s + Math.min(1, Math.abs(a - 0.5) * 2.3), 0);
  const marginConfidence = 0.60 + (claritySum / 5) * 0.395;
  const toThresholdScale = (a) => Number((a * 1.6 + 0.2).toFixed(2));

  return {
    thumb,
    index,
    middle,
    ring,
    pinky,
    thumbDirY,
    count: [thumb, index, middle, ring, pinky].filter(Boolean).length,
    activations: {
      thumb: Number(thumbAct.toFixed(3)),
      index: Number(indexAct.toFixed(3)),
      middle: Number(middleAct.toFixed(3)),
      ring: Number(ringAct.toFixed(3)),
      pinky: Number(pinkyAct.toFixed(3)),
      vec: activations
    },
    marginConfidence,
    usedWorld3D: Boolean(worldLandmarks && worldLandmarks.length === 21),
    ratios: {
      thumb: toThresholdScale(thumbAct),
      index: toThresholdScale(indexAct),
      middle: toThresholdScale(middleAct),
      ring: toThresholdScale(ringAct),
      pinky: toThresholdScale(pinkyAct)
    }
  };
}

const LEFT_PROTOTYPES = [
  { id: 'C', proto: [0.04, 0.96, 0.06, 0.04, 0.04], weights: [1.2, 1.35, 1.2, 1.0, 1.0], gestureName: 'Telunjuk (1 Jari)', fingersDesc: '☝️ Telunjuk' },
  { id: 'D', proto: [0.05, 0.96, 0.95, 0.08, 0.05], weights: [1.2, 1.25, 1.25, 1.15, 1.0], gestureName: 'Telunjuk + Tengah (2 Jari)', fingersDesc: '✌️ Telunjuk + Tengah' },
  { id: 'E', proto: [0.06, 0.96, 0.96, 0.92, 0.16], weights: [1.15, 1.15, 1.15, 1.25, 1.2], gestureName: '3 Jari (E)', fingersDesc: '🤟 3 Jari' },
  { id: 'F', proto: [0.08, 0.96, 0.96, 0.94, 0.90], weights: [1.35, 1.1, 1.1, 1.1, 1.25], gestureName: '4 Jari (Tanpa Jempol)', fingersDesc: '🖖 4 Jari' },
  { id: 'G', proto: [0.94, 0.96, 0.96, 0.95, 0.93], weights: [1.35, 1.05, 1.05, 1.05, 1.1], gestureName: 'Seluruh Jari (5 Jari)', fingersDesc: '🖐️ 5 Jari Terbuka' },
  { id: 'A', proto: [0.95, 0.06, 0.05, 0.04, 0.04], weights: [1.4, 1.3, 1.1, 1.0, 1.0], gestureName: 'Ibu Jari Saja (1 Jari)', fingersDesc: '👍 Ibu Jari' },
  { id: 'B', proto: [0.94, 0.96, 0.07, 0.05, 0.04], weights: [1.35, 1.35, 1.2, 1.0, 1.0], gestureName: 'Ibu Jari + Telunjuk (2 Jari)', fingersDesc: '👆👍 Ibu Jari + Telunjuk' }
];

// Right Hand (Mirror Mode) — 11 static 1-frame classes:
//   1  ✊ Fist            [0,0,0,0,0] -> DIAM (mute)
//   2  ☝️ Index           [0,1,0,0,0] -> Major
//   3  ✌️ Index+Middle    [0,1,1,0,0] -> Minor
//   4  🤟 3 fingers       [0,1,1,1,0] -> Dominant 7
//   5  🖖 4 fingers       [0,1,1,1,1] -> Major 7
//   6  🖐️ Open 5          [1,1,1,1,1] -> Minor 7
//   7  👆👍 Thumb+Index    [1,1,0,0,0] -> # Major (root +1 semitone)
//   8  👍✌️ Thumb+Idx+Mid  [1,1,1,0,0] -> # Minor (root +1 semitone)
//   9  🤙 Shaka           [1,0,0,0,1] -> Sus4
//   10 👍 Thumbs Up       [1,0,0,0,0] + thumbDirY <= -0.42 -> Octave +1
//   11 👎 Thumbs Down     [1,0,0,0,0] + thumbDirY >= +0.42 -> Octave -1
const RIGHT_PROTOTYPES = [
  { id: 'REST', quality: 'REST', isRest: true, isSharp: false, octaveDelta: 0, proto: [0.05, 0.03, 0.03, 0.03, 0.03], weights: [1.25, 1.25, 1.25, 1.2, 1.15], gestureName: 'Diam (Kepalan Kanan)', fingersDesc: '✊ Kepalan (Mute)' },
  { id: 'Major', quality: 'Major', isRest: false, isSharp: false, octaveDelta: 0, proto: [0.05, 0.96, 0.06, 0.04, 0.04], weights: [1.4, 1.35, 1.2, 1.05, 1.0], gestureName: 'Major', fingersDesc: '☝️ Telunjuk' },
  { id: 'Minor', quality: 'Minor', isRest: false, isSharp: false, octaveDelta: 0, proto: [0.05, 0.96, 0.95, 0.08, 0.05], weights: [1.4, 1.25, 1.25, 1.15, 1.0], gestureName: 'Minor', fingersDesc: '✌️ Telunjuk + Tengah' },
  { id: 'Dom7', quality: 'Dom7', isRest: false, isSharp: false, octaveDelta: 0, proto: [0.06, 0.96, 0.96, 0.92, 0.16], weights: [1.3, 1.15, 1.15, 1.25, 1.2], gestureName: 'Dominant 7', fingersDesc: '🤟 3 Jari' },
  { id: 'Maj7', quality: 'Maj7', isRest: false, isSharp: false, octaveDelta: 0, proto: [0.08, 0.96, 0.96, 0.94, 0.90], weights: [1.4, 1.1, 1.1, 1.1, 1.25], gestureName: 'Major 7', fingersDesc: '🖖 4 Jari' },
  { id: 'Min7', quality: 'Min7', isRest: false, isSharp: false, octaveDelta: 0, proto: [0.94, 0.96, 0.96, 0.95, 0.93], weights: [1.4, 1.05, 1.05, 1.05, 1.1], gestureName: 'Minor 7', fingersDesc: '🖐️ 5 Jari Terbuka' },
  { id: 'SharpMaj', quality: 'Major', isRest: false, isSharp: true, octaveDelta: 0, proto: [0.94, 0.96, 0.07, 0.05, 0.04], weights: [1.4, 1.35, 1.2, 1.0, 1.0], gestureName: '# Major', fingersDesc: '👆👍 Jempol + Telunjuk' },
  { id: 'SharpMin', quality: 'Minor', isRest: false, isSharp: true, octaveDelta: 0, proto: [0.94, 0.96, 0.95, 0.10, 0.05], weights: [1.4, 1.25, 1.25, 1.15, 1.0], gestureName: '# Minor', fingersDesc: '👍✌️ Jempol + 2 Jari' },
  { id: 'Sus4', quality: 'Sus4', isRest: false, isSharp: false, octaveDelta: 0, proto: [0.94, 0.05, 0.05, 0.12, 0.94], weights: [1.35, 1.3, 1.2, 1.0, 1.35], gestureName: 'Sus4 (Shaka)', fingersDesc: '🤙 Shaka' },
  { id: 'ThumbCtrl', quality: 'OCTAVE', isRest: false, isSharp: false, octaveDelta: 0, proto: [0.95, 0.05, 0.05, 0.04, 0.04], weights: [1.45, 1.35, 1.15, 1.05, 1.15], gestureName: 'Thumb Octave', fingersDesc: '👍/👎 Jempol' }
];

// Lookup used by the app after the stabilizer confirms a right-hand class key.
export const RIGHT_CLASS_INFO = {
  ...Object.fromEntries(
    RIGHT_PROTOTYPES.filter((p) => p.id !== 'ThumbCtrl').map((p) => [
      p.id,
      { quality: p.quality, isRest: p.isRest, isSharp: p.isSharp, octaveDelta: 0, gestureName: p.gestureName }
    ])
  ),
  OctUp: { quality: 'OCT_UP', isRest: false, isSharp: false, octaveDelta: 1, gestureName: 'Octave Naik (+1)' },
  OctDown: { quality: 'OCT_DOWN', isRest: false, isSharp: false, octaveDelta: -1, gestureName: 'Octave Turun (-1)' }
};

// Strict 3-Part Out-Of-Distribution (OOD) Gate thresholds
const OOD_MAX_RMS_DIST = 0.385;
const OOD_MAX_FINGER_ERR = 0.66;
const OOD_MIN_POSTERIOR = 0.60;
const OOD_MIN_MARGIN = 0.18;
const THUMB_OCTAVE_DIR_Y = 0.42;

function matchPrototypes(actVec, prototypes, gamma = 18.0) {
  let maxLogit = -Infinity;
  const logits = new Array(prototypes.length);
  const rmsDists = new Array(prototypes.length);
  const maxErrs = new Array(prototypes.length);

  for (let k = 0; k < prototypes.length; k++) {
    const { proto, weights } = prototypes[k];
    let wSqSum = 0;
    let wTotal = 0;
    let maxErr = 0;
    for (let j = 0; j < 5; j++) {
      const diff = Math.abs(actVec[j] - proto[j]);
      if (diff > maxErr) maxErr = diff;
      wSqSum += weights[j] * diff * diff;
      wTotal += weights[j];
    }
    const meanSq = wSqSum / wTotal;
    rmsDists[k] = Math.sqrt(meanSq);
    maxErrs[k] = maxErr;
    const logit = -gamma * meanSq;
    logits[k] = logit;
    if (logit > maxLogit) maxLogit = logit;
  }

  let expSum = 0;
  const probs = new Array(prototypes.length);
  for (let k = 0; k < prototypes.length; k++) {
    const e = Math.exp(logits[k] - maxLogit);
    probs[k] = e;
    expSum += e;
  }

  let bestIdx = 0;
  let secondProb = 0;
  const classProbs = {};
  for (let k = 0; k < prototypes.length; k++) {
    probs[k] /= expSum;
    classProbs[prototypes[k].id] = Number(probs[k].toFixed(4));
    if (probs[k] > probs[bestIdx]) {
      bestIdx = k;
    }
  }
  for (let k = 0; k < prototypes.length; k++) {
    if (k !== bestIdx && probs[k] > secondProb) {
      secondProb = probs[k];
    }
  }

  const bestDist = rmsDists[bestIdx];
  const maxFingerErr = maxErrs[bestIdx];
  const fitQuality = Math.exp(-(bestDist * bestDist) / 0.16);
  const posterior = probs[bestIdx];
  const margin = posterior - secondProb;
  const calibratedConf = clamp01(0.65 * posterior + 0.35 * fitQuality);

  return {
    best: prototypes[bestIdx],
    bestDist,
    maxFingerErr,
    posterior,
    margin,
    calibratedConf,
    classProbs
  };
}

function isOutOfDistribution(match) {
  return (
    match.bestDist > OOD_MAX_RMS_DIST ||
    match.maxFingerErr > OOD_MAX_FINGER_ERR ||
    match.posterior < OOD_MIN_POSTERIOR ||
    match.margin < OOD_MIN_MARGIN
  );
}

export function classifyLeftHand(fingerStates) {
  const actVec = fingerStates.activations?.vec || [
    fingerStates.thumb ? 0.95 : 0.05,
    fingerStates.index ? 0.95 : 0.05,
    fingerStates.middle ? 0.95 : 0.05,
    fingerStates.ring ? 0.95 : 0.05,
    fingerStates.pinky ? 0.95 : 0.05
  ];

  const maxAct = Math.max(...actVec);
  const meanAct = (actVec[0] + actVec[1] + actVec[2] + actVec[3] + actVec[4]) / 5;
  if (fingerStates.count === 0 && maxAct < 0.48 && meanAct < 0.26) {
    return {
      root: null,
      unassigned: true,
      gestureName: 'Kepalan (Tidak Dihitung)',
      fingersDesc: '0 Jari (Netral)',
      isFallback: false,
      gestureConfidence: 0,
      posterior: 0,
      classProbs: { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 }
    };
  }

  const match = matchPrototypes(actVec, LEFT_PROTOTYPES, 18.0);
  if (isOutOfDistribution(match)) {
    return {
      root: null,
      unassigned: true,
      gestureName: 'Gestur Tidak Dikenal (Ditahan)',
      fingersDesc: `${fingerStates.count} Jari`,
      isFallback: true,
      gestureConfidence: match.calibratedConf * 0.4,
      posterior: match.posterior,
      classProbs: match.classProbs
    };
  }

  return {
    root: match.best.id,
    unassigned: false,
    gestureName: match.best.gestureName,
    fingersDesc: match.best.fingersDesc,
    isFallback: match.bestDist > 0.28,
    gestureConfidence: match.calibratedConf,
    posterior: match.posterior,
    classProbs: match.classProbs
  };
}

export function classifyRightHand(fingerStates) {
  const actVec = fingerStates.activations?.vec || [
    fingerStates.thumb ? 0.95 : 0.05,
    fingerStates.index ? 0.95 : 0.05,
    fingerStates.middle ? 0.95 : 0.05,
    fingerStates.ring ? 0.95 : 0.05,
    fingerStates.pinky ? 0.95 : 0.05
  ];

  const match = matchPrototypes(actVec, RIGHT_PROTOTYPES, 18.0);

  // Strict OOD rejection: random/invalid/ambiguous poses hold the previous chord instead of guessing
  if (isOutOfDistribution(match)) {
    return null;
  }

  if (match.best.id === 'ThumbCtrl') {
    const dirY = typeof fingerStates.thumbDirY === 'number' ? fingerStates.thumbDirY : 0;
    if (dirY <= -THUMB_OCTAVE_DIR_Y) {
      return {
        quality: 'OCT_UP',
        isRest: false,
        isSharp: false,
        octaveDelta: 1,
        key: 'OctUp',
        gestureName: 'Octave Naik (+1)',
        fingersDesc: '👍 Thumbs Up',
        isFallback: match.bestDist > 0.28,
        gestureConfidence: match.calibratedConf,
        posterior: match.posterior,
        classProbs: match.classProbs
      };
    }
    if (dirY >= THUMB_OCTAVE_DIR_Y) {
      return {
        quality: 'OCT_DOWN',
        isRest: false,
        isSharp: false,
        octaveDelta: -1,
        key: 'OctDown',
        gestureName: 'Octave Turun (-1)',
        fingersDesc: '👎 Thumbs Down',
        isFallback: match.bestDist > 0.28,
        gestureConfidence: match.calibratedConf,
        posterior: match.posterior,
        classProbs: match.classProbs
      };
    }
    // Sideways thumb (ambiguous between up and down) -> reject cleanly
    return null;
  }

  return {
    quality: match.best.quality,
    isRest: match.best.isRest,
    isSharp: match.best.isSharp,
    octaveDelta: 0,
    key: match.best.id,
    gestureName: match.best.gestureName,
    fingersDesc: match.best.fingersDesc,
    isFallback: match.bestDist > 0.28,
    gestureConfidence: match.calibratedConf,
    posterior: match.posterior,
    classProbs: match.classProbs
  };
}

export class GestureStabilizer {
  constructor(thresholdFrames = 4) {
    this.thresholdFrames = thresholdFrames;
    this.candidateGesture = null;
    this.candidateCount = 0;
    this.confirmedGesture = null;
  }

  update(rawGestureKey) {
    if (rawGestureKey === this.candidateGesture) {
      this.candidateCount++;
    } else {
      this.candidateGesture = rawGestureKey;
      this.candidateCount = 1;
    }
    if (this.candidateCount >= this.thresholdFrames) {
      this.confirmedGesture = this.candidateGesture;
    }
    return this.confirmedGesture;
  }

  reset() {
    this.candidateGesture = null;
    this.candidateCount = 0;
    this.confirmedGesture = null;
  }
}

// Spatial + Temporal Continuity + Handedness Fused Tracker (Mirror Mode: selfieMode = true)
// Prevents single-hand label flips (especially during upside-down 👎 Thumbs Down or steep tilt)
export class HandSideTracker {
  constructor({ memoryMs = 350, trackRadius = 0.22 } = {}) {
    this.memoryMs = memoryMs;
    this.trackRadius = trackRadius;
    this.lastLeft = null;
    this.lastRight = null;
  }

  assign(candidates, nowMs = performance.now()) {
    if (!candidates || candidates.length === 0) {
      if (this.lastLeft && nowMs - this.lastLeft.t > this.memoryMs) this.lastLeft = null;
      if (this.lastRight && nowMs - this.lastRight.t > this.memoryMs) this.lastRight = null;
      return { left: null, right: null };
    }

    if (candidates.length >= 2) {
      // Sort top-2 by confidence, then spatial X-lock (leftmost = Left, rightmost = Right)
      const top2 = [...candidates]
        .sort((a, b) => (b.score || 0) - (a.score || 0))
        .slice(0, 2)
        .sort((a, b) => a.centerX - b.centerX);
      const left = top2[0];
      const right = top2[1];
      this.lastLeft = { x: left.centerX, y: left.centerY ?? 0.5, t: nowMs };
      this.lastRight = { x: right.centerX, y: right.centerY ?? 0.5, t: nowMs };
      return { left, right };
    }

    const c = candidates[0];
    const cx = c.centerX;
    const cy = c.centerY ?? 0.5;
    let leftVote = 0;

    // 1. Spatial zone vote (mirror mode: Left hand in x < 0.44, Right hand in x > 0.56)
    if (cx < 0.44) {
      leftVote += 1.3;
    } else if (cx > 0.56) {
      leftVote -= 1.3;
    } else {
      leftVote += (0.5 - cx) * 6.5;
    }

    // 2. Temporal continuity vote (nearest recent hand within memoryMs)
    const recentL = this.lastLeft && nowMs - this.lastLeft.t <= this.memoryMs;
    const recentR = this.lastRight && nowMs - this.lastRight.t <= this.memoryMs;
    const dL = recentL ? Math.hypot(cx - this.lastLeft.x, cy - this.lastLeft.y) : Infinity;
    const dR = recentR ? Math.hypot(cx - this.lastRight.x, cy - this.lastRight.y) : Infinity;

    if (dL < this.trackRadius && dL + 0.04 < dR) {
      leftVote += 1.4;
    } else if (dR < this.trackRadius && dR + 0.04 < dL) {
      leftVote -= 1.4;
    }

    // 3. MediaPipe handedness label vote (capped so an upside-down label flip cannot override zone + track)
    const score = typeof c.score === 'number' ? c.score : 0.85;
    if (score >= 0.65) {
      leftVote += c.label === 'Left' ? score * 1.1 : -score * 1.1;
    }

    const isLeft = leftVote >= 0;
    if (isLeft) {
      this.lastLeft = { x: cx, y: cy, t: nowMs };
      if (!recentR) this.lastRight = null;
      return { left: c, right: null };
    }
    this.lastRight = { x: cx, y: cy, t: nowMs };
    if (!recentL) this.lastLeft = null;
    return { left: null, right: c };
  }

  reset() {
    this.lastLeft = null;
    this.lastRight = null;
  }
}
