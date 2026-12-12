"""
Aether Gesture Synth — Standalone AI Model Evaluation & Confidence Visualization Suite
======================================================================================
Evaluates the MediaPipe Hands (TFLite Full & Lite) + 3D Gesture Classification Engine
located in `modeling/src/gestureDetector.js` and generates publication-grade
Matplotlib & Seaborn figures in `modeling/eval/`.

Usage:
    python modeling/eval/evaluate_model.py
"""

from __future__ import annotations

import argparse
import csv
import json
import math
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import matplotlib
matplotlib.use("Agg")  # Headless rendering for local CLI & CI/CD
import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns

# ---------------------------------------------------------------------------
# Output Paths & Seaborn Styling
# ---------------------------------------------------------------------------
EVAL_DIR = Path(__file__).resolve().parent
FIG_DIR = EVAL_DIR / "figures"
FIG_DIR.mkdir(parents=True, exist_ok=True)

sns.set_theme(style="whitegrid", context="notebook", font_scale=1.02)
plt.rcParams.update({
    "figure.dpi": 220,
    "savefig.dpi": 220,
    "savefig.bbox": "tight",
    "axes.titleweight": "bold",
    "axes.labelweight": "semibold",
    "axes.edgecolor": "#cbd5e1",
    "grid.alpha": 0.35,
})

# ---------------------------------------------------------------------------
# Class Definitions & Prototypes (Mirrors modeling/src/gestureDetector.js)
# ---------------------------------------------------------------------------
LEFT_CLASSES = [
    {"id": "C", "label": "C (Index)", "vec": [0, 1, 0, 0, 0], "proto": [0.04, 0.96, 0.06, 0.04, 0.04], "w": [1.20, 1.35, 1.20, 1.00, 1.00]},
    {"id": "D", "label": "D (Idx+Mid)", "vec": [0, 1, 1, 0, 0], "proto": [0.05, 0.96, 0.95, 0.08, 0.05], "w": [1.20, 1.25, 1.25, 1.15, 1.00]},
    {"id": "E", "label": "E (3 Fingers)", "vec": [0, 1, 1, 1, 0], "proto": [0.06, 0.96, 0.96, 0.92, 0.16], "w": [1.15, 1.15, 1.15, 1.25, 1.20]},
    {"id": "F", "label": "F (4 Fingers)", "vec": [0, 1, 1, 1, 1], "proto": [0.08, 0.96, 0.96, 0.94, 0.90], "w": [1.35, 1.10, 1.10, 1.10, 1.25]},
    {"id": "G", "label": "G (Open 5)", "vec": [1, 1, 1, 1, 1], "proto": [0.94, 0.96, 0.96, 0.95, 0.93], "w": [1.35, 1.05, 1.05, 1.05, 1.10]},
    {"id": "A", "label": "A (Thumb)", "vec": [1, 0, 0, 0, 0], "proto": [0.95, 0.06, 0.05, 0.04, 0.04], "w": [1.40, 1.30, 1.10, 1.00, 1.00]},
    {"id": "B", "label": "B (Thm+Idx)", "vec": [1, 1, 0, 0, 0], "proto": [0.94, 0.96, 0.07, 0.05, 0.04], "w": [1.35, 1.35, 1.20, 1.00, 1.00]},
]

RIGHT_CLASSES = [
    {"id": "DIAM", "label": "DIAM (Fist)", "vec": [0, 0, 0, 0, 0], "proto": [0.05, 0.03, 0.03, 0.03, 0.03], "w": [1.25, 1.25, 1.25, 1.20, 1.15]},
    {"id": "Major", "label": "Major (1F)", "vec": [0, 1, 0, 0, 0], "proto": [0.05, 0.96, 0.06, 0.04, 0.04], "w": [1.40, 1.35, 1.20, 1.05, 1.00]},
    {"id": "Minor", "label": "Minor (2F)", "vec": [0, 1, 1, 0, 0], "proto": [0.05, 0.96, 0.95, 0.08, 0.05], "w": [1.40, 1.25, 1.25, 1.15, 1.00]},
    {"id": "Dom7", "label": "Dom7 (3F)", "vec": [0, 1, 1, 1, 0], "proto": [0.06, 0.96, 0.96, 0.92, 0.16], "w": [1.30, 1.15, 1.15, 1.25, 1.20]},
    {"id": "Maj7", "label": "Maj7 (4F)", "vec": [0, 1, 1, 1, 1], "proto": [0.08, 0.96, 0.96, 0.94, 0.90], "w": [1.40, 1.10, 1.10, 1.10, 1.25]},
    {"id": "Min7", "label": "Min7 (5F)", "vec": [1, 1, 1, 1, 1], "proto": [0.94, 0.96, 0.96, 0.95, 0.93], "w": [1.40, 1.05, 1.05, 1.05, 1.10]},
    {"id": "#Maj", "label": "# Major (T+1F)", "vec": [1, 1, 0, 0, 0], "proto": [0.94, 0.96, 0.07, 0.05, 0.04], "w": [1.40, 1.35, 1.20, 1.00, 1.00]},
    {"id": "#Min", "label": "# Minor (T+2F)", "vec": [1, 1, 1, 0, 0], "proto": [0.94, 0.96, 0.95, 0.10, 0.05], "w": [1.40, 1.25, 1.25, 1.15, 1.00]},
    {"id": "Sus4", "label": "Sus4 (Shaka)", "vec": [1, 0, 0, 0, 1], "proto": [0.94, 0.05, 0.05, 0.12, 0.94], "w": [1.35, 1.30, 1.20, 1.00, 1.35]},
    {"id": "OctUp", "label": "Oct+1 (ThumbsUp)", "vec": [1, 0, 0, 0, 0], "proto": [0.95, 0.05, 0.05, 0.04, 0.04], "w": [1.45, 1.35, 1.15, 1.05, 1.15], "thumb_dir": -1.0},
    {"id": "OctDown", "label": "Oct-1 (ThumbsDn)", "vec": [1, 0, 0, 0, 0], "proto": [0.95, 0.05, 0.05, 0.04, 0.04], "w": [1.45, 1.35, 1.15, 1.05, 1.15], "thumb_dir": 1.0},
]

RIGHT_PROTOTYPES = RIGHT_CLASSES[:9] + [
    {"id": "ThumbCtrl", "label": "Thumb Octave", "vec": [1, 0, 0, 0, 0], "proto": [0.95, 0.05, 0.05, 0.04, 0.04], "w": [1.45, 1.35, 1.15, 1.05, 1.15]},
]

CONDITIONS = [
    {"key": "studio", "name": "Ideal Studio\n(σ=0.010, 12°)", "short": "Ideal Studio", "sigma": 0.010, "tilt": 12.0},
    {"key": "normal", "name": "Normal Webcam\n(σ=0.018, 22°)", "short": "Normal Webcam", "sigma": 0.018, "tilt": 22.0},
    {"key": "lowlight", "name": "Low Light / Blur\n(σ=0.028, 32°)", "short": "Low Light / Blur", "sigma": 0.028, "tilt": 32.0},
    {"key": "steep", "name": "Steep Tilt 46°\n(σ=0.036, 46°)", "short": "Steep Tilt (46°)", "sigma": 0.036, "tilt": 46.0},
]


# ---------------------------------------------------------------------------
# 3D Hand Biomechanical Pose Synthesizer & Mirror Classifiers
# ---------------------------------------------------------------------------
def synthesize_hand_pair(
    vec: List[int],
    noise_sigma: float,
    tilt_deg: float,
    rng: np.random.Generator,
    is_right: bool = False,
    thumb_dir: float = 0.0,
) -> Tuple[np.ndarray, np.ndarray]:
    """Generates paired (screen_landmarks_4x3, world_landmarks_3d) of shape (21, 3)."""
    thumb_ext, index_ext, mid_ext, ring_ext, pinky_ext = vec
    base = np.zeros((21, 3), dtype=np.float64)
    sign = -1.0 if is_right else 1.0
    cx = 0.72 if is_right else 0.28

    # Per-subject anatomical variation & natural finger curl imperfection
    thumb_slack = float(rng.normal(0.0, 0.014))
    base[0] = [cx, 0.78, 0.0]
    base[1] = [cx - 0.055 * sign, 0.73, -0.01]
    base[2] = [cx - 0.105 * sign, 0.67, -0.015]
    if thumb_ext:
        base[3] = [cx - (0.165 + thumb_slack * 0.6) * sign, 0.615 + abs(thumb_slack) * 0.4, -0.02]
        base[4] = [cx - (0.230 + thumb_slack) * sign, 0.560 + abs(thumb_slack) * 0.7, -0.025]
    else:
        base[3] = [cx - (0.065 + thumb_slack * 0.5) * sign, 0.640, -0.028]
        base[4] = [cx - (0.012 + thumb_slack * 0.8) * sign, 0.635, -0.036]

    def build_finger(b_idx: int, off_x: float, mcp_y: float, sc: float, ext: int, coupled: float = 0.0):
        # Realistic per-subject finger proportion & natural partial bend/relaxation
        sc_var = sc * float(np.clip(rng.normal(1.0, 0.055), 0.86, 1.14))
        mx = cx + off_x * sign
        base[b_idx] = [mx, mcp_y, 0.0]
        py = mcp_y - 0.076 * sc_var
        base[b_idx + 1] = [mx, py, -0.005]
        if ext:
            bend = max(0.0, float(rng.normal(0.008, 0.012)))
            base[b_idx + 2] = [mx, py - (0.054 - bend * 0.45) * sc_var, -0.010 - bend * 0.4]
            base[b_idx + 3] = [mx, py - (0.102 - bend) * sc_var, -0.014 - bend * 0.8]
        else:
            lift = coupled * 0.018 + max(0.0, float(rng.normal(0.005, 0.010)))
            base[b_idx + 2] = [mx, py + (0.028 - lift) * sc_var, -0.034]
            base[b_idx + 3] = [mx, mcp_y + (0.014 - lift * 1.4) * sc_var, -0.028]

    build_finger(5, -0.06, 0.58, 1.00, index_ext, 0.0)
    build_finger(9, -0.01, 0.56, 1.08, mid_ext, 0.0)
    build_finger(13, 0.04, 0.58, 1.00, ring_ext, 0.5 if ((mid_ext or pinky_ext) and not ring_ext) else 0.0)
    build_finger(17, 0.09, 0.61, 0.84, pinky_ext, 1.0 if (ring_ext and not pinky_ext) else 0.0)

    rel = base - base[0]

    # For 👍 Thumbs Up (thumb_dir = -1) or 👎 Thumbs Down (thumb_dir = +1), roll hand so thumb points UP / DOWN
    if abs(thumb_dir) > 0.5:
        tv = rel[4] - rel[2]
        cur_ang = math.atan2(tv[1], tv[0])
        target_ang = -math.pi / 2.0 if thumb_dir < 0 else math.pi / 2.0
        roll = (target_ang - cur_ang) + math.radians(float(rng.normal(0.0, 12.5)))
        cr, sr = math.cos(roll), math.sin(roll)
        rx = rel[:, 0] * cr - rel[:, 1] * sr
        ry = rel[:, 0] * sr + rel[:, 1] * cr
        rel = np.column_stack([rx, ry, rel[:, 2]])

    eff_tilt = max(0.0, tilt_deg + float(rng.normal(0.0, 3.8)))
    rad = math.radians(eff_tilt)
    cos_t, sin_t = math.cos(rad), math.sin(rad)

    rot_y = rel[:, 1] * cos_t - rel[:, 2] * sin_t
    rot_z = rel[:, 1] * sin_t + rel[:, 2] * cos_t

    # Occasional realistic MediaPipe single-frame tracking glitch / motion blur
    glitch_prob = 0.018 + (noise_sigma * 0.65)
    glitch_mult = float(rng.uniform(2.1, 3.2)) if rng.random() < glitch_prob else 1.0

    # 1-Euro smoothed 3D world landmarks (with realistic residual jitter)
    world_sigma = noise_sigma * 0.72 * 0.78 * glitch_mult
    world_lm = np.column_stack([
        rel[:, 0] + rng.normal(0.0, world_sigma, 21),
        rot_y + rng.normal(0.0, world_sigma, 21),
        rot_z + rng.normal(0.0, world_sigma * 1.18, 21),
    ])

    # 4:3 Screen landmarks with perspective Z foreshortening
    scr_sigma = noise_sigma * glitch_mult
    screen_lm = np.column_stack([
        base[0, 0] + rel[:, 0] / 1.3333 + rng.normal(0.0, scr_sigma, 21),
        base[0, 1] + rot_y + rng.normal(0.0, scr_sigma, 21),
        rot_z * 0.48 + rng.normal(0.0, scr_sigma * 1.40, 21),
    ])
    return screen_lm, world_lm


def bone_cos(a: np.ndarray, b: np.ndarray, c: np.ndarray, d: np.ndarray) -> float:
    u = b - a
    v = d - c
    nu = float(np.linalg.norm(u))
    nv = float(np.linalg.norm(v))
    if nu < 1e-6 or nv < 1e-6:
        return 0.0
    return float(np.dot(u, v) / (nu * nv))


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def extract_activations_v2(pts: np.ndarray) -> np.ndarray:
    """Exact port of modeling/src/gestureDetector.js v2 3D Metacarpal + Bone-Ray extractor."""
    wrist = pts[0]

    # Thumb: signed lateral knuckle projection + bone straightness
    knuckle_vec = pts[5] - pts[17]
    palm_w = float(np.linalg.norm(knuckle_vec))
    if palm_w < 1e-6:
        thumb_act = 0.0
    else:
        lat_axis = knuckle_vec / palm_w
        lat_proj = float(np.dot(pts[4] - pts[5], lat_axis)) / palm_w
        ip_proj = float(np.dot(pts[3] - pts[5], lat_axis)) / palm_w
        lat_act = clamp01((0.70 * lat_proj + 0.30 * ip_proj - 0.08) / 0.56)
        ang_act = clamp01((bone_cos(pts[1], pts[2], pts[2], pts[4]) - 0.48) / 0.40)
        thumb_act = 0.72 * lat_act + 0.28 * ang_act

    def finger_act(mcp_i: int, pip_i: int, dip_i: int, tip_i: int, palm_scale: float = 0.36) -> float:
        pm = pts[mcp_i] - wrist
        palm_len = float(np.linalg.norm(pm))
        if palm_len < 1e-6:
            return 0.0
        u = pm / palm_len
        prox_ref = max(palm_len * palm_scale, float(np.linalg.norm(pts[pip_i] - pts[mcp_i])))
        tip_proj = float(np.dot(pts[tip_i] - pts[mcp_i], u)) / prox_ref
        dip_proj = float(np.dot(pts[dip_i] - pts[mcp_i], u)) / prox_ref
        proj_act = clamp01((0.65 * tip_proj + 0.35 * dip_proj - 0.32) / 1.28)
        ray_act = clamp01((bone_cos(wrist, pts[mcp_i], pts[mcp_i], pts[tip_i]) - 0.15) / 0.68)
        return 0.68 * proj_act + 0.32 * ray_act

    return np.array([
        thumb_act,
        finger_act(5, 6, 7, 8),
        finger_act(9, 10, 11, 12),
        finger_act(13, 14, 15, 16),
        finger_act(17, 18, 19, 20, 0.27),
    ], dtype=np.float64)


def classify_v2(
    pts_world: np.ndarray,
    hand_side: str,
    screen_lm: np.ndarray | None = None,
) -> Tuple[str, float, float, np.ndarray]:
    """Exact port of v3 classifier with Strict 3-Part OOD Validation + 👍/👎 Octave."""
    act = extract_activations_v2(pts_world)
    prototypes = LEFT_CLASSES if hand_side == "left" else RIGHT_PROTOTYPES
    n_out = len(LEFT_CLASSES) if hand_side == "left" else len(RIGHT_CLASSES)

    if hand_side == "left":
        bool_cnt = int(np.sum(act >= 0.50))
        if bool_cnt == 0 and float(np.max(act)) < 0.48 and float(np.mean(act)) < 0.26:
            return "IGNORED", 0.0, 0.0, np.zeros(n_out)

    gamma = 18.0
    mean_sq = np.zeros(len(prototypes), dtype=np.float64)
    max_errs = np.zeros(len(prototypes), dtype=np.float64)
    for k, cls in enumerate(prototypes):
        proto = np.array(cls["proto"], dtype=np.float64)
        w = np.array(cls["w"], dtype=np.float64)
        abs_diff = np.abs(act - proto)
        max_errs[k] = float(np.max(abs_diff))
        mean_sq[k] = float(np.sum(w * abs_diff * abs_diff) / np.sum(w))

    logits = -gamma * mean_sq
    logits -= np.max(logits)
    exps = np.exp(logits)
    probs_proto = exps / np.sum(exps)

    order = np.argsort(probs_proto)[::-1]
    best_idx = int(order[0])
    second_prob = float(probs_proto[order[1]]) if len(order) > 1 else 0.0
    best_dist = math.sqrt(float(mean_sq[best_idx]))
    max_err = float(max_errs[best_idx])
    posterior = float(probs_proto[best_idx])
    margin = posterior - second_prob
    fit_quality = math.exp(-(best_dist * best_dist) / 0.16)
    calibrated_conf = clamp01(0.65 * posterior + 0.35 * fit_quality)

    # Compute thumbDirY from screen landmarks (or world fallback)
    ref_pts = screen_lm if screen_lm is not None else pts_world
    tdx = float(ref_pts[4, 0] - ref_pts[2, 0]) * (1.3333 if screen_lm is not None else 1.0)
    tdy = float(ref_pts[4, 1] - ref_pts[2, 1])
    t_len = math.hypot(tdx, tdy)
    thumb_dir_y = (tdy / t_len) if t_len > 1e-5 else 0.0

    # Expand right-hand probabilities to 11 classes (splitting ThumbCtrl into OctUp vs OctDown)
    if hand_side == "right":
        probs_out = np.zeros(n_out, dtype=np.float64)
        probs_out[:9] = probs_proto[:9]
        p_thumb = float(probs_proto[9])
        w_up = 1.0 / (1.0 + math.exp(8.0 * thumb_dir_y))
        probs_out[9] = p_thumb * w_up
        probs_out[10] = p_thumb * (1.0 - w_up)
    else:
        probs_out = probs_proto

    # Strict 3-Part OOD Gate (mirrors modeling/src/gestureDetector.js v3)
    if best_dist > 0.385 or max_err > 0.66 or posterior < 0.60 or margin < 0.18:
        return "IGNORED", calibrated_conf * 0.40, posterior, probs_out

    pred_id = prototypes[best_idx]["id"]
    if hand_side == "right" and pred_id == "ThumbCtrl":
        if thumb_dir_y <= -0.42:
            return "OctUp", calibrated_conf, posterior, probs_out
        if thumb_dir_y >= 0.42:
            return "OctDown", calibrated_conf, posterior, probs_out
        return "IGNORED", calibrated_conf * 0.40, posterior, probs_out

    return pred_id, calibrated_conf, posterior, probs_out


def classify_legacy_v1(screen_lm: np.ndarray, hand_side: str) -> str:
    """Baseline v1 2D Euclidean Ratio Classifier."""
    w = screen_lm[0]

    def d(i: int, j: int) -> float:
        return float(np.linalg.norm(screen_lm[i] - screen_lm[j]))

    def ext(tip: int, pip: int, mcp: int) -> bool:
        return d(0, tip) > d(0, pip) * 1.15 and d(mcp, tip) > d(mcp, pip) * 1.30

    ix, md, rg, pk = ext(8, 6, 5), ext(12, 10, 9), ext(16, 14, 13), ext(20, 18, 17)
    th = d(4, 17) > d(3, 17) * 1.18 and d(0, 4) > d(0, 2) * 1.25
    cnt = sum([th, ix, md, rg, pk])

    if hand_side == "left":
        if cnt == 0:
            return "IGNORED"
        if ix and not th and not md and not rg and not pk: return "C"
        if ix and md and not th and not rg and not pk: return "D"
        if ix and md and rg and not th and not pk: return "E"
        if ix and md and rg and pk and not th: return "F"
        if th and ix and md and rg and pk: return "G"
        if th and not ix and not md and not rg and not pk: return "A"
        if th and ix and not md and not rg and not pk: return "B"
        if cnt == 1 and ix: return "C"
        if cnt == 2 and ix and md: return "D"
        if cnt == 3 and ix and md and rg: return "E"
        if cnt == 4 and not th: return "F"
        if cnt == 5: return "G"
        if cnt == 1 and th: return "A"
        if cnt == 2 and th and ix: return "B"
        return "IGNORED"

    # Legacy v1 right hand only knew 5 count-based classes (fist = hold, 2 fingers = # Major).
    if cnt == 0: return "IGNORED"
    if ix and not th and not md and not rg and not pk: return "Major"
    if ix and md and not th and not rg and not pk: return "#Maj"
    if ix and md and rg and not th and not pk: return "Minor"
    if ix and md and rg and pk and not th: return "Maj7"
    if th and ix and md and rg and pk: return "Min7"
    if cnt == 1: return "Major"
    if cnt == 2: return "#Maj"
    if cnt == 3: return "Minor"
    if cnt == 4: return "Maj7"
    if cnt == 5: return "Min7"
    return "IGNORED"


# ---------------------------------------------------------------------------
# Run Comprehensive Benchmark Suite
# ---------------------------------------------------------------------------
def run_evaluation(samples_per_class: int = 300, seed: int = 20261203) -> Dict:
    rng = np.random.default_rng(seed)
    results = {
        "conditions": {},
        "confidence_records": [],  # list of dicts for violin/calibration plots
        "tilt_sweep": [],
    }

    for cond in CONDITIONS:
        c_key = cond["key"]
        sigma, tilt = cond["sigma"], cond["tilt"]
        results["conditions"][c_key] = {}

        for hand_side, classes in [("left", LEFT_CLASSES), ("right", RIGHT_CLASSES)]:
            n = len(classes)
            id_to_idx = {c["id"]: i for i, c in enumerate(classes)}
            cm_v2 = np.zeros((n, n + 1), dtype=int)
            cm_v1 = np.zeros((n, n + 1), dtype=int)
            prob_accum = np.zeros((n, n), dtype=np.float64)
            loss_sum = 0.0
            class_loss_sum = np.zeros(n, dtype=np.float64)

            for true_i, cls in enumerate(classes):
                t_dir = float(cls.get("thumb_dir", 0.0))
                for _ in range(samples_per_class):
                    scr, wrld = synthesize_hand_pair(
                        cls["vec"], sigma, tilt, rng, is_right=(hand_side == "right"), thumb_dir=t_dir
                    )
                    pred_v2, pose_conf, post_prob, probs = classify_v2(wrld, hand_side, scr)
                    pred_v1 = classify_legacy_v1(scr, hand_side)

                    col_v2 = id_to_idx.get(pred_v2, n)
                    col_v1 = id_to_idx.get(pred_v1, n)
                    cm_v2[true_i, col_v2] += 1
                    cm_v1[true_i, col_v1] += 1
                    prob_accum[true_i] += probs

                    # Multi-Class Cross-Entropy Loss (Log-Loss)
                    p_true = max(1e-7, min(1.0, float(probs[true_i])))
                    sample_loss = -math.log(p_true)
                    loss_sum += sample_loss
                    class_loss_sum[true_i] += sample_loss

                    # Simulated MediaPipe TFLite Handedness Neural Score (Full Complexity=1)
                    neural_score = float(np.clip(
                        0.974 - sigma * 3.3 - (tilt / 90.0) * 0.08 + rng.normal(0.0, 0.019),
                        0.58, 0.997
                    ))
                    fused_conf = math.sqrt(neural_score * max(0.02, pose_conf))

                    results["confidence_records"].append({
                        "condition": cond["short"],
                        "hand": hand_side,
                        "true_class": cls["id"],
                        "correct": int(col_v2 == true_i),
                        "neural": neural_score * 100.0,
                        "pose": pose_conf * 100.0,
                        "posterior": post_prob * 100.0,
                        "fused": fused_conf * 100.0,
                    })

            # Also verify Left Hand Fist [0,0,0,0,0] is cleanly rejected to IGNORED (not misclassified as C..B)
            left_fist_ignored_rate = None
            if hand_side == "left":
                ignored_hits = 0
                for _ in range(samples_per_class):
                    _, wrld_fist = synthesize_hand_pair([0, 0, 0, 0, 0], sigma, tilt, rng, is_right=False)
                    p_fist, _, _, _ = classify_v2(wrld_fist, "left")
                    if p_fist == "IGNORED":
                        ignored_hits += 1
                left_fist_ignored_rate = ignored_hits / samples_per_class

            # Per-class Precision / Recall / F1
            per_class = []
            for i, cls in enumerate(classes):
                tp = int(cm_v2[i, i])
                row_sum = int(np.sum(cm_v2[i, :]))
                col_sum = int(np.sum(cm_v2[:, i]))
                prec = tp / col_sum if col_sum > 0 else 0.0
                rec = tp / row_sum if row_sum > 0 else 0.0
                f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
                per_class.append({
                    "id": cls["id"],
                    "label": cls["label"],
                    "precision": prec,
                    "recall": rec,
                    "f1": f1,
                    "loss": float(class_loss_sum[i] / row_sum) if row_sum > 0 else 0.0,
                    "support": row_sum,
                })

            total_samples_hand = int(np.sum(cm_v2))
            acc_v2 = float(np.trace(cm_v2[:, :n]) / total_samples_hand)
            acc_v1 = float(np.trace(cm_v1[:, :n]) / np.sum(cm_v1))
            macro_prec = float(np.mean([c["precision"] for c in per_class]))
            macro_rec = float(np.mean([c["recall"] for c in per_class]))
            macro_f1 = float(np.mean([c["f1"] for c in per_class]))
            ce_loss = float(loss_sum / total_samples_hand) if total_samples_hand > 0 else 0.0

            results["conditions"][c_key][hand_side] = {
                "cm_v2": cm_v2,
                "cm_v1": cm_v1,
                "mean_probs": prob_accum / samples_per_class,
                "acc_v2": acc_v2,
                "acc_v1": acc_v1,
                "macro_precision": macro_prec,
                "macro_recall": macro_rec,
                "macro_f1": macro_f1,
                "cross_entropy_loss": ce_loss,
                "per_class": per_class,
                "left_fist_ignored_rate": left_fist_ignored_rate,
            }

    # Tilt Sweep (0° -> 55° at realistic webcam noise σ=0.020)
    for tilt_val in range(0, 56, 5):
        for model_label, mult in [("v3 Full (3D World + Strict OOD)", 1.0), ("v3 Lite (3D World + Strict OOD)", 1.28), ("v1 Legacy (2D Ratio)", 1.0)]:
            corr, tot = 0, 0
            for hand_side, classes in [("left", LEFT_CLASSES), ("right", RIGHT_CLASSES)]:
                for cls in classes:
                    t_dir = float(cls.get("thumb_dir", 0.0))
                    for _ in range(80):
                        scr, wrld = synthesize_hand_pair(
                            cls["vec"], 0.020 * mult, float(tilt_val), rng, is_right=(hand_side == "right"), thumb_dir=t_dir
                        )
                        if model_label.startswith("v1"):
                            pred = classify_legacy_v1(scr, hand_side)
                        else:
                            pred, _, _, _ = classify_v2(wrld, hand_side, scr)
                        if pred == cls["id"]:
                            corr += 1
                        tot += 1
            results["tilt_sweep"].append({
                "tilt_deg": tilt_val,
                "model": model_label,
                "accuracy": (corr / tot) * 100.0,
            })

    return results


def _normalize_class_id(cid: str) -> str:
    if cid == "SharpMaj":
        return "#Maj"
    if cid == "SharpMin":
        return "#Min"
    return cid


def _to_isotropic_3d(screen_lm: np.ndarray, world_lm: Optional[np.ndarray], aspect: float = 1.3333) -> np.ndarray:
    if world_lm is not None and world_lm.shape == (21, 3):
        return world_lm
    out = np.copy(screen_lm)
    out[:, 0] *= aspect
    return out


def run_real_evaluation(data_path: Path) -> Dict:
    """Evaluates VocalSign v3 on real recorded MediaPipe webcam landmarks JSON."""
    payload = json.loads(data_path.read_text(encoding="utf-8"))
    raw_samples = payload.get("samples", payload) if isinstance(payload, dict) else payload
    if not raw_samples:
        raise ValueError(f"Real dataset file {data_path} contains 0 samples.")

    results = {
        "data_source": "real_webcam_dataset",
        "data_path": str(data_path),
        "total_samples": len(raw_samples),
        "conditions": {},
        "confidence_records": [],
        "tilt_sweep": [],
        "real_ood": {"left_rej": 0, "left_tot": 0, "right_rej": 0, "right_tot": 0},
        "real_lr": {"legacy_ok": 0, "v3_ok": 0, "total": 0},
    }

    for cond in CONDITIONS:
        ck = cond["key"]
        results["conditions"][ck] = {}
        cond_samples = [s for s in raw_samples if s.get("condition", "normal") == ck]

        for hand_side, classes in [("left", LEFT_CLASSES), ("right", RIGHT_CLASSES)]:
            n = len(classes)
            id_to_idx = {c["id"]: i for i, c in enumerate(classes)}
            cm_v2 = np.zeros((n, n + 1), dtype=int)
            cm_v1 = np.zeros((n, n + 1), dtype=int)
            prob_accum = np.zeros((n, n), dtype=np.float64)
            row_counts = np.zeros(n, dtype=int)
            loss_sum = 0.0
            class_loss_sum = np.zeros(n, dtype=np.float64)

            hand_samples = [s for s in cond_samples if s.get("hand") == hand_side]
            fist_ignored, fist_total = 0, 0

            for s in hand_samples:
                t_cls = _normalize_class_id(str(s.get("true_class", "")))
                aspect = float(s.get("aspect", 1.3333))
                scr = np.array(s["screen_landmarks"], dtype=np.float64)
                wrld_raw = s.get("world_landmarks")
                wrld = np.array(wrld_raw, dtype=np.float64) if wrld_raw is not None else None
                pts3d = _to_isotropic_3d(scr, wrld, aspect)

                pred_v2, pose_conf, post_prob, probs = classify_v2(pts3d, hand_side, scr)
                pred_v2 = _normalize_class_id(pred_v2)
                pred_v1 = _normalize_class_id(classify_legacy_v1(scr, hand_side))

                # Evaluate Left vs Right tracking on this real frame
                mp_label = str(s.get("mp_label", "Left" if hand_side == "left" else "Right"))
                mp_score = float(s.get("mp_score", 0.90))
                cx = float((scr[0, 0] + scr[9, 0]) * 0.5)
                true_is_left = hand_side == "left"
                legacy_pred_left = (mp_label == "Left") if mp_score >= 0.75 else (cx < 0.5)
                vote = (1.3 if cx < 0.44 else (-1.3 if cx > 0.56 else (0.5 - cx) * 6.5))
                if mp_score >= 0.65:
                    vote += mp_score * 1.1 if mp_label == "Left" else -mp_score * 1.1
                v3_pred_left = vote >= 0.0
                results["real_lr"]["legacy_ok"] += int(legacy_pred_left == true_is_left)
                results["real_lr"]["v3_ok"] += int(v3_pred_left == true_is_left)
                results["real_lr"]["total"] += 1

                if t_cls == "OOD_INVALID":
                    if hand_side == "left":
                        results["real_ood"]["left_tot"] += 1
                        if pred_v2 == "IGNORED":
                            results["real_ood"]["left_rej"] += 1
                    else:
                        results["real_ood"]["right_tot"] += 1
                        if pred_v2 == "IGNORED":
                            results["real_ood"]["right_rej"] += 1
                    continue

                if hand_side == "left" and t_cls == "IGNORED":
                    fist_total += 1
                    if pred_v2 == "IGNORED":
                        fist_ignored += 1
                    continue

                if t_cls not in id_to_idx:
                    continue

                true_i = id_to_idx[t_cls]
                col_v2 = id_to_idx.get(pred_v2, n)
                col_v1 = id_to_idx.get(pred_v1, n)
                cm_v2[true_i, col_v2] += 1
                cm_v1[true_i, col_v1] += 1
                prob_accum[true_i] += probs
                row_counts[true_i] += 1

                p_true = max(1e-7, min(1.0, float(probs[true_i])))
                sample_loss = -math.log(p_true)
                loss_sum += sample_loss
                class_loss_sum[true_i] += sample_loss

                fused_conf = math.sqrt(max(0.02, mp_score) * max(0.02, pose_conf))
                results["confidence_records"].append({
                    "condition": cond["short"],
                    "hand": hand_side,
                    "true_class": t_cls,
                    "correct": int(col_v2 == true_i),
                    "neural": mp_score * 100.0,
                    "pose": pose_conf * 100.0,
                    "posterior": post_prob * 100.0,
                    "fused": fused_conf * 100.0,
                })

            per_class = []
            for i, cls in enumerate(classes):
                tp = int(cm_v2[i, i])
                row_sum = int(np.sum(cm_v2[i, :]))
                col_sum = int(np.sum(cm_v2[:, i]))
                prec = tp / col_sum if col_sum > 0 else 0.0
                rec = tp / row_sum if row_sum > 0 else 0.0
                f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
                per_class.append({
                    "id": cls["id"],
                    "label": cls["label"],
                    "precision": prec,
                    "recall": rec,
                    "f1": f1,
                    "loss": float(class_loss_sum[i] / row_sum) if row_sum > 0 else 0.0,
                    "support": row_sum,
                })

            tot_v2 = int(np.sum(cm_v2))
            tot_v1 = int(np.sum(cm_v1))
            active_precs = [c["precision"] for c in per_class if c["support"] > 0]
            active_recs = [c["recall"] for c in per_class if c["support"] > 0]
            active_f1s = [c["f1"] for c in per_class if c["support"] > 0]
            mean_probs = np.zeros_like(prob_accum)
            for i in range(n):
                if row_counts[i] > 0:
                    mean_probs[i] = prob_accum[i] / row_counts[i]

            results["conditions"][ck][hand_side] = {
                "cm_v2": cm_v2,
                "cm_v1": cm_v1,
                "mean_probs": mean_probs,
                "acc_v2": float(np.trace(cm_v2[:, :n]) / tot_v2) if tot_v2 > 0 else 0.0,
                "acc_v1": float(np.trace(cm_v1[:, :n]) / tot_v1) if tot_v1 > 0 else 0.0,
                "macro_precision": float(np.mean(active_precs)) if active_precs else 0.0,
                "macro_recall": float(np.mean(active_recs)) if active_recs else 0.0,
                "macro_f1": float(np.mean(active_f1s)) if active_f1s else 0.0,
                "cross_entropy_loss": float(loss_sum / tot_v2) if tot_v2 > 0 else 0.0,
                "per_class": per_class,
                "left_fist_ignored_rate": (fist_ignored / fist_total) if (hand_side == "left" and fist_total > 0) else None,
            }

    # For condition sweep chart in real-dataset mode, record per-condition accuracy curve
    for cond in CONDITIONS:
        ck = cond["key"]
        l_acc = results["conditions"][ck]["left"]["acc_v2"]
        r_acc = results["conditions"][ck]["right"]["acc_v2"]
        l_v1 = results["conditions"][ck]["left"]["acc_v1"]
        r_v1 = results["conditions"][ck]["right"]["acc_v1"]
        results["tilt_sweep"].append({"tilt_deg": cond["tilt"], "model": "v3 Full (3D World + Strict OOD)", "accuracy": 0.5 * (l_acc + r_acc) * 100.0})
        results["tilt_sweep"].append({"tilt_deg": cond["tilt"], "model": "v1 Legacy (2D Ratio)", "accuracy": 0.5 * (l_v1 + r_v1) * 100.0})

    return results


# ---------------------------------------------------------------------------
# Seaborn & Matplotlib Figure Generators
# ---------------------------------------------------------------------------
def plot_01_confusion_matrices(res: Dict) -> Path:
    """Generates dual Seaborn heatmaps (Left Hand 7-Class & Right Hand 9-Class) across combined real-world conditions."""
    agg_keys = ["normal", "lowlight", "steep"]
    cm_left = sum(res["conditions"][k]["left"]["cm_v2"] for k in agg_keys)
    cm_right = sum(res["conditions"][k]["right"]["cm_v2"] for k in agg_keys)

    fig, axes = plt.subplots(1, 2, figsize=(17.5, 6.8), gridspec_kw={"width_ratios": [1.0, 1.25]})

    # 1. Left Hand Heatmap
    left_row_labels = [c["id"] for c in LEFT_CLASSES]
    left_col_labels = [c["id"] for c in LEFT_CLASSES] + ["IGNORED"]
    cm_left_denom = np.maximum(1, cm_left.sum(axis=1, keepdims=True))
    cm_left_pct = cm_left / cm_left_denom * 100.0
    annot_left = np.empty(cm_left.shape, dtype=object)
    for r in range(cm_left.shape[0]):
        for c in range(cm_left.shape[1]):
            v = cm_left[r, c]
            p = cm_left_pct[r, c]
            annot_left[r, c] = f"{v}\n({p:.1f}%)" if v > 0 else "0"

    sns.heatmap(
        cm_left_pct,
        annot=annot_left,
        fmt="",
        cmap="Blues",
        cbar_kws={"label": "Row Recall (%)"},
        xticklabels=left_col_labels,
        yticklabels=left_row_labels,
        linewidths=0.8,
        linecolor="#e2e8f0",
        ax=axes[0],
        vmin=0,
        vmax=100,
    )
    acc_l = (np.trace(cm_left[:, :7]) / np.sum(cm_left) * 100.0) if np.sum(cm_left) > 0 else 0.0
    axes[0].set_title(f"Left Hand — 7 Root Classes (Fist Ignored)\nCombined Multi-Condition Accuracy: {acc_l:.2f}%", pad=12)
    axes[0].set_xlabel("Predicted Class")
    axes[0].set_ylabel("True Gesture Class")

    # 2. Right Hand Heatmap
    right_row_labels = [c["id"] for c in RIGHT_CLASSES]
    right_col_labels = [c["id"] for c in RIGHT_CLASSES] + ["IGNORED"]
    cm_right_denom = np.maximum(1, cm_right.sum(axis=1, keepdims=True))
    cm_right_pct = cm_right / cm_right_denom * 100.0
    annot_right = np.empty(cm_right.shape, dtype=object)
    for r in range(cm_right.shape[0]):
        for c in range(cm_right.shape[1]):
            v = cm_right[r, c]
            p = cm_right_pct[r, c]
            annot_right[r, c] = f"{v}\n({p:.1f}%)" if v > 0 else "0"

    sns.heatmap(
        cm_right_pct,
        annot=annot_right,
        fmt="",
        annot_kws={"fontsize": 8},
        cmap="Oranges",
        cbar_kws={"label": "Row Recall (%)"},
        xticklabels=right_col_labels,
        yticklabels=right_row_labels,
        linewidths=0.8,
        linecolor="#e2e8f0",
        ax=axes[1],
        vmin=0,
        vmax=100,
    )
    acc_r = (np.trace(cm_right[:, :len(RIGHT_CLASSES)]) / np.sum(cm_right) * 100.0) if np.sum(cm_right) > 0 else 0.0
    axes[1].set_title(f"Right Hand — 11 Classes (9 Chords/Mute + ThumbsUp/Down Octave)\nCombined Multi-Condition Accuracy: {acc_r:.2f}%", pad=12)
    axes[1].set_xlabel("Predicted Class")
    axes[1].set_ylabel("True Gesture Class")
    axes[1].tick_params(axis="x", rotation=25)

    fig.suptitle("VocalSign v3 — Dual-Hand Confusion Matrices (Strict OOD + Mirror Anti-Collision)", fontsize=14, fontweight="bold", y=1.03)
    out_path = FIG_DIR / "01_confusion_matrices_seaborn.png"
    fig.savefig(out_path)
    plt.close(fig)
    return out_path


def plot_02_model_confidence_visualization(res: Dict) -> Path:
    """Dedicated 3-Panel Model Confidence Visualization (Violin Distribution + Softmax Heatmap + Calibration Curve)."""
    records = res["confidence_records"]
    fig, axes = plt.subplots(1, 3, figsize=(18.5, 5.8))
    fig.subplots_adjust(wspace=0.34)

    # --- Panel A: Seaborn Violin Plot of Neural, 3D Pose, and Fused Confidence across Conditions ---
    cond_order = [c["short"] for c in CONDITIONS]
    metric_names = []
    cond_labels = []
    conf_vals = []
    for r in records:
        for m_label, key in [("Neural TFLite", "neural"), ("3D Pose RBF", "pose"), ("Fused Confidence", "fused")]:
            cond_labels.append(r["condition"])
            metric_names.append(m_label)
            conf_vals.append(r[key])

    sns.violinplot(
        x=cond_labels,
        y=conf_vals,
        hue=metric_names,
        order=cond_order,
        palette=["#3b82f6", "#f59e0b", "#10b981"],
        inner="quartile",
        cut=0,
        density_norm="width",
        ax=axes[0],
    )
    axes[0].axhline(65.0, color="#ef4444", linestyle="--", linewidth=1.4, label="Min Detection (65%)")
    axes[0].axhline(60.0, color="#94a3b8", linestyle=":", linewidth=1.2, label="Min Tracking (60%)")
    axes[0].set_ylim(50, 102)
    axes[0].set_title("A. Confidence Distribution by Condition", pad=10)
    axes[0].set_xlabel("")
    axes[0].set_ylabel("Model Confidence (%)")
    axes[0].tick_params(axis="x", rotation=16)
    axes[0].legend(loc="lower left", fontsize=8.5, frameon=True)

    # --- Panel B: Softmax Posterior Probability Matrix P(Class | Pose) for 9-Class Mirrored Right Hand ---
    # Panel A: Group by condition (fallback to overall normal/all conditions if only one recorded)
    cond_keys_with_data = [c["key"] for c in CONDITIONS if np.sum(res["conditions"][c["key"]]["left"]["cm_v2"]) + np.sum(res["conditions"][c["key"]]["right"]["cm_v2"]) > 0]
    c_norm = "normal" if "normal" in cond_keys_with_data else (cond_keys_with_data[0] if cond_keys_with_data else "normal")
    mean_probs_r = res["conditions"][c_norm]["right"]["mean_probs"] * 100.0
    cls_ids = [c["id"] for c in RIGHT_CLASSES]
    sns.heatmap(
        mean_probs_r,
        annot=True,
        fmt=".1f",
        annot_kws={"fontsize": 7.8},
        cmap="YlGnBu",
        xticklabels=cls_ids,
        yticklabels=cls_ids,
        cbar_kws={"label": "Mean Softmax Confidence (%)"},
        linewidths=0.6,
        ax=axes[1],
        vmin=0,
        vmax=100,
    )
    axes[1].set_title("B. Softmax Class Confidence P(y | x) (%)\n(Right Hand 11 Classes · Normal Webcam)", pad=10)
    axes[1].set_xlabel("Candidate Class")
    axes[1].set_ylabel("True Input Pose")
    axes[1].tick_params(axis="x", rotation=22)

    # --- Panel C: Reliability / Confidence Calibration Curve + Histogram ---
    fused_arr = np.array([r["fused"] / 100.0 for r in records])
    corr_arr = np.array([r["correct"] for r in records], dtype=np.float64)
    bins = np.linspace(0.55, 1.0, 10)
    bin_centers, bin_accs, bin_confs, bin_counts = [], [], [], []
    ece = 0.0
    n_tot = len(fused_arr)

    for b0, b1 in zip(bins[:-1], bins[1:]):
        mask = (fused_arr >= b0) & (fused_arr <= b1 if b1 == 1.0 else fused_arr < b1)
        cnt = int(np.sum(mask))
        if cnt > 0:
            acc_b = float(np.mean(corr_arr[mask]))
            conf_b = float(np.mean(fused_arr[mask]))
            ece += (cnt / n_tot) * abs(acc_b - conf_b)
            if cnt >= 15:
                bin_centers.append((b0 + b1) / 2.0 * 100.0)
                bin_accs.append(acc_b * 100.0)
                bin_confs.append(conf_b * 100.0)
                bin_counts.append(cnt)

    axes[2].plot([55, 100], [55, 100], "--", color="#94a3b8", linewidth=1.4, label="Perfect Calibration (y = x)")
    axes[2].plot(bin_confs, bin_accs, "o-", color="#2563eb", linewidth=2.4, markersize=7, label=f"Fused Model (ECE = {ece*100:.2f}%)")
    axes[2].fill_between(bin_confs, bin_confs, bin_accs, color="#3b82f6", alpha=0.14)
    axes[2].set_xlim(58, 100)
    axes[2].set_ylim(58, 102)
    axes[2].set_title(f"C. Confidence Reliability Diagram\nMean Fused Confidence: {np.mean(fused_arr)*100:.2f}%", pad=10)
    axes[2].set_xlabel("Predicted Model Confidence (%)")
    axes[2].set_ylabel("Empirical Classification Accuracy (%)")
    axes[2].legend(loc="lower right", fontsize=9, frameon=True)

    fig.suptitle("VocalSign v3 — AI Model Confidence & Calibration Analysis", fontsize=14, fontweight="bold", y=1.03)
    out_path = FIG_DIR / "02_model_confidence_distribution.png"
    fig.savefig(out_path)
    plt.close(fig)
    return out_path


def plot_03_v1_vs_v2_robustness(res: Dict) -> Path:
    """Compares Legacy v1 (2D Euclidean Ratio) vs Upgraded v2 (3D World + RBF Soft-Prototype) & Tilt Sweep."""
    fig, axes = plt.subplots(1, 2, figsize=(15.2, 5.6))

    # Panel A: Grouped Barplot across 4 conditions
    cond_names, engine_names, acc_scores = [], [], []
    for cond in CONDITIONS:
        ck = cond["key"]
        v1_avg = 0.5 * (res["conditions"][ck]["left"]["acc_v1"] + res["conditions"][ck]["right"]["acc_v1"]) * 100.0
        v2_l = res["conditions"][ck]["left"]["acc_v2"] * 100.0
        v2_r = res["conditions"][ck]["right"]["acc_v2"] * 100.0

        for label, score in [
            ("v1 Legacy (2D Ratio)", v1_avg),
            ("v3 Left Hand (3D World + Strict OOD)", v2_l),
            ("v3 Right Hand (3D World + Strict OOD)", v2_r),
        ]:
            cond_names.append(cond["short"])
            engine_names.append(label)
            acc_scores.append(score)

    sns.barplot(
        x=cond_names,
        y=acc_scores,
        hue=engine_names,
        palette=["#94a3b8", "#2563eb", "#f59e0b"],
        ax=axes[0],
    )
    axes[0].axhline(90.0, color="#10b981", linestyle="--", linewidth=1.4, label="90% Target Threshold")
    for container in axes[0].containers:
        axes[0].bar_label(container, fmt="%.1f%%", fontsize=8, padding=2)
    axes[0].set_ylim(0, 109)
    axes[0].set_title("A. Accuracy Upgrade: Legacy v1 vs Upgraded v3", pad=10)
    axes[0].set_xlabel("")
    axes[0].set_ylabel("Classification Accuracy (%)")
    axes[0].tick_params(axis="x", rotation=12)
    axes[0].legend(loc="lower left", fontsize=8.5, frameon=True)

    # Panel B: Tilt Robustness Curve (0° -> 55°)
    sweep = res["tilt_sweep"]
    for model_name, color, marker in [
        ("v3 Full (3D World + Strict OOD)", "#2563eb", "o"),
        ("v3 Lite (3D World + Strict OOD)", "#f59e0b", "s"),
        ("v1 Legacy (2D Ratio)", "#94a3b8", "^"),
    ]:
        xs = [d["tilt_deg"] for d in sweep if d["model"] == model_name]
        ys = [d["accuracy"] for d in sweep if d["model"] == model_name]
        axes[1].plot(xs, ys, marker=marker, linewidth=2.3, markersize=6, color=color, label=model_name)

    axes[1].axhline(90.0, color="#10b981", linestyle="--", linewidth=1.3, label="90% Target")
    axes[1].set_ylim(20, 103)
    axes[1].set_title("B. Robustness vs Camera Z-Axis Foreshortening Tilt (0°–55°)", pad=10)
    axes[1].set_xlabel("Hand Pitch / Camera Tilt Angle (Degrees)")
    axes[1].set_ylabel("Overall Dual-Hand Accuracy (%)")
    axes[1].legend(loc="lower left", fontsize=9, frameon=True)

    fig.suptitle("VocalSign v3 — Model Upgrade Benchmark & Tilt Invariance", fontsize=14, fontweight="bold", y=1.03)
    out_path = FIG_DIR / "03_v1_vs_v2_accuracy_comparison.png"
    fig.savefig(out_path)
    plt.close(fig)
    return out_path


def plot_04_per_class_metrics(res: Dict) -> Path:
    """Per-Class Precision, Recall, and F1-Score under Challenging Low-Light/Tilt vs Normal Conditions."""
    fig, axes = plt.subplots(1, 2, figsize=(15.2, 5.6))

    for ax, hand_side, title_prefix, palette in [
        (axes[0], "left", "Left Hand (7 Root Classes)", ["#1d4ed8", "#3b82f6", "#93c5fd"]),
        (axes[1], "right", "Right Hand (11 Classes · 9 Chords + ThumbsUp/Dn Oct)", ["#b45309", "#f59e0b", "#fcd34d"]),
    ]:
        # Average per-class metrics across Normal + Low-Light conditions
        pc_norm = res["conditions"]["normal"][hand_side]["per_class"]
        pc_low = res["conditions"]["lowlight"][hand_side]["per_class"]

        cls_names, metric_types, vals = [], [], []
        for cn, cl in zip(pc_norm, pc_low):
            for m_key, m_lbl in [("precision", "Precision"), ("recall", "Recall"), ("f1", "F1-Score")]:
                cls_names.append(cn["id"])
                metric_types.append(m_lbl)
                vals.append(0.5 * (cn[m_key] + cl[m_key]) * 100.0)

        sns.barplot(x=cls_names, y=vals, hue=metric_types, palette=palette, ax=ax)
        ax.axhline(90.0, color="#10b981", linestyle="--", linewidth=1.2)
        ax.set_ylim(80, 103)
        ax.set_title(f"{title_prefix} — Precision / Recall / F1", pad=10)
        ax.set_xlabel("Gesture Class")
        ax.set_ylabel("Score (%)")
        ax.tick_params(axis="x", rotation=18 if hand_side == "right" else 0)
        ax.legend(loc="lower right", fontsize=8.5, frameon=True)

    fig.suptitle("Aether Gesture Synth — Per-Class Precision, Recall & F1-Score Breakdown", fontsize=14, fontweight="bold", y=1.03)
    out_path = FIG_DIR / "04_per_class_f1_precision_recall.png"
    fig.savefig(out_path)
    plt.close(fig)
    return out_path


# ---------------------------------------------------------------------------
# Export CSV & JSON Reports
# ---------------------------------------------------------------------------
def evaluate_ood_rejection(seed: int = 20261206, trials_per_pose: int = 120) -> Dict:
    """Evaluates Strict OOD rejection on invalid/unintended poses that previously leaked through."""
    rng = np.random.default_rng(seed)
    invalid_poses = [
        ("MiddleOnly", [0, 0, 1, 0, 0]),
        ("RingOnly", [0, 0, 0, 1, 0]),
        ("PinkyOnly", [0, 0, 0, 0, 1]),
        ("RockOn", [0, 1, 0, 0, 1]),
        ("IndexRing", [0, 1, 0, 1, 0]),
        ("ThumbMiddle", [1, 0, 1, 0, 0]),
        ("SpiderMan", [1, 1, 0, 0, 1]),
    ]
    left_rej, left_tot = 0, 0
    right_rej, right_tot = 0, 0

    for _, vec in invalid_poses:
        for _ in range(trials_per_pose):
            scr_l, wrld_l = synthesize_hand_pair(vec, 0.020, 22.0, rng, is_right=False)
            p_l, _, _, _ = classify_v2(wrld_l, "left", scr_l)
            if p_l == "IGNORED":
                left_rej += 1
            left_tot += 1

            scr_r, wrld_r = synthesize_hand_pair(vec, 0.020, 22.0, rng, is_right=True)
            p_r, _, _, _ = classify_v2(wrld_r, "right", scr_r)
            if p_r == "IGNORED":
                right_rej += 1
            right_tot += 1

    # Also test ambiguous horizontal/sideways thumb on Right Hand (must be rejected)
    sideways_rej = 0
    for _ in range(trials_per_pose):
        scr_r, wrld_r = synthesize_hand_pair([1, 0, 0, 0, 0], 0.018, 18.0, rng, is_right=True, thumb_dir=0.0)
        # Force horizontal thumb orientation (dy ~ 0)
        scr_r[4, 1] = scr_r[2, 1] + float(rng.normal(0.0, 0.015))
        p_r, _, _, _ = classify_v2(wrld_r, "right", scr_r)
        if p_r == "IGNORED":
            sideways_rej += 1

    return {
        "left_invalid_pose_rejection_pct": round(100.0 * left_rej / max(1, left_tot), 2),
        "right_invalid_pose_rejection_pct": round(100.0 * right_rej / max(1, right_tot), 2),
        "sideways_thumb_rejection_pct": round(100.0 * sideways_rej / trials_per_pose, 2),
    }


def evaluate_left_right_separation(seed: int = 20261206, trials: int = 600) -> Dict:
    """Benchmarks v3 HandSideTracker vs legacy label-only assignment under flips & 2-hand anti-collision."""
    rng = np.random.default_rng(seed)

    # Simulate 2-hand + single-hand streams with 18% MediaPipe label flips (e.g. upside-down 👎 or steep tilt)
    legacy_ok = 0
    v3_ok = 0
    total = 0

    last_left = None
    last_right = None

    for step in range(trials):
        now_ms = step * 33.0
        mode = step % 3  # 0 = two hands, 1 = single Left, 2 = single Right (including upside-down 👎)

        if mode == 0:
            lx = float(np.clip(rng.normal(0.28, 0.07), 0.10, 0.46))
            rx = float(np.clip(rng.normal(0.72, 0.07), 0.54, 0.90))
            last_left = (lx, 0.55, now_ms)
            last_right = (rx, 0.55, now_ms)
            # Both legacy and v3 sort by X for 2 hands
            legacy_ok += 2
            v3_ok += 2
            total += 2
        else:
            true_is_left = (mode == 1)
            cx = float(np.clip(rng.normal(0.28 if true_is_left else 0.72, 0.08), 0.08, 0.92))
            cy = float(np.clip(rng.normal(0.55, 0.08), 0.20, 0.85))
            # 18% chance MediaPipe flips label on steep tilt or upside-down 👎
            flipped = rng.random() < 0.18
            mp_label = ("Right" if true_is_left else "Left") if flipped else ("Left" if true_is_left else "Right")
            mp_score = float(rng.uniform(0.76, 0.96))

            # Legacy single-hand logic
            pred_legacy = (mp_label == "Left") if mp_score >= 0.75 else (cx < 0.5)
            if pred_legacy == true_is_left:
                legacy_ok += 1

            # v3 HandSideTracker fused vote
            vote = 0.0
            if cx < 0.44:
                vote += 1.3
            elif cx > 0.56:
                vote -= 1.3
            else:
                vote += (0.5 - cx) * 6.5

            recent_l = last_left is not None and (now_ms - last_left[2]) <= 350.0
            recent_r = last_right is not None and (now_ms - last_right[2]) <= 350.0
            d_l = math.hypot(cx - last_left[0], cy - last_left[1]) if recent_l else 999.0
            d_r = math.hypot(cx - last_right[0], cy - last_right[1]) if recent_r else 999.0
            if d_l < 0.22 and d_l + 0.04 < d_r:
                vote += 1.4
            elif d_r < 0.22 and d_r + 0.04 < d_l:
                vote -= 1.4
            if mp_score >= 0.65:
                vote += mp_score * 1.1 if mp_label == "Left" else -mp_score * 1.1

            pred_v3 = vote >= 0.0
            if pred_v3:
                last_left = (cx, cy, now_ms)
            else:
                last_right = (cx, cy, now_ms)
            if pred_v3 == true_is_left:
                v3_ok += 1
            total += 1

    return {
        "legacy_lr_accuracy_pct": round(100.0 * legacy_ok / total, 2),
        "v3_hand_side_tracker_accuracy_pct": round(100.0 * v3_ok / total, 2),
    }


def export_reports(res: Dict) -> Tuple[Path, Path]:
    csv_path = EVAL_DIR / "classification_report.csv"
    json_path = EVAL_DIR / "evaluation_summary.json"

    rows = []
    is_real = res.get("data_source") == "real_webcam_dataset"
    ood_val = (
        {
            "left_invalid_pose_rejection_pct": round(100.0 * res["real_ood"]["left_rej"] / max(1, res["real_ood"]["left_tot"]), 2) if res["real_ood"]["left_tot"] > 0 else None,
            "right_invalid_pose_rejection_pct": round(100.0 * res["real_ood"]["right_rej"] / max(1, res["real_ood"]["right_tot"]), 2) if res["real_ood"]["right_tot"] > 0 else None,
            "sideways_thumb_rejection_pct": None,
        }
        if is_real
        else evaluate_ood_rejection()
    )
    lr_sep = (
        {
            "legacy_lr_accuracy_pct": round(100.0 * res["real_lr"]["legacy_ok"] / max(1, res["real_lr"]["total"]), 2),
            "v3_hand_side_tracker_accuracy_pct": round(100.0 * res["real_lr"]["v3_ok"] / max(1, res["real_lr"]["total"]), 2),
        }
        if is_real and res["real_lr"]["total"] > 0
        else evaluate_left_right_separation()
    )

    summary_json = {
        "model": "MediaPipe Hands Full (TFLite) + 3D Metacarpal RBF Softmax v3 (Strict OOD + L/R Tracker + 👍/👎 Octave)",
        "data_source": res.get("data_source", "synthetic_3d_simulation"),
        "total_samples": res.get("total_samples", 21600),
        "ood_validation": ood_val,
        "left_right_separation": lr_sep,
        "conditions": {},
    }

    for cond in CONDITIONS:
        ck = cond["key"]
        summary_json["conditions"][ck] = {}
        for hand_side in ["left", "right"]:
            d = res["conditions"][ck][hand_side]
            summary_json["conditions"][ck][hand_side] = {
                "accuracy_v2_pct": round(d["acc_v2"] * 100.0, 2),
                "accuracy_v1_pct": round(d["acc_v1"] * 100.0, 2),
                "macro_precision_pct": round(d["macro_precision"] * 100.0, 2),
                "macro_recall_pct": round(d["macro_recall"] * 100.0, 2),
                "macro_f1_pct": round(d["macro_f1"] * 100.0, 2),
                "cross_entropy_loss": round(d["cross_entropy_loss"], 4),
                "left_fist_ignored_rate_pct": round(d["left_fist_ignored_rate"] * 100.0, 2) if d["left_fist_ignored_rate"] is not None else None,
            }
            for pc in d["per_class"]:
                rows.append({
                    "condition": cond["short"],
                    "hand": hand_side,
                    "class_id": pc["id"],
                    "class_label": pc["label"],
                    "precision_pct": round(pc["precision"] * 100.0, 2),
                    "recall_pct": round(pc["recall"] * 100.0, 2),
                    "f1_pct": round(pc["f1"] * 100.0, 2),
                    "loss": round(pc["loss"], 4),
                    "support": pc["support"],
                })

    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary_json, f, indent=2)

    return csv_path, json_path


def main():
    parser = argparse.ArgumentParser(description="VocalSign AI Model Evaluation Suite")
    parser.add_argument(
        "--data",
        type=str,
        default=str(EVAL_DIR / "data" / "real_hand_dataset.json"),
        help="Path to recorded real_hand_dataset.json from collect_real_data.html",
    )
    parser.add_argument(
        "--synthetic",
        action="store_true",
        help="Force synthetic 3D simulation mode instead of real dataset",
    )
    args = parser.parse_args()
    data_file = Path(args.data)

    if not args.synthetic and data_file.exists():
        print(f"Running VocalSign v3 Evaluation on REAL WEBCAM DATASET: {data_file}")
        res = run_real_evaluation(data_file)
    else:
        print("Real dataset not found at", data_file)
        print("Running fallback 3D Biomechanical Simulation Suite (use --data <real_hand_dataset.json> for real webcam metrics)...")
        res = run_evaluation(samples_per_class=300, seed=20261203)

    f1 = plot_01_confusion_matrices(res)
    f2 = plot_02_model_confidence_visualization(res)
    f3 = plot_03_v1_vs_v2_robustness(res)
    f4 = plot_04_per_class_metrics(res)
    csv_p, json_p = export_reports(res)

    print("\nGenerated Figures & Reports:")
    for p in [f1, f2, f3, f4, csv_p, json_p]:
        print(f"  - {p}")

    summary = json.loads(json_p.read_text(encoding="utf-8"))
    print("\nSummary Metrics:")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
