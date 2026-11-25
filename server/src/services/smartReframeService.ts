import {balanceExistingSplitPlan} from '../shared/balancedSplitComposition.js';
import {boundCutLocalRecoveryPlan} from '../shared/cutLocalRecoveryTimeline.js';
import {AUTOMATIC_SHOT_FPS} from '../shared/shotFrameClock.js';
import {separatedPairBodyEnvelopes} from '../shared/separatedPairBodyEnvelopes.js';
import {recoverCutLocalSplits} from '../shared/cutLocalSplitRecovery.js';
import {measuredReframeCapabilities,type MeasuredReframeCapabilities} from '../shared/measuredReframeCapabilities.js';
import {sourceWindowReframeWords} from '../shared/sourceWindowReframeWords.js';
export type ReframeRuntimeCapability={available:boolean;pythonPath:string;detail?:string;base?:string;face?:{kind:string;status:string};person?:{kind:string;status:string};scope?:string};
import{transcriptContentIdentity}from'../shared/transcriptSourceBinding.js';
import{resolveClipReframeGenre,reframeGenreContextKey,genreTrackStale}from'../shared/effectiveClipGenre.js';
import {produceGamingSceneEvidence} from './gamingSceneProducerService.js';
import {normalGamingScenePlan} from '../shared/normalGamingScenePlan.js';
import {sourceWindowSceneCuts} from '../shared/sourceWindowSceneCuts.js';
import {readAutomaticScenePlan,snapshotAutomaticScenePlan} from '../shared/automaticScenePlan.js';
import {automaticSplitReviewPlan} from '../shared/automaticSplitEvidence.js';
import {compactEmbeddedReviewPanels} from '../shared/compactEmbeddedReviewPanels.js';
import {AUTOMATIC_FIT_FOCUS_Y} from '../shared/automaticFitGeometry.js';
import {supervisedExecFile} from './queue/supervisedExecFile.js';
import {bracketedFaceGap} from '../shared/bracketedFaceGap.js';
import {embeddedCameraPanelReview,embeddedCameraMeasurementEligible,embeddedSourceSplitMeasurementEligible,embeddedSourceSplitVeto} from '../shared/embeddedCameraPanelReview.js';
import {workLifecycle} from './queue/workLifecycle.js';
import {proposeAutomaticGamingPanels} from '../shared/automaticGamingPanels.js';
import {assignParticipantPanels} from '../shared/participantPanels.js';
import {shortAutoTextDiscovery} from '../shared/shortAutoTextDiscovery.js';
import {shortAutoCutDiscovery,mergeDetectedSceneCuts} from '../shared/shortAutoCutDiscovery.js';
import {movingBodyPortraitProposal} from '../shared/movingBodyPortraitProposal.js';
import {adaptiveSceneEligible} from '../shared/adaptiveSceneEligibility.js';
import {sourceObjectReceiptMatches,type SourceObjectReceipt} from '../shared/sourceObjectReceipt.js';
import {reframeTrackFreshness} from '../shared/reframeTrackFreshness.js';
import {reviewMeasuredSplitSeams} from '../shared/measuredSplitSeamReview.js';
import {buildSharedViewReviewPlan} from '../shared/sharedViewReview.js';
import {normalizeFaceEvidence} from '../shared/faceEvidence.js';
import {constrainedFit43} from '../shared/constrainedFit43.js';
import {bodyOnlyPortraitProposal} from '../shared/bodyOnlyPortraitProposal.js';
import {auditPairComposition} from '../shared/pairCompositionQuality.js';
import {boundedPairComposition} from '../shared/boundedPairComposition.js';
import {buildPanelsFilter,materializePanels,type ItemPanels} from '../shared/panelLayouts.js';
import {groupPortraitPresentation} from '../shared/groupPortraitPresentation.js';
import {closeupPortraitPresentation} from '../shared/closeupPresentation.js';
import {anchorFitToMeasuredFaces,anchorClipFitToMeasuredFaces} from '../shared/fitSubjectAnchor.js';
import {presentFit43,applyAutomaticLayoutPolicy,type AutomaticLayoutPolicy} from '../shared/automaticLayoutPolicy.js';
import {persistentObjectRegions} from '../shared/objectContext.js';
import { canvasDims, canvasForResolution, RENDER_RESOLUTIONS } from '../shared/renderResolution.js';
import {associatedBodyEnvelope, anchoredSingleBodyPath, validPersonBox} from '../shared/bodyContext.js';
import {chooseContentFraming, type ContentFramingDecision} from '../shared/contentFramingDecision.js';
import { isMongoConfigured } from '../db/mongoClient.js';
import { dataRepository } from '../db/repositories/dataRepository.js';
/**
 * Phase 13: Smart Auto-Reframe + Face Tracking Service
 * Detects faces, tracks dominant subject over time, smoothes camera movement,
 * and generates dynamic crop filters for FFmpeg 9:16 rendering.
 *
 * Primary detection/tracking is local (OpenCV). The separate source-gaming
 * region-role check is disabled by default and can use one verified-zero-price
 * external image request only when explicitly enabled. No paid fallback.
 * No biometric identity or cross-project profile storage.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { downloadObjectToFile, computeFileStreamSha256, headObject } from './objectStorageService.js';
import { logger } from '../utils/logger.js';
import { applyWordEnergyFusion } from '../utils/wordEnergyFusion.js';
import { GenreIntelligenceService } from './genreIntelligenceService.js';

const execFileAsync = promisify(execFile);
import type {
  ClipAspectRatio,
  NormalizedFaceDetection,
  ReframeKeyframe,
  ReframeSample,
  ReframeTrackRecord,
  ReframeLayoutMode,
} from '../types/index.js';

export type {
  ClipAspectRatio,
  NormalizedFaceDetection,
  ReframeKeyframe,
  ReframeSample,
  ReframeTrackRecord,
  ReframeLayoutMode,
};

// In-memory set to prevent concurrent smart reframe analyses for the same clip
export const activeReframeAnalysisSet = new Set<string>();

export interface SmartReframeOptions {
  sampleFps?: number;
  deadZone?: number;
  maxVelocity?: number;
  smoothingAlpha?: number;
  timeoutMs?: number;
  signal?:AbortSignal;
  sceneCuts?: number[];
  speechIntervals?: Array<{ start: number; end: number }>;
}

/**
 * Phase 3b: merge explicit reframe options with the project's genre profile.
 * Explicit per-call options always win; the genre profile's reframeConfig fills
 * the rest; the internal defaults inside smoothAndGenerateKeyframes apply last.
 * The genre's recommendedLayoutMode is returned as a layout preference that the
 * caller applies only when the user has not chosen a layout themselves.
 */
export function resolveGenreReframeOptions(
  options: SmartReframeOptions,
  genre?: string | null
): {
  deadZone?: number;
  maxVelocity?: number;
  smoothingAlpha?: number;
  preferredLayoutMode?: ReframeLayoutMode;
} {
  const profile = genre ? GenreIntelligenceService.getGenreProfile(genre) : null;
  const rc = profile?.reframeConfig;
  return {
    deadZone: options.deadZone ?? rc?.deadZone,
    maxVelocity: options.maxVelocity ?? rc?.maxVelocity,
    smoothingAlpha: options.smoothingAlpha ?? rc?.smoothingAlpha,
    preferredLayoutMode: profile?.recommendedLayoutMode as ReframeLayoutMode | undefined,
  };
}

export type {ShotCompositionOptions} from '../shared/shotCompositionTypes.js';
import type {ShotCompositionOptions} from '../shared/shotCompositionTypes.js';

export class SmartReframeService {
  /**
   * Validates a single face detection record from CV output.
   * Rejects NaN, Infinity, negative dimensions, or coordinates outside legal normalized bounds.
   * Preserves optional mouth_score (0.0 to 1.0).
   */
  public static validateDetection(raw: any): NormalizedFaceDetection | null {
    if (!raw || typeof raw !== 'object') return null;

    const x = Number(raw.x);
    const y = Number(raw.y);
    const width = Number(raw.width);
    const height = Number(raw.height);
    const centerX = Number(raw.center_x ?? raw.centerX ?? (x + width / 2));
    const centerY = Number(raw.center_y ?? raw.centerY ?? (y + height / 2));
    const confidence = Number(raw.confidence ?? 0.85);
    const faceEvidence = normalizeFaceEvidence(raw.face_evidence);
    const mouthScore = raw.mouth_score !== undefined && raw.mouth_score !== null ? Number(raw.mouth_score) : undefined;

    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      !Number.isFinite(centerX) ||
      !Number.isFinite(centerY) ||
      !Number.isFinite(confidence)
    ) {
      return null;
    }

    if (width <= 0 || height <= 0 || width > 1.0 || height > 1.0) {
      return null;
    }

    if (x < 0 || x > 1.0 || y < 0 || y > 1.0) {
      return null;
    }

    const clampedCenterX = Math.min(1.0, Math.max(0.0, centerX));
    const clampedCenterY = Math.min(1.0, Math.max(0.0, centerY));

    return {
      x: Math.round(x * 10000) / 10000,
      y: Math.round(y * 10000) / 10000,
      width: Math.round(width * 10000) / 10000,
      height: Math.round(height * 10000) / 10000,
      center_x: Math.round(clampedCenterX * 10000) / 10000,
      center_y: Math.round(clampedCenterY * 10000) / 10000,
      confidence: Math.round(Math.min(1.0, Math.max(0.0, confidence)) * 100) / 100,
      track_id: raw.track_id ? String(raw.track_id) : undefined,
      area: Math.round(width * height * 10000) / 10000,
      ...(faceEvidence ? {face_evidence: faceEvidence} : {}),
      mouth_score: mouthScore !== undefined && Number.isFinite(mouthScore) ? Math.min(1.0, Math.max(0.0, Math.round(mouthScore * 1000) / 1000)) : undefined,
    };
  }

  /**
   * Associates detections across frames into continuous face tracks deterministically.
   * Fixes track fragmentation via linear velocity prediction, greedy cost-matrix assignment,
   * 2.2s dropout survival, and transient noise track filtering.
   */
  public static associateTracks(
    samples: ReframeSample[],
    maxDistanceThreshold = 0.35,
    /** Clip-relative measured cuts. Geometric proximity cannot prove the same
     * person across an edit; never carry velocity/track identity over one. */
    sceneCuts: number[] = []
  ): { tracks: Map<string, NormalizedFaceDetection[]>; faceCount: number } {
    const tracks = new Map<string, NormalizedFaceDetection[]>();
    let nextTrackId = 1;
    const cuts=[...new Set(sceneCuts.filter(Number.isFinite))].sort((a,b)=>a-b);
    let nextCut=0;

    // Map of trackId -> { lastDetection, lastTime, vx, vy }
    const activeTracks = new Map<string, {
      lastDetection: NormalizedFaceDetection;
      lastTime: number;
      vx: number;
      vy: number;
    }>();

    for (const sample of samples) {
      const { time, faces } = sample;
      while(nextCut<cuts.length && cuts[nextCut]<=time){activeTracks.clear();nextCut++;}
      const validFaces: NormalizedFaceDetection[] = [];

      for (const raw of faces) {
        const validated = this.validateDetection(raw);
        if (validated) validFaces.push(validated);
      }

      // Collect all candidate (trackId, faceIdx) match pairs
      interface MatchCandidate {
        trackId: string;
        faceIdx: number;
        cost: number;
      }
      const candidates: MatchCandidate[] = [];

      for (const [trackId, info] of activeTracks.entries()) {
        const dt = time - info.lastTime;
        // Increased short-dropout survival from 1.5s to 2.2s
        if (dt > 2.2) continue;

        const safeDt = Math.max(0.01, dt);
        // Position prediction based on linear velocity
        const predX = Math.min(1.0, Math.max(0.0, info.lastDetection.center_x + (info.vx || 0) * safeDt));
        const predY = Math.min(1.0, Math.max(0.0, info.lastDetection.center_y + (info.vy || 0) * safeDt));

        for (let i = 0; i < validFaces.length; i++) {
          const face = validFaces[i];
          const dx = face.center_x - predX;
          const dy = face.center_y - predY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          const currentArea = face.width * face.height;
          const lastArea = info.lastDetection.width * info.lastDetection.height;
          const areaRatio = currentArea > 0 && lastArea > 0 ? Math.max(currentArea / lastArea, lastArea / currentArea) : 1;

          // Area guard: reject matches whose size jump implies a different
          // person. Limit raised 2.5 -> 4.0: a subject walking TOWARD the
          // camera grows fast (observed 3.3x in 0.75s on pacing footage) and
          // was being fragmented into a new track, which then lost dominance
          // and let the camera drift while the person kept being detected.
          if (dist < maxDistanceThreshold && areaRatio < 4.0) {
            // Combined cost: distance from velocity-predicted position + area ratio penalty
            const cost = dist + 0.1 * (areaRatio - 1.0);
            candidates.push({ trackId, faceIdx: i, cost });
          }
        }
      }

      // Sort candidate pairs greedily from best match to worst match
      candidates.sort((a, b) => a.cost - b.cost);

      const assignedFaces = new Set<number>();
      const assignedTracks = new Set<string>();

      for (const cand of candidates) {
        if (assignedTracks.has(cand.trackId) || assignedFaces.has(cand.faceIdx)) {
          continue;
        }

        const matchedFace = validFaces[cand.faceIdx];
        matchedFace.track_id = cand.trackId;
        assignedFaces.add(cand.faceIdx);
        assignedTracks.add(cand.trackId);

        const info = activeTracks.get(cand.trackId)!;
        const dt = Math.max(0.01, time - info.lastTime);
        const vx = (matchedFace.center_x - info.lastDetection.center_x) / dt;
        const vy = (matchedFace.center_y - info.lastDetection.center_y) / dt;

        activeTracks.set(cand.trackId, {
          lastDetection: matchedFace,
          lastTime: time,
          vx: Math.max(-1.5, Math.min(1.5, vx)),
          vy: Math.max(-1.5, Math.min(1.5, vy)),
        });

        const trackList = tracks.get(cand.trackId) || [];
        trackList.push(matchedFace);
        tracks.set(cand.trackId, trackList);
      }

      // New faces not matched get new track IDs
      for (let i = 0; i < validFaces.length; i++) {
        if (!assignedFaces.has(i)) {
          const newTrackId = `subject_${nextTrackId++}`;
          const face = validFaces[i];
          face.track_id = newTrackId;
          activeTracks.set(newTrackId, {
            lastDetection: face,
            lastTime: time,
            vx: 0,
            vy: 0,
          });
          tracks.set(newTrackId, [face]);
        }
      }

      sample.faces = validFaces;
    }

    // Filter out transient noise tracks (appearing in < max(2, totalSamples * 0.04))
    const minSamples = samples.length <= 3 ? 1 : Math.max(2, Math.floor(samples.length * 0.04));
    let stableCount = 0;
    for (const [, dets] of tracks.entries()) {
      if (dets.length >= minSamples) stableCount++;
    }
    const faceCount = stableCount > 0 ? stableCount : tracks.size;

    return { tracks, faceCount };
  }

  /**
   * Deterministically selects the dominant subject track based on:
   * When mouth_score is present: Presence (30%), Visual Mouth Activity (35%), Face Area (20%), Confidence & Centrality (15%).
   * Legacy fallback: Presence (40%), Face Area (30%), Confidence (20%), Centrality (10%).
   * This is a visual heuristic, not active-speaker verification. Speech interval
   * presence supplies no voice-to-face identity or calibrated speaker confidence.
   */
  public static selectDominantTrack(
    tracks: Map<string, NormalizedFaceDetection[]>,
    totalSampleCount: number,
    options?: { speechIntervals?: Array<{ start: number; end: number }> }
  ): {
    dominantTrackId: string | null;
    score: number;
  } {
    if (tracks.size === 0 || totalSampleCount <= 0) {
      return { dominantTrackId: null, score: 0 };
    }

    // Filter out transient false-positive noise tracks
    const minSamples = totalSampleCount <= 3 ? 1 : Math.max(2, Math.floor(totalSampleCount * 0.04));
    // A face filling >=10% of the frame is a high-precision detection: false
    // positives at that scale are rare, so even a single sighting makes the
    // track dominance-eligible. This keeps a large real subject that the
    // detector catches only briefly (profile turns, occlusions, jump cuts)
    // from losing to a small but stable background face.
    const LARGE_FACE_MIN_AREA = 0.10;
    const eligibleTracks = new Map<string, NormalizedFaceDetection[]>();
    for (const [id, dets] of tracks.entries()) {
      if (dets.length >= minSamples) {
        eligibleTracks.set(id, dets);
        continue;
      }
      if (dets.length > 0) {
        const avgArea = dets.reduce((sum, d) => sum + d.width * d.height, 0) / dets.length;
        if (avgArea >= LARGE_FACE_MIN_AREA) {
          eligibleTracks.set(id, dets);
        }
      }
    }
    const candidateTracks = eligibleTracks.size > 0 ? eligibleTracks : tracks;

    // Check if any candidate has mouth_score
    let hasMouthScores = false;
    for (const [, dets] of candidateTracks.entries()) {
      if (dets.some((d) => d.mouth_score !== undefined && d.mouth_score > 0)) {
        hasMouthScores = true;
        break;
      }
    }

    let bestTrackId: string | null = null;
    let bestScore = -1;

    for (const [trackId, detections] of candidateTracks.entries()) {
      if (detections.length === 0) continue;

      // A track whose average face fills >=10% of the frame is a high-precision
      // sighting (same principle as LARGE_FACE_MIN_AREA eligibility above). When
      // the detector catches such a subject only briefly - a close-up lost to a
      // head turn right after a cut - raw presence understates it, and a small
      // stable background fragment can edge it out on the 30% presence term by a
      // fraction of a point. Floor presence at 0.5 for large-face tracks so the
      // area term can actually decide, while small glimpses stay un-floored.
      const quickAvgArea = detections.reduce((sum, d) => sum + d.width * d.height, 0) / detections.length;
      let presenceRatio = Math.min(1.0, detections.length / totalSampleCount);
      if (quickAvgArea >= LARGE_FACE_MIN_AREA) {
        presenceRatio = Math.max(presenceRatio, 0.5);
      }

      let totalArea = 0;
      let totalConfidence = 0;
      let totalCentrality = 0;
      let activeSpeakerScoreSum = 0;
      let activeSpeakerWeightSum = 0;

      for (const d of detections) {
        totalArea += (d.width * d.height);
        totalConfidence += d.confidence;
        const distFromCenter = Math.abs(d.center_x - 0.5);
        totalCentrality += Math.max(0, 1 - distFromCenter * 2);

        if (hasMouthScores) {
          const rawMouth = d.mouth_score ?? 0;
          let weight = 1.0;
          if (options?.speechIntervals && options.speechIntervals.length > 0) {
            // Legacy constant weight, not a timestamp join. It cancels during
            // normalization and supplies no audio-to-face evidence.
            weight = 1.2;
          }
          activeSpeakerScoreSum += rawMouth * weight;
          activeSpeakerWeightSum += weight;
        }
      }

      const avgArea = totalArea / detections.length;
      const areaScore = Math.min(1.0, avgArea / 0.15);
      const avgConfidence = totalConfidence / detections.length;
      const avgCentrality = totalCentrality / detections.length;
      const avgActiveSpeaker = activeSpeakerWeightSum > 0 ? Math.min(1.0, activeSpeakerScoreSum / activeSpeakerWeightSum) : 0;

      let score: number;
      if (hasMouthScores) {
        // Presence (30%), visual mouth activity (35%), area (20%), confidence/centrality (15%)
        const confCentrality = 0.5 * avgConfidence + 0.5 * avgCentrality;
        score =
          0.30 * presenceRatio +
          0.35 * avgActiveSpeaker +
          0.20 * areaScore +
          0.15 * confCentrality;
      } else {
        // Legacy formula: 40% presence, 30% area, 20% confidence, 10% centrality
        score =
          0.4 * presenceRatio +
          0.3 * areaScore +
          0.2 * avgConfidence +
          0.1 * avgCentrality;
      }

      if (score > bestScore) {
        bestScore = score;
        bestTrackId = trackId;
      }
    }

    // Glimpse-vs-established margin: a track seen in under ~10% of samples (a
    // one-glimpse fragment) may anchor the crop only when it is CLEARLY better
    // than every established track - a large real face the detector catches
    // once (the d271a47 case) wins on quality, but a phantom fragment that
    // merely edges out a good persistent track must not, or the whole crop
    // anchors to one sighting and stops following anyone.
    if (bestTrackId !== null) {
      let bestPresentScore = -1;
      let bestPresentTrackId: string | null = null;
      for (const [trackId, detections] of candidateTracks.entries()) {
        if (detections.length === 0) continue;
        const quickAvgArea = detections.reduce((sum, d) => sum + d.width * d.height, 0) / detections.length;
        let presenceRatio = Math.min(1.0, detections.length / totalSampleCount);
        if (quickAvgArea >= LARGE_FACE_MIN_AREA) {
          presenceRatio = Math.max(presenceRatio, 0.5);
        }
        if (presenceRatio < 0.10) continue;
        let totalArea = 0;
        let totalConfidence = 0;
        let totalCentrality = 0;
        let activeSpeakerScoreSum = 0;
        let activeSpeakerWeightSum = 0;
        for (const d of detections) {
          totalArea += d.width * d.height;
          totalConfidence += d.confidence;
          totalCentrality += Math.max(0, 1 - Math.abs(d.center_x - 0.5) * 2);
          if (hasMouthScores) {
            activeSpeakerScoreSum += d.mouth_score ?? 0;
            activeSpeakerWeightSum += 1;
          }
        }
        const avgArea = totalArea / detections.length;
        const areaScore = Math.min(1.0, avgArea / 0.15);
        const avgConfidence = totalConfidence / detections.length;
        const avgCentrality = totalCentrality / detections.length;
        const avgActiveSpeaker = activeSpeakerWeightSum > 0 ? Math.min(1.0, activeSpeakerScoreSum / activeSpeakerWeightSum) : 0;
        const s = hasMouthScores
          ? 0.30 * presenceRatio + 0.35 * avgActiveSpeaker + 0.20 * areaScore + 0.15 * (0.5 * avgConfidence + 0.5 * avgCentrality)
          : 0.4 * presenceRatio + 0.3 * areaScore + 0.2 * avgConfidence + 0.1 * avgCentrality;
        if (s > bestPresentScore) {
          bestPresentScore = s;
          bestPresentTrackId = trackId;
        }
      }
      if (bestPresentTrackId !== null && bestPresentTrackId !== bestTrackId) {
        const winnerPresence = Math.min(1.0, (candidateTracks.get(bestTrackId)?.length ?? 0) / totalSampleCount);
        if (winnerPresence < 0.10 && bestScore < bestPresentScore * 1.25) {
          bestTrackId = bestPresentTrackId;
          bestScore = bestPresentScore;
        }
      }
    }

    return {
      dominantTrackId: bestTrackId,
      score: Math.round(bestScore * 1000) / 1000,
    };
  }

  /**
   * Temporal smoothing, dead-zone application, maximum velocity clamping,
   * shot-aware partitioning, visual crop-anchor selection,
   * and true instantaneous hard cuts across scene boundaries.
   */
  public static smoothAndGenerateKeyframes(params: {
    samples: ReframeSample[];
    dominantTrackId: string | null;
    duration: number;
    deadZone?: number;
    maxVelocity?: number;
    smoothingAlpha?: number;
    aspectRatio?: ClipAspectRatio;
    sourceWidth?: number;
    sourceHeight?: number;
    sourceFps?: number;
    sceneCuts?: number[];
    speechIntervals?: Array<{ start: number; end: number }>;
  }): ReframeKeyframe[] {
    const {
      samples,
      dominantTrackId,
      duration,
      deadZone = 0.035, // Ignore movements smaller than 3.5%
      maxVelocity = 0.45, // Max horizontal movement per second (normalized 0-1)
      smoothingAlpha = 0.25, // Exponential moving average weight
      sceneCuts = [],
      speechIntervals = [],
      aspectRatio = '9:16',
      sourceWidth = 1920,
      sourceHeight = 1080,
      sourceFps = 30,
    } = params;

    // Subject-retention window: half-size of the crop window in normalized
    // source coordinates. Smoothing may never leave a known subject's
    // bounding box outside this window; retention overrides steadiness.
    const parseAspect = (ar: string): number => {
      const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(ar);
      if (!m) return 9 / 16;
      const w = Number(m[1]);
      const h = Number(m[2]);
      return w > 0 && h > 0 ? w / h : 9 / 16;
    };
    const cropAspect = parseAspect(aspectRatio);
    const cropWinHalfW = Math.min(1, (sourceHeight * cropAspect) / Math.max(1, sourceWidth)) / 2;
    const cropWinHalfH = Math.min(1, sourceWidth / cropAspect / Math.max(1, sourceHeight)) / 2;
    const clampCenterForRetention = (c: number, boxStart: number, boxSize: number, half: number): number => {
      if (2 * half >= 1) return c; // window covers the whole axis: every box is trivially inside
      if (boxSize >= 2 * half) return boxStart + boxSize / 2; // subject larger than window: center on it
      const lo = boxStart + boxSize - half; // min center keeping the box's far edge inside
      const hi = boxStart + half; // max center keeping the box's near edge inside
      return Math.min(hi, Math.max(lo, c));
    };

    const safeDuration = Math.max(0.1, duration);

    // Fallback: If no samples, return center crop keyframe
    if (samples.length === 0) {
      return [{ time: 0, centerX: 0.5, centerY: 0.5 }];
    }

    // Sort before deduplication so the earliest measured cut wins regardless
    // of input order. Keep genuine rapid shots distinct at the source timebase.
    // Narrow port of Antigravity's sanitizer, without its cache or env override.
    const fps = Number.isFinite(sourceFps) && sourceFps > 0 ? sourceFps : 30;
    const minCutSeparation = Math.max(0.12, 3.5 / fps);
    const validCuts: number[] = [];
    if (Array.isArray(sceneCuts)) {
      const sortedCandidates = [...new Set(sceneCuts.map(Number).filter(Number.isFinite))].sort((a, b) => a - b);
      for (const cutTime of sortedCandidates) {
        if (cutTime > 0.25 && cutTime < safeDuration - 0.25) {
          if (!validCuts.some((existing) => Math.abs(existing - cutTime) < minCutSeparation)) {
            validCuts.push(Math.round(cutTime * 1000) / 1000);
          }
        }
      }
    }

    // 2. Partition clip timeline into discrete shots
    interface ShotWindow {
      start: number;
      end: number;
    }
    const shots: ShotWindow[] = [];
    let curStart = 0;
    for (const cut of validCuts) {
      shots.push({ start: curStart, end: cut });
      curStart = cut;
    }
    shots.push({ start: curStart, end: safeDuration });

    // 3. Process each shot independently (zero cross-cut smoothing carryover)
    interface ShotTrajectoryPoint {
      time: number;
      x: number;
      y: number;
      box?: { x: number; y: number; w: number; h: number };
    }
    const shotTrajectories: ShotTrajectoryPoint[][] = [];

    for (let sIdx = 0; sIdx < shots.length; sIdx++) {
      const shot = shots[sIdx];
      const isLastShot = sIdx === shots.length - 1;
      const shotSamples = samples.filter((s) => s.time >= shot.start && (isLastShot ? s.time <= shot.end : s.time < shot.end));

      if (shotSamples.length === 0) {
        shotTrajectories.push([{ time: shot.start, x: 0.5, y: 0.5 }]);
        continue;
      }

      // Collect all candidate tracks in this shot
      const shotTracks = new Map<string, NormalizedFaceDetection[]>();
      for (const s of shotSamples) {
        for (const f of s.faces) {
          if (f.track_id) {
            const list = shotTracks.get(f.track_id) || [];
            list.push(f);
            shotTracks.set(f.track_id, list);
          }
        }
      }

      // Visual crop-anchor selection. No verified voice-to-face association.
      let shotDominantTrackId = dominantTrackId;
      let midpointPair: [string, string] | null = null;

      if (shotTracks.size > 1) {
        // Filter speech intervals intersecting this shot
        const shotSpeech = speechIntervals.filter((sp) => sp.end >= shot.start && sp.start <= shot.end);
        const { dominantTrackId: shotBestId, score: shotBestScore } = this.selectDominantTrack(
          shotTracks,
          shotSamples.length,
          { speechIntervals: shotSpeech }
        );

        if (shotBestId && shotBestId !== dominantTrackId) {
          // Hysteresis: require >= 18% score advantage to switch away from global dominant
          let currentDominantScore = 0;
          if (dominantTrackId && shotTracks.has(dominantTrackId)) {
            const singleMap = new Map([[dominantTrackId, shotTracks.get(dominantTrackId)!]]);
            currentDominantScore = this.selectDominantTrack(singleMap, shotSamples.length, { speechIntervals: shotSpeech }).score;
          }
          if (shotBestScore >= currentDominantScore * 1.18) {
            shotDominantTrackId = shotBestId;
          }
        }

        // Two-shot tight framing check: if two prominent speakers are close (|x1 - x2| <= 0.32), frame midpoint.
        // Both tracks must be sustained through the shot: a walking single person leaves
        // sparse track fragments that otherwise impersonate a second seated speaker, and
        // the midpoint + union-box then frames a false pair, cutting the real subject.
        // A large close-up face (>=10% of frame) outranks pair framing: when one
        // exists in the shot, two small sustained tracks are typically stable
        // background false positives (a lamp ghost and a shelf object in the ToS
        // scene-3 case, both 100%-present), and their midpoint frames empty set
        // dressing while the real subject sits outside the crop. Without a large
        // face, the pair is usually the actual content (podcast two-shot), so the
        // midpoint check runs as before.
        const PAIR_LARGE_FACE_MIN_AREA = 0.10;
        const shotHasLargeFace = Array.from(shotTracks.values()).some(
          (dets) => dets.reduce((sum, d) => sum + d.width * d.height, 0) / dets.length >= PAIR_LARGE_FACE_MIN_AREA
        );
        const sortedTracks = Array.from(shotTracks.entries()).sort((a, b) => b[1].length - a[1].length);
        const minPairPresence = Math.max(3, Math.ceil(shotSamples.length * 0.35));
        if (!shotHasLargeFace && sortedTracks.length >= 2 && sortedTracks[0][1].length >= minPairPresence && sortedTracks[1][1].length >= minPairPresence) {
          const avgX1 = sortedTracks[0][1].reduce((sum, d) => sum + d.center_x, 0) / sortedTracks[0][1].length;
          const avgX2 = sortedTracks[1][1].reduce((sum, d) => sum + d.center_x, 0) / sortedTracks[1][1].length;
          if (Math.abs(avgX1 - avgX2) <= 0.32) {
            // Midpoint framing to avoid whip-panning between tight two-shot conversationalists
            shotDominantTrackId = '__midpoint__';
            midpointPair = [sortedTracks[0][0], sortedTracks[1][0]];
          }
        }
      } else if (shotTracks.size === 1) {
        const onlyTrackId = Array.from(shotTracks.keys())[0];
        // EXPERIMENTAL (SMART_REFRAME_SHOT_TRACK_GATE=1): a single-track shot
        // adopts that track only if it clears the same minimum-presence bar
        // selectDominantTrack applies to multi-track shots. A lone one-frame
        // detection (e.g. a small low-confidence edge false positive) no
        // longer anchors the whole shot far off-center; the shot eases toward
        // center instead. Default (flag unset): pre-gate behavior unchanged.
        if (process.env.SMART_REFRAME_SHOT_TRACK_GATE === '1') {
          // Presence bar: at least 2 detections AND >= 25% of the shot's
          // samples. A lone first-frame detection (small, low-confidence edge
          // false positive in the Sintel case) cannot anchor the whole shot.
          const minDets = Math.max(2, Math.ceil(shotSamples.length * 0.25));
          const dets = shotTracks.get(onlyTrackId)!;
          shotDominantTrackId = dets.length >= minDets ? onlyTrackId : dominantTrackId;
        } else {
          shotDominantTrackId = onlyTrackId;
        }
      }

      if (process.env.SMART_REFRAME_DEBUG_SHOTS === '1') {
        const dbg = Array.from(shotTracks.entries()).map(([id, dets]) => `${id}:n=${dets.length},cx=${(dets.reduce((s, d) => s + d.center_x, 0) / dets.length).toFixed(3)},area=${(dets.reduce((s, d) => s + d.width * d.height, 0) / dets.length).toFixed(4)}`);
        console.log(`[DBGSHOT] shot ${shot.start}-${shot.end} samples=${shotSamples.length} dominant=${shotDominantTrackId} global=${dominantTrackId} tracks: ${dbg.join(' | ')}`);
      }

      // Build raw trajectory for this shot
      const rawShotTraj: ShotTrajectoryPoint[] = [];
      let lastSeenFace: NormalizedFaceDetection | null = null;
      let lastSeenTime = -1;
      let lastDominantSeenTime = -1;

      // Re-acquisition: a confident face that is not a known other person - its
      // track never shared a sample with the track we are currently following
      // (a seated second person co-occurs with the tracked speaker; the same
      // mover re-detected under a new id after fast motion does not). Used when
      // the near guard has no candidate and during the short-occlusion hold, so
      // a fast-relocating subject (ToS t=4.25-5.0: conf 0.78-0.83 faces at cx
      // 0.64-0.84, areas 0.006-0.008) is picked up instead of the crop drifting
      // on the stale position. Small areas are allowed here because confidence,
      // not size, separates a real distant face from a speck; the near branch
      // keeps the stricter area bar.
      const REACQUIRE_MIN_CONF = 0.75;
      const REACQUIRE_MIN_AREA = 0.005;
      const findReacquisition = (sample: ReframeSample, time: number): NormalizedFaceDetection | null => {
        const cooccurring = new Set<string>();
        if (lastSeenFace?.track_id) {
          const followedId = lastSeenFace.track_id;
          for (const s of shotSamples) {
            if (s.time >= time) break;
            if (s.faces.some((f) => f.track_id === followedId)) {
              for (const f of s.faces) {
                if (f.track_id && f.track_id !== followedId) cooccurring.add(f.track_id);
              }
            }
          }
        }
        // Lookahead confirmation: a real mover persists in position; a one-frame
        // false positive (the ToS t=8.75 ghost lamp, conf 0.80) does not. Require
        // a face near the candidate in the NEXT sample of this shot. At the
        // shot's final sample there is no lookahead, so no re-acquisition - the
        // hold/center-ease stands, which also keeps a cut-boundary sample from
        // anchoring on a pre-cut glimpse of the next scene.
        const nextIdx = shotSamples.findIndex((s) => s.time > time);
        const nextSample = nextIdx >= 0 ? shotSamples[nextIdx] : null;
        if (!nextSample) return null;
        let farAlt: NormalizedFaceDetection | null = null;
        for (const f of sample.faces) {
          if (f.track_id === shotDominantTrackId) continue;
          const conf = Number(f.confidence ?? 0);
          const area = f.width * f.height;
          if (
            conf >= REACQUIRE_MIN_CONF &&
            area >= REACQUIRE_MIN_AREA &&
            f.track_id &&
            !cooccurring.has(f.track_id) &&
            nextSample.faces.some(
              (g) => Math.abs(g.center_x - f.center_x) <= 0.25 && Number(g.confidence ?? 0) >= 0.7
            )
          ) {
            if (!farAlt || conf > Number(farAlt.confidence ?? 0)) farAlt = f;
          }
        }
        return farAlt;
      };

      const weightedCentering = process.env.SMART_REFRAME_WEIGHTED_CENTERING === '1';
      for (const sample of shotSamples) {
        const { time } = sample;
        let targetX: number | null = null;
        let targetY: number | null = null;

        let subjectBox: { x: number; y: number; w: number; h: number } | null = null;

        if (shotDominantTrackId === '__midpoint__') {
          // Only the sustained pair steers the midpoint and its retention box:
          // a stray third detection (false positive or passerby) must not widen
          // the union box and push the real speakers toward the frame edge.
          const pairFaces = midpointPair
            ? sample.faces.filter((f) => f.track_id === midpointPair![0] || f.track_id === midpointPair![1])
            : sample.faces;
          // EXPERIMENTAL (SMART_REFRAME_WEIGHTED_CENTERING=1): weak detections
          // pull the midpoint only weakly away from center. Default: unweighted.
          const weighted = pairFaces.map((f) => {
            const conf = Number(f.confidence ?? 0.5);
            const w = weightedCentering ? Math.min(1, Math.max(0, (conf - 0.68) / 0.2)) : 1;
            return { x: 0.5 + (f.center_x - 0.5) * w, y: 0.38 + (f.center_y - 0.38) * w };
          });
          const validFaceXs = weighted.map((f) => f.x);
          const validFaceYs = weighted.map((f) => f.y);
          if (validFaceXs.length >= 2) {
            targetX = (validFaceXs[0] + validFaceXs[1]) / 2.0;
            targetY = (validFaceYs[0] + validFaceYs[1]) / 2.0;
          } else if (validFaceXs.length === 1) {
            targetX = validFaceXs[0];
            targetY = validFaceYs[0];
          }
          if (pairFaces.length > 0) {
            const minX = Math.min(...pairFaces.map((f) => f.x));
            const minY = Math.min(...pairFaces.map((f) => f.y));
            const maxX = Math.max(...pairFaces.map((f) => f.x + f.width));
            const maxY = Math.max(...pairFaces.map((f) => f.y + f.height));
            subjectBox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
          }
        } else if (shotDominantTrackId) {
          const match = sample.faces.find((f) => f.track_id === shotDominantTrackId);
          if (match) {
            // EXPERIMENTAL (SMART_REFRAME_WEIGHTED_CENTERING=1): confidence-weighted
            // centering - low-confidence detections (Haar false positives on
            // non-face content cluster at ~0.65-0.80) pull the crop only weakly
            // away from frame center; confident detections (~0.88+) steer fully.
            // Weight 0 at 0.68, 1 at 0.88. Default (flag unset): pre-experiment
            // behavior, the detection steers fully and always pins retention.
            const conf = Number(match.confidence ?? 0.5);
            const confWeight = weightedCentering ? Math.min(1, Math.max(0, (conf - 0.68) / 0.2)) : 1;
            targetX = 0.5 + (match.center_x - 0.5) * confWeight;
            targetY = 0.38 + (match.center_y - 0.38) * confWeight;
            lastSeenFace = match;
            lastSeenTime = time;
            lastDominantSeenTime = time;
            subjectBox = confWeight >= 0.5 ? { x: match.x, y: match.y, w: match.width, h: match.height } : null;
          } else if (lastDominantSeenTime === -1 || time - lastDominantSeenTime > 1.0) {
            // Dominant dark > 1s after being seen - OR never seen yet in this
            // shot: follow the strongest other visible face. The never-seen
            // case is a glimpse-dominant (a strong 1-detection fragment late
            // in the shot wins dominance); without this, the crop center-holds
            // while a plainly visible speaker moves (ToS talking-head scene 1).
            // Original rule: follow the strongest other
            // visible face instead of easing to center. Face detectors fragment
            // one person into several track ids when appearance changes fast
            // (walking toward camera, profile turns); the shot-level hysteresis
            // then stays locked on the stale id while the person is plainly
            // visible under another id, and the retention clamp never sees the
            // box. A dark-for-1s dominant yields to a large confident face.
            // Identity guard: the stand-in must be spatially continuous with
            // the last tracked position (same mover re-detected under a new
            // id). A different seated person sits at their own x and must NOT
            // steal the camera when the tracked speaker is briefly occluded.
            const FALLBACK_MAX_JUMP = 0.25;
            let alt: NormalizedFaceDetection | null = null;
            for (const f of sample.faces) {
              if (f.track_id === shotDominantTrackId) continue;
              if (Number(f.confidence ?? 0) < 0.7) continue;
              if (f.width * f.height < 0.02) continue;
              if (lastSeenFace && Math.abs(f.center_x - lastSeenFace.center_x) > FALLBACK_MAX_JUMP) continue;
              if (!alt || f.width * f.height > alt.width * alt.height) alt = f;
            }
            if (!alt) alt = findReacquisition(sample, time);
            if (alt) {
              targetX = alt.center_x;
              targetY = alt.center_y;
              lastSeenFace = alt;
              lastSeenTime = time;
              subjectBox = { x: alt.x, y: alt.y, w: alt.width, h: alt.height };
            }
          }
        }

        // Repeated boxes on both sides of a bounded detector gap can support
        // a framing bridge. Do not turn absence alone into a hold, and do not
        // cross shot boundaries or override an observed target.
        if(process.env.SMART_REFRAME_BRACKETED_GAP_REVIEW==='1'&&targetX===null&&shotDominantTrackId!=='__midpoint__'){
          const bridge=bracketedFaceGap(time,lastSeenTime,lastSeenFace,shotSamples);
          if(bridge){
            rawShotTraj.push({time,x:bridge.x+bridge.w/2,y:bridge.y+bridge.h/2,box:bridge});
            if(sample.faces.length===1){lastSeenFace=sample.faces[0];lastSeenTime=time;}
            continue;
          }
        }
        const fallbackY = lastSeenFace ? lastSeenFace.center_y : 0.38;

        if (targetX !== null) {
          rawShotTraj.push({ time, x: targetX, y: targetY ?? fallbackY, box: subjectBox ?? undefined });
        } else if (lastSeenFace !== null && (time - lastSeenTime) <= 1.0) {
          // Short occlusion (<= 1.0s) within this shot: hold last known position
          // unless a confident non-co-occurring face says the subject relocated
          // (fast stand/move) rather than being occluded.
          const reacq = findReacquisition(sample, time);
          if (reacq) {
            rawShotTraj.push({
              time,
              x: reacq.center_x,
              y: reacq.center_y,
              box: { x: reacq.x, y: reacq.y, w: reacq.width, h: reacq.height },
            });
            lastSeenFace = reacq;
            lastSeenTime = time;
          } else {
            rawShotTraj.push({
              time,
              x: lastSeenFace.center_x,
              y: lastSeenFace.center_y,
              box: { x: lastSeenFace.x, y: lastSeenFace.y, w: lastSeenFace.width, h: lastSeenFace.height },
            });
          }
        } else {
          // Longer occlusion or no face: ease toward center (0.5 for X, 0.38 for eye-level headroom Y)
          const prevX = lastSeenFace ? lastSeenFace.center_x : 0.5;
          const easeFactor = lastSeenTime >= 0 ? Math.min(1.0, (time - lastSeenTime - 1.0) / 1.5) : 1.0;
          const interpolatedX = prevX + (0.5 - prevX) * easeFactor;
          const interpolatedY = fallbackY + (0.38 - fallbackY) * easeFactor;
          rawShotTraj.push({ time, x: interpolatedX, y: interpolatedY });
        }
      }

      if (rawShotTraj.length === 0) {
        shotTrajectories.push([{ time: shot.start, x: 0.5, y: 0.38 }]);
        continue;
      }

      // Smooth trajectory within this shot: Reset EMA state and velocity clamping at cut!
      const smoothedShotTraj: ShotTrajectoryPoint[] = [];
      let currentX = rawShotTraj[0].x;
      let currentY = rawShotTraj[0].y;

      for (let i = 0; i < rawShotTraj.length; i++) {
        const pt = rawShotTraj[i];
        const prevTime = i > 0 ? rawShotTraj[i - 1].time : pt.time;
        const dt = Math.max(0.01, pt.time - prevTime);

        const targetX = pt.x;
        const deltaX = targetX - currentX;

        if (Math.abs(deltaX) > deadZone) {
          const candidateX = currentX + smoothingAlpha * deltaX;
          const maxStep = maxVelocity * dt;
          const clampedDelta = Math.max(-maxStep, Math.min(maxStep, candidateX - currentX));
          currentX = currentX + clampedDelta;
        }

        const targetY = pt.y;
        const deltaY = targetY - currentY;
        if (Math.abs(deltaY) > deadZone) {
          const candidateY = currentY + smoothingAlpha * deltaY;
          const maxStepY = maxVelocity * dt;
          const clampedDeltaY = Math.max(-maxStepY, Math.min(maxStepY, candidateY - currentY));
          currentY = currentY + clampedDeltaY;
        }

        currentX = Math.min(1.0, Math.max(0.0, currentX));
        currentY = Math.min(1.0, Math.max(0.0, currentY));

        // Subject retention: a known subject's bounding box must stay inside
        // the crop window even when genre tuning prefers a steadier camera.
        if (pt.box) {
          currentX = clampCenterForRetention(currentX, pt.box.x, pt.box.w, cropWinHalfW);
          currentY = clampCenterForRetention(currentY, pt.box.y, pt.box.h, cropWinHalfH);
        }

        smoothedShotTraj.push({
          time: pt.time,
          x: Math.round(currentX * 10000) / 10000,
          y: Math.round(currentY * 10000) / 10000,
        });
      }

      shotTrajectories.push(smoothedShotTraj);
    }

    // 4. Assemble keyframes across shots with true instantaneous hard cuts
    const keyframes: ReframeKeyframe[] = [];
    let prevShotLastX: number | null = null;
    let prevShotLastY: number | null = null;

    for (let sIdx = 0; sIdx < shotTrajectories.length; sIdx++) {
      const shotTraj = shotTrajectories[sIdx];
      const shot = shots[sIdx];
      if (shotTraj.length === 0) continue;

      const firstShotX = shotTraj[0].x;
      const firstShotY = shotTraj[0].y;

      if (prevShotLastX !== null && sIdx > 0) {
        const cutTime = shot.start;
        const jumpDelta = Math.max(Math.abs(firstShotX - prevShotLastX), Math.abs(firstShotY - (prevShotLastY ?? firstShotY)));

        if (jumpDelta > 0.04) {
          // Emit hard-cut keyframe pair to switch camera position instantaneously on cut
          keyframes.push({
            time: Number(Math.max(0, cutTime - 0.001).toFixed(3)),
            centerX: prevShotLastX,
            centerY: prevShotLastY ?? 0.38,
          });
          keyframes.push({
            time: Number(cutTime.toFixed(3)),
            centerX: firstShotX,
            centerY: firstShotY,
          });
        } else {
          keyframes.push({
            time: Number(cutTime.toFixed(3)),
            centerX: firstShotX,
            centerY: firstShotY,
          });
        }
      } else if (keyframes.length === 0) {
        keyframes.push({
          time: 0,
          centerX: firstShotX,
          centerY: firstShotY,
        });
      }

      let lastKept = keyframes[keyframes.length - 1];

      for (let i = 1; i < shotTraj.length; i++) {
        const pt = shotTraj[i];
        const deltaX = Math.abs(pt.x - lastKept.centerX);
        const deltaY = Math.abs(pt.y - (lastKept.centerY ?? 0.38));
        const dt = pt.time - lastKept.time;

        if (deltaX >= 0.02 || deltaY >= 0.03 || dt >= 1.0) {
          const kf: ReframeKeyframe = {
            time: pt.time,
            centerX: pt.x,
            centerY: pt.y,
          };
          keyframes.push(kf);
          lastKept = kf;
        }
      }

      prevShotLastX = shotTraj[shotTraj.length - 1].x;
      prevShotLastY = shotTraj[shotTraj.length - 1].y;
    }

    // Ensure last keyframe reaches duration
    if (keyframes.length === 0) {
      keyframes.push({ time: 0, centerX: 0.5, centerY: 0.38 });
    }
    if (keyframes[keyframes.length - 1].time < safeDuration) {
      const finalX = prevShotLastX ?? keyframes[keyframes.length - 1].centerX;
      const finalY = prevShotLastY ?? keyframes[keyframes.length - 1].centerY ?? 0.38;
      keyframes.push({
        time: Math.round(safeDuration * 1000) / 1000,
        centerX: finalX,
        centerY: finalY,
      });
    }

    return keyframes;
  }

  /**
   * Generates a safe server-controlled FFmpeg dynamic crop filter expression.
   * Features:
   * 1. Collinear keyframe pruning (|x - interpolatedX| < 0.005) while strictly preserving hard cuts.
   * 2. Keyframe count capping (<= 45) to prevent FFmpeg libavutil expression stack overflow.
   * 3. Piecewise linear interpolation between keyframes without shell injection risk.
   */
  public static buildSmartCropFilter(
    keyframes: ReframeKeyframe[],
    aspectRatio: ClipAspectRatio = '9:16',
    sourceWidth = 1920,
    sourceHeight = 1080,
    duration = 30.0,
    canvasScale = 1
  ): string {
    if (!keyframes || keyframes.length === 0) {
      return this.buildStaticScaleCrop(aspectRatio, 0.5, 0.5, canvasScale);
    }

    // Filter and sanitize numeric keyframes
    const validKfs = keyframes
      .filter((k) => Number.isFinite(k.time) && Number.isFinite(k.centerX))
      .map((k) => ({
        time: Math.max(0, Number(k.time.toFixed(3))),
        centerX: Math.min(1.0, Math.max(0.0, Number(k.centerX.toFixed(4)))),
        centerY: Math.min(1.0, Math.max(0.0, Number((k.centerY ?? 0.38).toFixed(4)))),
      }))
      .sort((a, b) => a.time - b.time);

    if (validKfs.length === 0) {
      return this.buildStaticScaleCrop(aspectRatio, 0.5, 0.38, canvasScale);
    }

    // If all keyframes are virtually identical (< 0.015), use static crop
    const firstX = validKfs[0].centerX;
    const firstY = validKfs[0].centerY;
    const isStatic = validKfs.every((k) => Math.abs(k.centerX - firstX) < 0.015 && Math.abs(k.centerY - firstY) < 0.02);
    if (isStatic || validKfs.length === 1) {
      return this.buildStaticScaleCrop(aspectRatio, firstX, firstY, canvasScale);
    }

    // 1. Collinear keyframe pruning: remove redundant points on flat/linear segments
    const pruned: Array<{ time: number; centerX: number; centerY: number }> = [];
    for (let i = 0; i < validKfs.length; i++) {
      if (i === 0 || i === validKfs.length - 1) {
        pruned.push(validKfs[i]);
        continue;
      }
      const prev = pruned[pruned.length - 1];
      const curr = validKfs[i];
      const next = validKfs[i + 1];
      const dtPrev = curr.time - prev.time;
      const dtNext = next.time - curr.time;

      // Strictly preserve hard cuts (dt <= 0.02)
      if (dtPrev <= 0.02 || dtNext <= 0.02) {
        pruned.push(curr);
        continue;
      }

      // Check collinearity
      const totalDt = next.time - prev.time;
      if (totalDt > 0.001) {
        const expectedX = prev.centerX + (next.centerX - prev.centerX) * ((curr.time - prev.time) / totalDt);
        const expectedY = prev.centerY + (next.centerY - prev.centerY) * ((curr.time - prev.time) / totalDt);
        if (Math.abs(curr.centerX - expectedX) < 0.005 && Math.abs(curr.centerY - expectedY) < 0.008) {
          // Collinear point, prune
          continue;
        }
      }
      pruned.push(curr);
    }

    // 2. Safe FFmpeg Expression Cap: limit to <= 45 keyframes to avoid expression stack limits
    let finalKfs = pruned;
    if (finalKfs.length > 45) {
      const capped: Array<{ time: number; centerX: number; centerY: number }> = [];
      const step = Math.ceil(finalKfs.length / 40);
      for (let i = 0; i < finalKfs.length; i++) {
        const isCut = (i > 0 && Math.abs(finalKfs[i].time - finalKfs[i - 1].time) <= 0.02) ||
                      (i < finalKfs.length - 1 && Math.abs(finalKfs[i + 1].time - finalKfs[i].time) <= 0.02);
        if (i === 0 || i === finalKfs.length - 1 || isCut || i % step === 0) {
          capped.push(finalKfs[i]);
        }
      }
      finalKfs = capped;
    }

    // Build piecewise linear interpolation expression for X:
    // if(lte(t, t1), x0 + (x1-x0)*(t-t0)/(t1-t0), if(lte(t, t2), ... , x_last))
    let expr = finalKfs[finalKfs.length - 1].centerX.toFixed(4);

    for (let i = finalKfs.length - 2; i >= 0; i--) {
      const k0 = finalKfs[i];
      const k1 = finalKfs[i + 1];
      const dt = Math.max(0.001, k1.time - k0.time);
      const dx = k1.centerX - k0.centerX;
      const t0 = k0.time.toFixed(3);
      const t1 = k1.time.toFixed(3);
      const segment = `${k0.centerX.toFixed(4)}+(${dx.toFixed(4)})*(t-${t0})/${dt.toFixed(3)}`;
      expr = `if(lte(t\\,${t1})\\,${segment}\\,${expr})`;
    }

    // Build vertical expression for Y (targeting ~0.38 eye headroom)
    let yExpr = finalKfs[finalKfs.length - 1].centerY.toFixed(4);
    const isYStatic = finalKfs.every((k) => Math.abs(k.centerY - firstY) < 0.02);
    if (!isYStatic) {
      for (let i = finalKfs.length - 2; i >= 0; i--) {
        const k0 = finalKfs[i];
        const k1 = finalKfs[i + 1];
        const dt = Math.max(0.001, k1.time - k0.time);
        const dy = k1.centerY - k0.centerY;
        const t0 = k0.time.toFixed(3);
        const t1 = k1.time.toFixed(3);
        const segment = `${k0.centerY.toFixed(4)}+(${dy.toFixed(4)})*(t-${t0})/${dt.toFixed(3)}`;
        yExpr = `if(lte(t\\,${t1})\\,${segment}\\,${yExpr})`;
      }
    }

    const clampedExpr = `min(max(${expr}\\,0)\\,1)`;
    const centeredCropExpr = `min(max(in_w*${clampedExpr}-out_w/2\\,0)\\,in_w-out_w)`;
    const clampedYExpr = `min(max(${yExpr}\\,0)\\,1)`;
    const verticalCropExpr = `(in_h-out_h)*${clampedYExpr}`;

    const { width: cw, height: ch } = canvasDims(aspectRatio, canvasScale);
    return `scale=${cw}:${ch}:force_original_aspect_ratio=increase,crop=${cw}:${ch}:'${centeredCropExpr}':${verticalCropExpr}`;
  }

  private static buildStaticScaleCrop(aspectRatio: ClipAspectRatio, fx: number, fy: number, canvasScale = 1): string {
    const clampedFx = Math.min(1.0, Math.max(0.0, fx));
    const clampedFy = Math.min(1.0, Math.max(0.0, fy));
    const { width: cw, height: ch } = canvasDims(aspectRatio, canvasScale);
    const base = `scale=${cw}:${ch}:force_original_aspect_ratio=increase,crop=${cw}:${ch}`;
    if (clampedFx === 0.5 && clampedFy === 0.5) return base;
    return `${base}:max(0\\,min(in_w-out_w\\,in_w*${clampedFx}-out_w/2)):(in_h-out_h)*${clampedFy}`;
  }

  /**
   * Finds a persistent, spatially static face track - the geometric signature of a
   * burned-in facecam - and returns its median box in normalized coords, or null.
   * Geometry only: callers decide layout; this never implies content intent.
   */
  public static findStaticFacecamBox(
    samples: ReframeSample[],
    minPresence = 0.25,
    maxStddev = 0.03,
  ): { x: number; y: number; w: number; h: number } | null {
    return this.findStaticFacecamTrack(samples, minPresence, maxStddev)?.box ?? null;
  }

  /**
   * Resolves the effective facecam box for a screencast render. The user's
   * explicit choice always wins over the analysis-time static-geometry
   * suggestion: a present box is used as-is; an explicit null is an opt-out
   * (no fallback, legacy center-crop inset); only an absent key falls back
   * to the suggestion. Undefined suggestion = no box.
   */
  public static resolveFacecamBox(
    screencastConfig: { facecamBox?: { x: number; y: number; w: number; h: number } | null } | undefined | null,
    trackMetadata: Record<string, any> | undefined | null,
  ): { x: number; y: number; w: number; h: number } | undefined {
    if (screencastConfig && Object.prototype.hasOwnProperty.call(screencastConfig, 'facecamBox')) {
      return screencastConfig.facecamBox ?? undefined; // object -> use; null -> explicit opt-out
    }
    const suggestion = trackMetadata?.facecam_box;
    if (
      suggestion &&
      typeof suggestion.x === 'number' && typeof suggestion.y === 'number' &&
      typeof suggestion.w === 'number' && typeof suggestion.h === 'number'
    ) {
      return suggestion;
    }
    return undefined;
  }

  /**
   * Same static-geometry scan, but also returns the matching track_id so the
   * analysis path can exclude that track from dominant-subject selection and
   * persist the box as a user-correctable suggestion. The box is a geometric
   * suggestion only - persistence and stillness do not prove facecam intent.
   */
  public static findStaticFacecamTrack(
    samples: ReframeSample[],
    minPresence = 0.25,
    maxStddev = 0.03,
  ): { trackId: string; box: { x: number; y: number; w: number; h: number } } | null {
    // Stillness does not distinguish a tiny distant person or poster from a
    // camera inset. Crowds cannot supply a reliable single-facecam signal.
    if (process.env.SMART_REFRAME_CONTENT_AWARE === '1' && (this.isCrowdScene(samples) || this.determineOptimalLayoutMode(samples).layoutMode === 'split')) return null;
    const byTrack = new Map<string, Array<{ x: number; y: number; w: number; h: number }>>();
    for (const s of samples) {
      for (const f of s.faces || []) {
        if (!f.track_id || (process.env.SMART_REFRAME_CONTENT_AWARE === '1' && (!Number.isFinite(f.width*f.height) || f.width*f.height < 0.001))) continue;
        const arr = byTrack.get(f.track_id) || [];
        arr.push({ x: Number(f.x), y: Number(f.y), w: Number(f.width), h: Number(f.height) });
        byTrack.set(f.track_id, arr);
      }
    }
    let bestTrackId: string | null = null;
    let best: { x: number; y: number; w: number; h: number } | null = null;
    let bestStd = Infinity;
    for (const [trackId, boxes] of byTrack.entries()) {
      if (boxes.length < Math.max(3, samples.length * minPresence)) continue;
      const cx = boxes.map((b) => b.x + b.w / 2);
      const cy = boxes.map((b) => b.y + b.h / 2);
      const mean = (a: number[]) => a.reduce((p, c) => p + c, 0) / a.length;
      const std = (a: number[]) => Math.sqrt(mean(a.map((v) => (v - mean(a)) ** 2)));
      const s = Math.max(std(cx), std(cy));
      if (s < maxStddev && s < bestStd) {
        const sorted = (a: number[]) => [...a].sort((p, c) => p - c)[Math.floor(a.length / 2)];
        bestStd = s;
        bestTrackId = trackId;
        best = { x: sorted(boxes.map((b) => b.x)), y: sorted(boxes.map((b) => b.y)), w: sorted(boxes.map((b) => b.w)), h: sorted(boxes.map((b) => b.h)) };
      }
    }
    return bestTrackId && best ? { trackId: bestTrackId, box: best } : null;
  }

  /**
   * Generates FFmpeg filter complex expressions for Screencast & Camera Inset layouts:
   * 1. 'split_stacked': Screen on top (e.g. 60%), speaker camera on bottom (40%)
   * 2. 'circular_inset': Full screen with circular speaker bubble in a safe corner
   * 3. 'rounded_card_inset': Full screen with camera in a rounded rectangle card
   */
  public static buildScreencastFilter(options: {
    mode: 'split_stacked' | 'circular_inset' | 'rounded_card_inset';
    insetPosition?: 'bottom_right' | 'bottom_left' | 'top_right' | 'top_left';
    insetDiameter?: number;
    borderWidth?: number;
    borderColor?: string;
    screenRatio?: number;
    canvasWidth?: number;
    canvasHeight?: number;
    /**
     * Main-content background: 'black' keeps the legacy letterbox pad;
     * 'blur' fills the canvas with a blurred cover of the source and fits the
     * source over it, removing empty black regions on landscape content.
     * Omit = 'black' (legacy, byte-identical output).
     */
    background?: 'black' | 'blur';
    /**
     * Optional facecam region in normalized source coords (0-1). For single-input
     * recordings with the camera BURNED INTO the frame (typical gameplay captures),
     * the inset/card branch crops this region instead of center-cropping the full
     * frame. Geometry only - the layout choice itself stays user-correctable via
     * CropConfig; omitting it preserves the legacy full-frame inset behavior.
     */
    facecamBox?: { x: number; y: number; w: number; h: number };
    /** Chain-safe embedding: see buildSplitPodcastFilter. */
    tag?: string;
  }): string {
    const {
      mode,
      insetPosition = 'bottom_right',
      insetDiameter: insetDiameterDesign = 360,
      screenRatio = 0.60,
      canvasWidth = 1080,
      canvasHeight = 1920,
      background = 'black',
      facecamBox,
      tag,
    } = options;
    const dsS = canvasWidth / 1080;
    const insetDiameter = Math.round(insetDiameterDesign * dsS);
    // Chain-safe mode: no [0:v] prefix, no [out] suffix, tag-unique labels.
    const L = (l: string): string => (tag ? `${tag}${l}` : l);
    const inPad = tag ? '' : '[0:v]';
    const outPad = (l: string): string => (tag ? '' : `[${l}]`);

    // Main-content stage: legacy letterbox (black pad) or blurred cover fill.
    const mainStage = (mainLabel: string, outLabel: string): string => {
      if (background === 'blur') {
        return `[${L(mainLabel)}]split=2[${L('bgs')}][${L('fgs')}];` +
          `[${L('bgs')}]scale=${canvasWidth}:${canvasHeight}:force_original_aspect_ratio=increase,crop=${canvasWidth}:${canvasHeight},gblur=sigma=${Math.round(40 * dsS)}[${L('bgb')}];` +
          `[${L('fgs')}]scale=${canvasWidth}:-2:force_original_aspect_ratio=decrease[${L('fgf')}];` +
          `[${L('bgb')}][${L('fgf')}]overlay=(W-w)/2:(H-h)/2[${L(outLabel)}]`;
      }
      return `[${L(mainLabel)}]scale=${canvasWidth}:${canvasHeight}:force_original_aspect_ratio=decrease,pad=${canvasWidth}:${canvasHeight}:(ow-iw)/2:(oh-ih)/2:color=black[${L(outLabel)}]`;
    };

    // Inset source branch: crop the burned-in facecam region when provided,
    // else keep the legacy center-crop of the whole frame.
    const camSrc = (targetW: number, targetH: number): string => {
      if (facecamBox) {
        const fx = Math.min(0.98, Math.max(0, facecamBox.x));
        const fy = Math.min(0.98, Math.max(0, facecamBox.y));
        const fw = Math.min(1 - fx, Math.max(0.01, facecamBox.w));
        const fh = Math.min(1 - fy, Math.max(0.01, facecamBox.h));
        // Asymmetric headroom around the detected face box: more above the
        // forehead, less at the sides/chin, so the inset stays tight on the
        // face instead of filling with gameplay/background edges.
        const padX = 0.12;
        const padTop = 0.16;
        const padBottom = 0.12;
        const left = Math.max(0, fx - fw * padX);
        const right = Math.min(1, fx + fw * (1 + padX));
        const top = Math.max(0, fy - fh * padTop);
        const bottom = Math.min(1, fy + fh * (1 + padBottom));
        const cx = (left + right) / 2;
        const cy = (top + bottom) / 2;
        let pw = right - left;
        let ph = bottom - top;
        const targetAspect = targetW / targetH;
        if (pw / ph > targetAspect) { ph = pw / targetAspect; } else { pw = ph * targetAspect; }
        pw = Math.min(1, pw); ph = Math.min(1, ph);
        const px = Math.min(1 - pw, Math.max(0, cx - pw / 2));
        const py = Math.min(1 - ph, Math.max(0, cy - ph / 2));
        return `crop=w='in_w*${pw.toFixed(4)}':h='in_h*${ph.toFixed(4)}':x='in_w*${px.toFixed(4)}':y='in_h*${py.toFixed(4)}',scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,crop=${targetW}:${targetH}`;
      }
      return `scale=${targetW}:${targetH}:force_original_aspect_ratio=increase,crop=${targetW}:${targetH}`;
    };

    if (mode === 'split_stacked') {
      const topHeight = Math.round(canvasHeight * Math.max(0.3, Math.min(0.8, screenRatio)));
      const bottomHeight = canvasHeight - topHeight;
      return `${inPad}split=2[${L('scr')}][${L('spk')}];[${L('scr')}]scale=${canvasWidth}:${topHeight}:force_original_aspect_ratio=decrease,pad=${canvasWidth}:${topHeight}:(ow-iw)/2:(oh-ih)/2:color=black[${L('v_top')}];[${L('spk')}]${camSrc(canvasWidth, bottomHeight)}[${L('v_bot')}];[${L('v_top')}][${L('v_bot')}]vstack${outPad('out')}`;
    }

    // Circular or card inset position calculations
    const marginX = Math.round(40 * dsS);
    const marginY = Math.round(180 * dsS); // Safe zone above TikTok/Reels bottom action buttons
    let posX = canvasWidth - insetDiameter - marginX;
    let posY = canvasHeight - insetDiameter - marginY;

    if (insetPosition === 'bottom_left') {
      posX = marginX;
      posY = canvasHeight - insetDiameter - marginY;
    } else if (insetPosition === 'top_right') {
      posX = canvasWidth - insetDiameter - marginX;
      posY = marginY;
    } else if (insetPosition === 'top_left') {
      posX = marginX;
      posY = marginY;
    }

    if (mode === 'circular_inset') {
      const radius = Math.round(insetDiameter / 2);
      return `${inPad}split=2[${L('main')}][${L('cam')}];${mainStage('main', 'bg')};[${L('cam')}]${camSrc(insetDiameter, insetDiameter)},format=yuva420p,geq=lum='p(X,Y)':a='if(lte((X-${radius})*(X-${radius})+(Y-${radius})*(Y-${radius}),${radius}*${radius}),255,0)'[${L('cam_circle')}];[${L('bg')}][${L('cam_circle')}]overlay=x=${posX}:y=${posY}${outPad('out')}`;
    }

    // rounded_card_inset
    const cardWidth = Math.round(insetDiameter * 1.15);
    const cardHeight = Math.round(insetDiameter * 0.85);
    const cardX = insetPosition.endsWith('right') ? canvasWidth - cardWidth - marginX : marginX;
    const cardY = insetPosition.startsWith('bottom') ? canvasHeight - cardHeight - marginY : marginY;
    const radius = Math.round(Math.min(cardWidth, cardHeight) * 0.08);
    // Rounded alpha, not merely a rectangular crop with a rounded name.
    const cornerDistance = `(max(abs(X-${cardWidth}/2)-(${cardWidth}/2-${radius}),0))^2+(max(abs(Y-${cardHeight}/2)-(${cardHeight}/2-${radius}),0))^2`;
    return `${inPad}split=2[${L('main')}][${L('cam')}];${mainStage('main', 'bg')};[${L('cam')}]${camSrc(cardWidth, cardHeight)},format=yuva420p,geq=lum='p(X,Y)':a='if(lte(${cornerDistance},${radius}*${radius}),255,0)'[${L('card')}];[${L('bg')}][${L('card')}]overlay=x=${cardX}:y=${cardY}${outPad('out')}`;
  }

  /**
   * Per-speaker framing geometry for the dual-speaker split layout, derived
   * from the reframe track's raw per-face samples. Returns null when fewer
   * than two usable subjects exist - callers then use the legacy anchor-only
   * split behavior unchanged.
   *
   * Rule (qualified visually against manual filter renders, Nov 2026): each
   * panel crops a window as wide as the distance between the two subject
   * centers (clamped to 20%-50% of source width), centered on the speaker's
   * measured face position. The legacy rule kept the full source height in
   * every panel, leaving both speakers visible in each half.
   */
  public static computeSplitSpeakerGeometry(options: {
    rawSamples?: Array<{ faces?: Array<{ center_x?: number; center_y?: number; track_id?: string }> }> | null;
    sourceWidth: number;
    sourceHeight: number;
    speaker1X?: number;
    speaker2X?: number;
  }): {
    speaker1: { x: number; y: number; windowW: number };
    speaker2: { x: number; y: number; windowW: number };
  } | null {
    const { rawSamples, sourceWidth, sourceHeight, speaker1X, speaker2X } = options;
    if (!Array.isArray(rawSamples) || rawSamples.length === 0) return null;
    if (!Number.isFinite(sourceWidth) || sourceWidth <= 0 || !Number.isFinite(sourceHeight) || sourceHeight <= 0) return null;

    const byTrack = new Map<string, { sx: number; sy: number; n: number }>();
    for (const sample of rawSamples) {
      for (const face of sample?.faces || []) {
        const tid = face?.track_id;
        if (!tid || !Number.isFinite(face?.center_x) || !Number.isFinite(face?.center_y)) continue;
        const acc = byTrack.get(tid) || { sx: 0, sy: 0, n: 0 };
        acc.sx += Number(face.center_x);
        acc.sy += Number(face.center_y);
        acc.n += 1;
        byTrack.set(tid, acc);
      }
    }
    // A subject needs enough detections to trust its mean position.
    const subjects = [...byTrack.values()]
      .filter((a) => a.n >= 3)
      .sort((a, b) => b.n - a.n)
      .slice(0, 2)
      .map((a) => ({ cx: a.sx / a.n, cy: a.sy / a.n }));
    if (subjects.length < 2) return null;

    const clamp01 = (v: number) => Math.min(0.9, Math.max(0.1, v));
    const anchor1 = Number.isFinite(speaker1X) ? clamp01(Number(speaker1X)) : 0.25;
    const first =
      Math.abs(subjects[0].cx - anchor1) <= Math.abs(subjects[1].cx - anchor1) ? subjects[0] : subjects[1];
    const second = first === subjects[0] ? subjects[1] : subjects[0];

    // Window ~1.7x the subject separation: wide enough that each speaker sits
    // in frame with visible breathing room (user feedback: separation-width
    // windows looked over-zoomed), still narrow enough that the other
    // speaker's face stays out of the crop. Clamped so near-overlapping faces
    // do not over-zoom and distant faces still get a tighter frame than the
    // legacy full-height window.
    const minDistPx = Math.abs(first.cx - second.cx) * sourceWidth;
    const windowW = Math.min(0.62, Math.max(0.28, (minDistPx / sourceWidth) * 1.7));

    const userX = (v: number | undefined, measured: number) =>
      Number.isFinite(v) ? clamp01(Number(v)) : clamp01(measured);
    const x1 = userX(speaker1X, first.cx);
    const x2 = userX(speaker2X, second.cx);
    // Partition guard: a speaker's window may not cross the midpoint between
    // the two anchors. Without it, wide windows on side-by-side sources
    // (split-screen interviews) bleed the other speaker's shoulder/strip
    // into this speaker's panel. Shrinks the window toward the anchor instead
    // of shifting the anchor, keeping each speaker centered in their panel.
    const mid = (x1 + x2) / 2;
    const w1 = Math.max(0.2, Math.min(windowW, 2 * (mid - x1)));
    const w2 = Math.max(0.2, Math.min(windowW, 2 * (x2 - mid)));
    return {
      speaker1: { x: x1, y: clamp01(first.cy), windowW: w1 },
      speaker2: { x: x2, y: clamp01(second.cy), windowW: w2 },
    };
  }

  /**
   * Group framing for single-view: when a clip has several people on screen
   * together, tight single-subject tracking cuts people at the edges (user
   * feedback). This derives ONE window that covers the whole group: per
   * sample, the midpoint and span of every detected face; the window width
   * covers the widest arrangement with margin, while the center keyframes
   * follow the group midpoint over time. Returns null without usable faces
   * so callers keep the existing tight-track behavior.
   */
  /** Tight-track confidence floor: below this dominant-track score a tight
   * track is confidently wrong more often than right; both render paths and
   * the preview degrade to the blurred layout instead. Conservative, based on
   * observed clips (bad: 0.241; good: 0.452, 0.582). */
  /** Explicit Auto choices may use existing measured pair/body geometry even
   * when experimental composition is off. Never upgrade legacy/user ownership,
   * stale/unbound evidence, or partially eligible clips by inference. */
  public static explicitAutoLayoutPlan(track:any,cropConfig:any,duration:number,outputAspect?:string):ReturnType<typeof SmartReframeService.computeShotComposition>|undefined {
    const gaming=normalGamingScenePlan(track,cropConfig,duration,outputAspect);
    if(gaming)return gaming;
    const persisted=readAutomaticScenePlan(track,cropConfig,duration);
    if(persisted)return boundCutLocalRecoveryPlan(persisted as ReturnType<typeof SmartReframeService.computeShotComposition>,track.cutLocalRecoveryEligible===true)!;
    return boundCutLocalRecoveryPlan(balanceExistingSplitPlan(this.computeNormalAutoLayoutPlan(track,cropConfig,duration,outputAspect),outputAspect==='9:16'&&cropConfig?.layout_mode_source==='auto'?track.raw_samples:[],track.source_width,track.source_height,track.metadata?.protected_content_regions),track.cutLocalRecoveryEligible===true) as ReturnType<typeof SmartReframeService.computeShotComposition>|undefined;
  }

  private static verifiedGamingReviewPlan(track:any,crop:any,duration:number,aspect?:string):ReturnType<typeof SmartReframeService.computeShotComposition>|undefined {
    const m=track?.metadata,e=m?.automatic_gaming_evidence;
    if(aspect!=='9:16'||crop?.mode!=='smart'||crop.layout_mode_source!=='auto'||track?.status!=='ready'||track.isStale||track.sourceObjectVerified!==true||m?.shot_composition_candidate===true||m?.automatic_gaming_review_enabled!==true||!Array.isArray(m.scene_cuts)||m.scene_cuts.length||!e||!/^[a-f0-9]{64}$/.test(m.analyzed_source_sha256||'')||e.sourceSha256!==m.analyzed_source_sha256||e.sourceWidth!==track.source_width||e.sourceHeight!==track.source_height||m.analyzed_source_start!==0||!Number.isFinite(m.analyzed_source_end)||Math.abs(m.analyzed_source_end-duration)>.001||Math.abs(e.durationSeconds-duration)>.05||(crop.layoutPolicy&&(!Array.isArray(crop.layoutPolicy.allowed)||!crop.layoutPolicy.allowed.includes('split')))||['screen_content','action_context','scene_context'].includes(m.content_framing_decision?.policy)||m.content_framing_decision?.evidence?.possibleEmbeddedCamera===true||!proposeAutomaticGamingPanels(e))return;
    // Specific protected content must fit entirely in the actual game panel,
    // not merely overlap a camera panel or its blurred background.
    if(!Array.isArray(m.protected_content_regions))return;
    const candidate=proposeAutomaticGamingPanels(e)!;
    const canvases=[canvasDims('9:16',1/3),...RENDER_RESOLUTIONS.map(res=>canvasForResolution('9:16',res))];
    const views=canvases.map(({width,height})=>materializePanels(candidate.panels,track.source_width,track.source_height,width,height)?.panels[1]?.view);
    if(views.some(v=>!v))return;
    for(const r of m.protected_content_regions){
      if(!r||![r.x,r.y,r.width,r.height,r.start,r.end,r.confidence].every(Number.isFinite)||r.x<0||r.y<0||r.width<=0||r.height<=0||r.x+r.width>1||r.y+r.height>1||r.start<0||r.end<=r.start||r.end>duration+.001||r.confidence<0||r.confidence>1)return;
      const x=r.x*track.source_width,y=r.y*track.source_height,xx=(r.x+r.width)*track.source_width,yy=(r.y+r.height)*track.source_height;
      // Two source pixels account for integer crop-edge uncertainty. Readability
      // and unseen HUD remain unqualified even when the measured box survives.
      if(views.some(view=>!view||x<view.x+2||y<view.y+2||xx>view.x+view.w-2||yy>view.y+view.h-2))return;
    }
    const plan=this.computeShotComposition({rawSamples:track.raw_samples,sceneCuts:m.scene_cuts,duration,sourceWidth:track.source_width,sourceHeight:track.source_height,automaticGamingReview:e,layoutPolicy:crop.layoutPolicy});
    return plan.some(s=>s.split?.focusPanels?.layout==='gameplay')?plan:undefined;
  }

  private static computeNormalAutoLayoutPlan(track:any,cropConfig:any,duration:number,outputAspect?:string):ReturnType<typeof SmartReframeService.computeShotComposition>|undefined {
    // Explicit local candidate only. Normal Auto and manual layouts do not
    // consume ambiguous inset evidence or infer an editorial source role.
    if(track?.metadata?.embedded_camera_panel_review_enabled===true&&cropConfig?.layout_mode_source==='auto'&&track.status==='ready'&&!track.isStale&&track.sourceObjectVerified===true&&!(track.metadata.scene_cuts||[]).length&&(!cropConfig.layoutPolicy||cropConfig.layoutPolicy.allowed.includes('split'))){
      const m=track.metadata;
      const candidate=embeddedCameraPanelReview({receipt:m.embedded_camera_panel_review,sha256:m.analyzed_source_sha256,sourceStart:m.analyzed_source_start,sourceEnd:m.analyzed_source_end,sourceWidth:track.source_width,sourceHeight:track.source_height});
      if(candidate&&Math.abs(duration-(m.analyzed_source_end-m.analyzed_source_start))<=.001)return [{start:0,end:duration,kind:'group',windowW:1,windowH:1,keyframes:[{time:0,centerX:.5,centerY:.5}],split:{speaker1X:.25,speaker2X:.75,dividerX:.5,focusPanels:compactEmbeddedReviewPanels(candidate.panels,track.raw_samples,track.source_width,track.source_height)||candidate.panels},contextStatus:'unresolved-review-required',uncertainty:candidate.limitations.join(' ')+' Explicit compact review can crop unmeasured side content; observed face boxes are not complete body, action or HUD evidence.'}];
    }
    const embeddedSplitVeto=embeddedSourceSplitVeto(track,cropConfig,duration);
    if(embeddedSplitVeto)return embeddedSplitVeto;
    const gamingReview=this.verifiedGamingReviewPlan(track,cropConfig,duration,outputAspect);
    if(gamingReview)return gamingReview;
    const unsupportedSplit=automaticSplitReviewPlan(track,cropConfig,duration);
    if(unsupportedSplit){
      // Rejecting a clip-wide pair is not evidence that every measured shot
      // requires the same source-aspect strip. Reuse the existing conservative
      // single-view planner only for current source-bound, cut-local evidence.
      // It may retain full Fit per shot. Never infer new cuts or join tracks across cuts.
      const m=track.metadata, cuts=m?.scene_cuts, samples=track.raw_samples;
      const bound=track.status==='ready'&&!track.isStale&&track.sourceObjectVerified===true&&
        /^[a-f0-9]{64}$/.test(m?.analyzed_source_sha256||'')&&
        [m?.analyzed_source_start,m?.analyzed_source_end,track.source_width,track.source_height].every(Number.isFinite)&&
        m.analyzed_source_start>=0&&Math.abs(m.analyzed_source_end-m.analyzed_source_start-duration)<.001&&
        track.source_width>0&&track.source_height>0;
      const validCuts=Array.isArray(cuts)&&cuts.length>0&&cuts.length<=80&&
        cuts.every((t:number,i:number)=>Number.isFinite(t)&&t>0&&t<duration&&(i===0||t>cuts[i-1]));
      const validSamples=Array.isArray(samples)&&samples.length>=6&&samples.every((s:any,i:number)=>
        Number.isFinite(s.time)&&s.time>=0&&s.time<duration&&Array.isArray(s.faces)&&
        (i===0||s.time>samples[i-1].time));
      // Burned-in source subtitles may be cropped by automatic framing.
      // Their presence or an unavailable OCR pass is not a reason to force
      // every unrelated shot into one source-aspect strip. Keep supplied
      // measured regions and all existing shot-local face/context protections.
      if(bound&&validCuts&&validSamples&&(!cropConfig.layoutPolicy||cropConfig.layoutPolicy.allowed.includes('fit'))){
        const options:ShotCompositionOptions={rawSamples:samples,sceneCuts:cuts,duration,
          sourceWidth:track.source_width,sourceHeight:track.source_height,windowScope:'shot',
          automaticFitAspect:'4:3',allowConversationSplit:false,protectedContentRegions:m.protected_content_regions,
          layoutPolicy:cropConfig.layoutPolicy};
        const baseline=this.computeShotComposition(options).map(shot=>({...shot,
          contextStatus:'unresolved-review-required' as const,
          uncertainty:(shot.uncertainty||'Measured shot-local single view.')+' Clip-wide Split rejected; source text, missed objects and between-sample motion still require review.'}));
        // Recover only existing measured shot geometry, never the clip-wide pair.
        // Faces/bodies are not a human/animation classifier. Known context vetoes
        // stay final; unavailable person detection keeps the prior Fit baseline.
        const context=m.content_framing_decision;
        if(outputAspect==='9:16'&&cropConfig.layout_mode_source==='auto'&&
           (!cropConfig.mode||cropConfig.mode==='smart')&&
           m.person_detector==='nanodet-2022nov-sha256-4b82da9944b88577175ee23a459dce2e26e6e4be573def65b1055dc2d9720186'&&
           !['screen_content','action_context','scene_context'].includes(context?.policy)&&
           context?.evidence?.possibleEmbeddedCamera!==true&&
           !m.shot_composition_candidate&&!m.participant_panels_review&&!m.participant_manual_review&&
           !m.embedded_camera_panel_review_enabled&&!m.automatic_gaming_review_enabled){
          const candidate=this.computeShotComposition({...options,allowConversationSplit:true,splitHandSafetyReview:true,pairPaddingSeparation:Array.isArray(m.scene_cut_evidence)&&cuts.every((cut:number)=>m.scene_cut_evidence.some((e:any)=>e.refined===true&&Number.isFinite(e.time)&&Math.abs(e.time-cut)<.001))});
          return recoverCutLocalSplits(baseline,candidate,cropConfig.layoutPolicy);
        }
        return baseline;
      }
      return unsupportedSplit;
    }
    if(cropConfig?.layout_mode_source!=='auto'||track?.status!=='ready'||track.isStale||track.sourceObjectVerified===false||
       track.metadata?.shot_composition_candidate===true||!track.metadata?.analyzed_source_sha256||
       !(duration>0)||!track.raw_samples?.length||
       (cropConfig.layoutPolicy&&!cropConfig.layoutPolicy.allowed.some((x:string)=>x==='fit'||x==='split'||x==='fill'))||
       ['screen_content','action_context','scene_context'].includes(track.metadata?.content_framing_decision?.policy)||
       track.metadata?.content_framing_decision?.evidence?.possibleEmbeddedCamera===true)return undefined;
    // Reuse independently repeated non-person constraints as well as explicit
    // regions. A body anchor cannot erase measured side objects from the plan.
    const bodyRegions=(samples:ReframeSample[],start:number,end:number)=>[
      ...(track.metadata.protected_content_regions||[]),
      ...persistentObjectRegions(samples).map(r=>({...r,start,end}))
    ];
    // A face does not invalidate independently measured single-body geometry.
    // Require one repeated face/body association when faces are present, then
    // apply the same full-height, all-sample containment checks as body-only Auto.
    const singleBodyPortrait=(samples:ReframeSample[],start:number,end:number)=>{
      const faces=samples.flatMap(s=>s.faces||[]);
      if(faces.length){
        const ids=[...new Set(faces.map(f=>f.track_id).filter((id):id is string=>!!id))];
        if(ids.length!==1||faces.some(f=>!f.track_id)||!associatedBodyEnvelope(samples,ids))return null;
      }
      return movingBodyPortraitProposal(samples,start,end,track.source_width,track.source_height,bodyRegions(samples,start,end));
    };
    const plan=this.computeShotComposition({rawSamples:track.raw_samples,sceneCuts:track.metadata.scene_cuts,duration,
      sourceWidth:track.source_width,sourceHeight:track.source_height,windowScope:'shot',allowConversationSplit:true,
      protectedContentRegions:track.metadata.protected_content_regions,splitHandSafetyReview:true});
    // A clip-wide face center cannot represent unrelated shots. On measured
    // cuts, use review Fit locally unless that individual shot has the already
    // eligible split geometry. Never carry a confident crop across a cut.
    if((track.metadata.scene_cuts||[]).length&&(!cropConfig.layoutPolicy||cropConfig.layoutPolicy.allowed.includes('fit'))){
      return presentFit43(plan.map(s=>{
        if(s.split&&(!cropConfig.layoutPolicy||cropConfig.layoutPolicy.allowed.includes('split')))return s;
        // Reuse only this shot's complete face-less single-body evidence.
        // A body in an earlier scene is never an anchor for a later scene.
        const local=track.raw_samples.filter((sample:any)=>sample.time>=s.start&&sample.time<s.end);
        const body=(!cropConfig.layoutPolicy||cropConfig.layoutPolicy.allowed.includes('fill'))&&local.length&&local.every((sample:any)=>sample.faces?.length===0)
          ? movingBodyPortraitProposal(local,s.start,s.end,track.source_width,track.source_height,bodyRegions(local,s.start,s.end)) : null;
        if(body)return body;
        // The planner may already have proved that a narrower presentation
        // loses supplied or repeatedly measured context. Do not erase that
        // machine-readable decision by rebuilding a generic centered Fit.
        if(s.kind==='fit'&&s.presentationProtection?.preserveWindow)return s;
        return {
          start:s.start,end:s.end,kind:'fit' as const,windowW:1,windowH:1,keyframes:[{time:s.start,centerX:.5,centerY:.5}],
          contextStatus:'unresolved-review-required' as const,uncertainty:'Scene-local Fit: unrelated shots cannot share one face crop. Review side context before sharing.'
        };
      }),track.source_width,track.source_height).map(shot =>
        'presentationProtection' in shot && shot.presentationProtection?.preserveWindow ? shot :
          anchorFitToMeasuredFaces([shot],track.raw_samples,track.source_width,track.source_height,true)[0]);
    }
    // Measured context is a constraint on ordinary Auto too, not only on
    // experimental composition. Do not discard the planner's protected Fit
    // and fall back to a generic 4:3 view that cuts that same region again.
    // This consumes supplied/source-bound measurements; absence is unknown.
    if ((track.metadata.protected_content_regions || []).some((r:any) =>
        [r.start,r.end,r.x,r.y,r.width,r.height,r.confidence].every(Number.isFinite) &&
        r.start < duration && r.end > 0 && r.end > r.start && r.confidence >= .7 &&
        r.x >= 0 && r.y >= 0 && r.width > 0 && r.height > 0 &&
        r.x+r.width <= 1.001 && r.y+r.height <= 1.001) &&
        plan.length && plan.every(s => s.kind === 'fit' &&
        s.presentationProtection?.preserveWindow === true &&
        (s.presentationProtection.reason === 'measured-context'||s.presentationProtection.reason === 'measured-subject-conflict')) &&
        (!cropConfig.layoutPolicy || cropConfig.layoutPolicy.allowed.includes('fit'))) return plan;
    if(plan.length&&plan.every(s=>s.split)&&(!cropConfig.layoutPolicy||cropConfig.layoutPolicy.allowed.includes('split')))return plan;
    // Use only complete sampled single-body tracks, full source height,
    // no scene cuts and the existing protected-region constraints. No zoom.
    if((!cropConfig.layoutPolicy||cropConfig.layoutPolicy.allowed.includes('fill'))&&
       !(track.metadata.scene_cuts||[]).length){
      const body=singleBodyPortrait(track.raw_samples,0,duration);
      if(body)return [body];
    }
    return undefined;
  }

  public static readonly TRACK_CONFIDENCE_FLOOR = 0.3;

  public static isLowConfidenceTrack(track: { metadata?: any } | null | undefined): boolean {
    const score = Number(track?.metadata?.dominant_score);
    return Number.isFinite(score) && score < SmartReframeService.TRACK_CONFIDENCE_FLOOR;
  }

  /** Candidate shot-local composition. Times are always clip-relative; slices
   * intersect/rebase this same plan instead of recomputing different evidence. */
  public static computeShotComposition(options: ShotCompositionOptions): Array<{ start: number; end: number; kind: 'group' | 'solo' | 'fit'; windowW: number; windowH: number;
    keyframes: Array<{ time: number; centerX: number; centerY: number }>;
    split?: {speaker1X:number;speaker2X:number;dividerX:number;focusPanels?:ItemPanels};
    contextStatus?: 'crowd-preserved'|'unresolved-preserved'|'unresolved-review-required';
    uncertainty?: string; presentationProtection?: import('../shared/automaticLayoutPolicy.js').PresentationProtection }> {
    const gaming=options.automaticGamingReview;
    // Same shared planner as preview/export; never overwrite a manual view or
    // apply clip-wide inset geometry across measured cuts.
    if(gaming&&Number.isFinite(options.duration)&&Number.isFinite(gaming.durationSeconds)&&Math.abs(options.duration-gaming.durationSeconds)<=.05&&(!options.sceneCuts?.length)&&options.sourceWidth===gaming.sourceWidth&&options.sourceHeight===gaming.sourceHeight&&(!options.layoutPolicy||options.layoutPolicy.allowed.includes('split'))){
      const candidate=proposeAutomaticGamingPanels(gaming);
      if(candidate)return [{start:0,end:options.duration,kind:'group',windowW:1,windowH:1,keyframes:[{time:0,centerX:.5,centerY:.5}],split:{speaker1X:.25,speaker2X:.75,dividerX:.5,focusPanels:candidate.panels},contextStatus:'unresolved-review-required',uncertainty:candidate.limitations.join(' ')}];
    }
    const base=this.computeShotCompositionLegacy(options);
    const plan=options.participantPanelsReview&&options.allowConversationSplit&&options.windowScope==='shot'&&(!options.layoutPolicy||options.layoutPolicy.allowed.includes('split')) ? base.map(shot=>{
      // A single-window aspect conflict is not a veto on a complete measured
      // body partition. Only this explicit offline candidate can test it;
      // context/hand/other protection stays final, and body evidence is required.
      const paddingSubjectReview=options.participantPaddingSeparationReview===true
        &&shot.presentationProtection?.reason==='measured-subject-conflict';
      if(shot.split||(shot.presentationProtection?.preserveWindow&&!paddingSubjectReview))return shot;
      const local=(options.rawSamples||[]).filter(s=>s.time>=shot.start&&s.time<shot.end);
      if(shot.end-shot.start<1.5||persistentObjectRegions(local).length||(options.protectedContentRegions||[]).some(r=>r.confidence>=.7&&r.start<shot.end&&r.end>shot.start))return shot;
      const assigned=assignParticipantPanels(local,options.sourceWidth,options.sourceHeight,{allowFaceWindowReview:options.participantFaceWindowReview,aspectMatchedFaceReview:options.participantAspectMatchedFaceReview,paddingSeparationReview:options.participantPaddingSeparationReview});
      if(!assigned||(paddingSubjectReview&&assigned.evidence!=='face-body'))return shot;
      return {...shot,kind:'group' as const,windowW:1,windowH:1,keyframes:[{time:shot.start,centerX:.5,centerY:.5}],
        split:{speaker1X:.25,speaker2X:.75,dividerX:.5,focusPanels:assigned.panels},
        ...(paddingSubjectReview?{presentationProtection:undefined}:{}),
        contextStatus:options.participantPaddingSeparationReview||assigned.evidence==='face-window-review'?'unresolved-review-required' as const:undefined,
        uncertainty:options.participantPaddingSeparationReview&&assigned.evidence==='face-body'?'Offline body-backed panel proposal: synthetic padding separated only at measured gaps. All eligible sampled body/face envelopes retained. Hands, side content, between-sample movement and scene meaning remain unverified. Review before sharing.':assigned.evidence==='face-window-review'?'Offline face-window panel proposal: distinct visible tracks, not full-body, camera-boundary or active-speaker proof. Review before sharing.':undefined};
    }):base;
    return options.splitHandSafetyReview&&(!options.layoutPolicy||options.layoutPolicy.allowed.includes('fit'))
      ? reviewMeasuredSplitSeams(plan,options.rawSamples||[]).shots : plan;
  }

  private static computeShotCompositionLegacy(options: ShotCompositionOptions): ReturnType<typeof SmartReframeService.computeShotComposition> {
    // Final Fit presentation already defaults to4:3 even without persisted
    // aspect metadata. Run its measured-subject protections for that same
    // default, not only for projects that explicitly stored the preference.
    // No review feature flag or source measurement is invented here.
    options = {...options, automaticFitAspect: options.automaticFitAspect ?? '4:3'};
    if(options.sharedViewReview && options.windowScope==='shot' && options.automaticFitAspect==='4:3' && (!options.layoutPolicy||options.layoutPolicy.allowed.includes('fit'))){
      const baseline=this.computeShotComposition({...options,sharedViewReview:false});
      return buildSharedViewReviewPlan(baseline,{samples:options.rawSamples||[],sourceWidth:options.sourceWidth,sourceHeight:options.sourceHeight,protectedRegions:options.protectedContentRegions||[]}).shots as ReturnType<typeof SmartReframeService.computeShotComposition>;
    }
    const {rawSamples = [], duration, sourceWidth, sourceHeight} = options;
    if (!rawSamples?.length || !(duration > 0) || sourceWidth <= 0 || sourceHeight <= 0) return [];
    const cuts = [...new Set((options.sceneCuts || []).filter(t => Number.isFinite(t) && t > 0 && t < duration))].sort((a,b)=>a-b);
    const bounds = [0, ...cuts, duration];
    const median = (v: number[]) => [...v].sort((a,b)=>a-b)[Math.floor(v.length/2)];
    const shots: ReturnType<typeof SmartReframeService.computeShotComposition> = bounds.slice(0,-1).map((start,i) => {
      const end = bounds[i+1];
      const samples = rawSamples.filter(s => s.time >= start && s.time < end);
      if (options.windowScope === 'shot' && options.allowConversationSplit && end-start>=1.5 && samples.length>=6 &&
          !(options.protectedContentRegions||[]).some(r=>r.confidence>=.7&&r.start<end&&r.end>start)) {
        const pairs=samples.filter(s=>s.faces.length===2&&s.faces.every(f=>!!f.track_id && [f.x,f.y,f.width,f.height,f.center_x,f.center_y,f.confidence].every(Number.isFinite) && f.confidence>=.7&&f.width*f.height>=.002))
          .map(s=>[...s.faces].sort((a,b)=>a.center_x-b.center_x));
        if (pairs.length>=samples.length*.8) {
          const left=pairs.map(p=>p[0]),right=pairs.map(p=>p[1]);
          const stable=(fs:NormalizedFaceDetection[])=>new Set(fs.map(f=>f.track_id)).size===1;
          const speaker1X=median(left.map(f=>f.center_x)),speaker2X=median(right.map(f=>f.center_x));
          let separatedPadding=false;
          let leftBody=associatedBodyEnvelope(samples,[left[0].track_id!]);
          let rightBody=associatedBodyEnvelope(samples,[right[0].track_id!]);
          if(options.pairPaddingSeparation&&leftBody&&rightBody&&leftBody.right>=rightBody.left&&stable(left)&&stable(right)){
            const separated=separatedPairBodyEnvelopes(samples,[left[0].track_id!,right[0].track_id!]);
            if(separated){[leftBody,rightBody]=separated;separatedPadding=true;}
          }
          // A cut between faces alone can cut a torso or arm. Require a gap
          // between independently associated, padded body envelopes. This is
          // a safe composition seam, not a claimed physical camera boundary.
          const dividerX=leftBody && rightBody ? (leftBody.right+rightBody.left)/2 : .5;
          if(leftBody && rightBody && (leftBody.right<rightBody.left||(separatedPadding&&leftBody.right===rightBody.left)) && stable(left)&&stable(right)&&speaker2X-speaker1X>=.3&&
            pairs.every(p=>p[0].x+p[0].width+.025<dividerX&&p[1].x-.025>dividerX))
            return {start,end,kind:'group' as const,windowW:1,windowH:1,keyframes:[{time:start,centerX:.5,centerY:.5}],
              split:{speaker1X,speaker2X,dividerX}};
        }
      }
      if (this.isCrowdScene(samples)) return {start,end,kind:'fit' as const,contextStatus:'crowd-preserved' as const,windowW:1,windowH:1,keyframes:[{time:start,centerX:.5,centerY:.5}]};
      const fromBody = (ids:string[]) => {
        const b=associatedBodyEnvelope(samples,ids);
        if(!b)return null;
        const windowW=Math.min(1,Math.max(.25,b.right-b.left));
        const windowH=Math.min(1,Math.max(.25,b.bottom-b.top));
        return {windowW,windowH,keyframes:[{time:start,
          centerX:Math.max(windowW/2,Math.min(1-windowW/2,(b.left+b.right)/2)),
          centerY:Math.max(windowH/2,Math.min(1-windowH/2,(b.top+b.bottom)/2))}]};
      };
      const group = this.computeGroupFrameGeometry({rawSamples:samples, sourceWidth, sourceHeight});
      if (group) {
        const counts=new Map<string,number>();
        for(const sample of samples)for(const f of sample.faces)if(f.track_id&&f.width*f.height>=.002)counts.set(f.track_id,(counts.get(f.track_id)||0)+1);
        const ids=[...counts].filter(([,n])=>n>=Math.max(3,samples.length*.35)).map(([id])=>id);
        const measured=ids.length===2?fromBody(ids):null;
        const base=measured||{windowW:group.windowW,
          windowH:group.windowH ?? Math.min(1,group.windowW*sourceWidth*.75/sourceHeight),keyframes:group.keyframes};
        // A group need not be two large frontal faces. Independently reliable
        // face/body associations also constrain smaller, partly occluded groups.
        // Union with the existing window, never replace it with a subset.
        const allIds=[...new Set(samples.flatMap(s=>s.faces.map(f=>f.track_id).filter((id):id is string=>!!id)))];
        const envelopes=allIds.map(id=>associatedBodyEnvelope(samples,[id])).filter((b):b is NonNullable<typeof b>=>!!b);
        if(envelopes.length){
          const left=Math.max(0,Math.min(...base.keyframes.map(k=>k.centerX-base.windowW/2),...envelopes.map(b=>b.left)));
          const right=Math.min(1,Math.max(...base.keyframes.map(k=>k.centerX+base.windowW/2),...envelopes.map(b=>b.right)));
          const top=Math.max(0,Math.min(...base.keyframes.map(k=>(k.centerY??.5)-base.windowH/2),...envelopes.map(b=>b.top)));
          const bottom=Math.min(1,Math.max(...base.keyframes.map(k=>(k.centerY??.5)+base.windowH/2),...envelopes.map(b=>b.bottom)));
          return {start,end,kind:'group' as const,windowW:right-left,windowH:bottom-top,keyframes:[{time:start,centerX:(left+right)/2,centerY:(top+bottom)/2}]};
        }
        return {start,end,kind:'group' as const,...base};
      }
      const tracks = new Map<string, NormalizedFaceDetection[]>();
      for (const s of samples) for (const f of s.faces) {
        if (!f.track_id || !Number.isFinite(f.width) || !Number.isFinite(f.height) || f.width <= 0 || f.height <= 0) continue;
        const a=tracks.get(f.track_id)||[];a.push(f);tracks.set(f.track_id,a);
      }
      const eligible = new Map([...tracks].filter(([,a])=>a.length>=Math.max(2,samples.length*.35)));
      const selected = this.selectDominantTrack(eligible, samples.length);
      const stable = selected.dominantTrackId ? eligible.get(selected.dominantTrackId) : undefined;
      if (!stable) {
        // Explicit review candidate only. Sparse, high-confidence face evidence
        // can anchor a modest 4:3 inset without pretending the unseen sides
        // were semantically checked. No production caller selects this policy.
        if (options.unresolvedContextPolicy === 'balanced-inset-review') {
          const faces=samples.flatMap(s=>s.faces.filter(f=>
            [f.center_x,f.center_y,f.width,f.height,f.confidence].every(Number.isFinite) &&
            f.confidence >= .8 && f.width*f.height >= .002));
          const supported=samples.filter(s=>s.faces.some(f=>faces.includes(f))).length;
          const windowW=Math.min(1,(4/3)*sourceHeight/sourceWidth),windowH=1;
          if(faces.length>=2 && supported>=Math.max(2,samples.length*.1) && windowW>=.65 && windowW<1){
            // Sparse observations must not shift the whole clip toward a late face.
            // Prefer the source centre, constrained only when all evidence fits.
            const left=Math.min(...faces.map(f=>f.center_x-f.width*.9));
            const right=Math.max(...faces.map(f=>f.center_x+f.width*.9));
            const cx=Math.max(windowW/2,right-windowW/2,Math.min(1-windowW/2,left+windowW/2,.5));
            const fits=faces.every(f=>f.center_x-f.width*.9>=cx-windowW/2 && f.center_x+f.width*.9<=cx+windowW/2);
            if(fits)return {start,end,kind:'fit' as const,contextStatus:'unresolved-review-required' as const,
              uncertainty:'Balanced 4:3 candidate from sparse face evidence. Side objects, text and undetected people are not verified; review before sharing.',
              windowW,windowH,keyframes:[{time:start,centerX:cx,centerY:.5}]};
            // This explicit sparse-review candidate already measured a
            // horizontal conflict. A later generic4:3 presentation must not
            // discard that decision and choose which observed box to cut.
            return {start,end,kind:'fit' as const,contextStatus:'unresolved-review-required' as const,
              presentationProtection:{preserveWindow:true as const,reason:'measured-subject-conflict' as const},
              uncertainty:'Full-source review Fit: sparse face boxes cannot fit one4:3 window. Detector identity, bodies and scene meaning remain unverified.',
              windowW:1,windowH:1,keyframes:[{time:start,centerX:.5,centerY:.5}]};
          }
        }
        return {start,end,kind:'fit' as const,contextStatus:'unresolved-preserved' as const,uncertainty:'No reliable subject anchor. Important scene/object regions are unresolved.',windowW:1,windowH:1,keyframes:[{time:start,centerX:.5,centerY:.5}]};
      }
      const followingBody=anchoredSingleBodyPath(samples,selected.dominantTrackId!,sourceWidth,sourceHeight);
      if(followingBody)return {start,end,kind:'solo' as const,...followingBody};
      const measuredBody=fromBody([selected.dominantTrackId!]);
      if(measuredBody)return {start,end,kind:'solo' as const,...measuredBody};
      // Faces are not bodies. Reserve an intentionally wider context envelope,
      // locking the shot only when that envelope fits in one static window.
      const fw=median(stable.map(f=>f.width)),fh=median(stable.map(f=>f.height));
      const left=Math.max(0,Math.min(...stable.map(f=>f.center_x-f.width/2))-fw);
      const right=Math.min(1,Math.max(...stable.map(f=>f.center_x+f.width/2))+fw);
      const top=Math.max(0,Math.min(...stable.map(f=>f.center_y-f.height/2))-fh*.65);
      const bottom=Math.min(1,Math.max(...stable.map(f=>f.center_y+f.height/2))+fh*2.4);
      const windowW=Math.min(1,Math.max(.4,right-left,fw*3.5));
      const windowH=Math.min(1,Math.max(bottom-top,windowW*sourceWidth*.85/sourceHeight));
      const cx=Math.max(windowW/2,Math.min(1-windowW/2,(left+right)/2));
      const cy=Math.max(windowH/2,Math.min(1-windowH/2,top+windowH/2));
      // Measured people the face envelope leaves out are evidence too. If, in most samples of this shot (and at least 3),
      // some person box that passes the existing person-evidence validity contract (shared/bodyContext validPersonBox:
      // finite, in-bounds, confidence >= .4) has its centre outside this solo window, a face-only window is not a
      // trustworthy subject choice. Same outcome as having no reliable anchor: the shot is kept wide. When the 4:3
      // presentation bridge applies, the final result is a centered 4:3 review Fit, which still crops source sides and does
      // not guarantee that an outside person is retained. Identity-free, like persistentObjectRegions: different outside
      // people in different samples count the same as one persistent person (documented limitation).
      // Shots with no valid person boxes are unchanged.
      const outsideCount=samples.filter(s=>(s.persons||[]).some(p=>validPersonBox(p)&&
        (p.x+p.width/2<cx-windowW/2||p.x+p.width/2>cx+windowW/2||p.y+p.height/2<cy-windowH/2||p.y+p.height/2>cy+windowH/2))).length;
      if(outsideCount>=3&&outsideCount*2>samples.length)
        return {start,end,kind:'fit' as const,contextStatus:'unresolved-preserved' as const,uncertainty:'Face-only window not trusted: measured people outside it in most samples. Source kept wide; review before sharing.',windowW:1,windowH:1,keyframes:[{time:start,centerX:.5,centerY:.5}]};
      return {start,end,kind:'solo' as const,windowW,windowH,keyframes:[{time:start,centerX:cx,centerY:cy}]};
    });
    // Explicit measured content constrains the same single view as subjects.
    // Missing regions are not evidence that no important text/object exists.
    const contentConstrainedShots = new Set<typeof shots[number]>();
    const objectRegions = new Map(shots.map(shot=>[shot,persistentObjectRegions(rawSamples.filter(s=>s.time>=shot.start&&s.time<shot.end)).map(r=>({...r,start:shot.start,end:shot.end}))]));
    // Presentation conversions and policy fallbacks run after measured-context
    // expansion. Recheck at the FINAL boundary so a later 4:3 bridge cannot
    // silently discard an explicit or persistent measured constraint.
    const preservePresentationRegions = (plan: ReturnType<typeof SmartReframeService.computeShotComposition>) => {
      const constrained=plan.map(shot=>{
        const localSamples=rawSamples.filter(s=>s.time>=shot.start&&s.time<shot.end);
        const bodyIds=[...new Set(localSamples.flatMap(s=>s.faces.map(f=>f.track_id).filter((id):id is string=>!!id)))];
        // A final static Fit can lose the same body that sized its original
        // view. Constrain that presentation just like measured object context.
        // Moving paths and split panels have separate per-frame geometry.
        const body=!shot.split&&shot.keyframes.length===1?associatedBodyEnvelope(localSamples,bodyIds):null;
        const bodyRegions=body?[{start:shot.start,end:shot.end,x:body.left,y:body.top,width:body.right-body.left,height:body.bottom-body.top,confidence:1}]:[];
        const regions=[...bodyRegions,...(options.protectedContentRegions||[]),...shots.flatMap(original=>original.start<shot.end&&original.end>shot.start?objectRegions.get(original)||[]:[])].filter(r=>
          [r.start,r.end,r.x,r.y,r.width,r.height,r.confidence].every(Number.isFinite)&&r.end>r.start&&r.start<shot.end&&r.end>shot.start&&r.confidence>=.7&&r.x>=0&&r.y>=0&&r.width>0&&r.height>0&&r.x+r.width<=1.001&&r.y+r.height<=1.001);
        if(!regions.length)return shot;
        // A split is not evidence that a context rectangle is legible in one
        // uninterrupted view. Fall back rather than distribute it across panels.
        const lost=!!shot.split||regions.some(r=>shot.keyframes.some(k=>r.x<k.centerX-shot.windowW/2-1e-6||r.x+r.width>k.centerX+shot.windowW/2+1e-6||r.y<k.centerY-shot.windowH/2-1e-6||r.y+r.height>k.centerY+shot.windowH/2+1e-6));
        // An earlier crop missing a region is not proof that EVERY 4:3 crop
        // misses it. Try the widest legal re-centered 4:3 view first, keeping
        // every measured person/face, not only the selected primary anchors.
        // A prior subject-conflict decision carries stronger evidence than
        // this sparse box union. Do not overrule it with a context-only refit.
        const subjectConflict = shot.presentationProtection?.reason === 'measured-subject-conflict'
          || shot.presentationProtection?.reason === 'persistent-face-conflict';
        const recover43 = options.automaticFitAspect === '4:3' && !shot.split && !subjectConflict
          && (lost || shot.presentationProtection?.preserveWindow)
          ? constrainedFit43(rawSamples.filter(s => s.time >= shot.start && s.time < shot.end),
            regions, sourceWidth, sourceHeight, shot.keyframes[0]?.centerX)
          : null;
        if(recover43)return {...shot,kind:'fit' as const,windowW:recover43.windowW,windowH:recover43.windowH,presentationProtection:{preserveWindow:true as const,reason:'measured-context' as const},keyframes:[{time:shot.start,centerX:recover43.centerX,centerY:recover43.centerY}],contextStatus:'unresolved-review-required' as const,uncertainty:'Re-centered 4:3 Fit contains all sampled face/person boxes and supplied protected regions. Other side content and detector misses remain unverified; review before sharing.'};
        if(!lost)return shot;
        const next={...shot,presentationProtection:{preserveWindow:true as const,reason:'measured-context' as const},kind:'fit' as const,windowW:1,windowH:1,keyframes:[{time:shot.start,centerX:.5,centerY:.5}],contextStatus:'unresolved-review-required' as const,uncertainty:'Full-source Fit: preferred presentation would cut measured protected context. Other scene meaning remains unverified; review before sharing.'};
        delete next.split;return next;
      });
      if(options.windowScope==='shot'||!constrained.some((v,i)=>v!==plan[i]))return constrained;
      // Clip-scope means one window size, even when a late protected region
      // is the reason the presentation must retain the full source.
      return constrained.map(shot=>{const next={...shot,presentationProtection:{preserveWindow:true as const,reason:'measured-context' as const},kind:'fit' as const,windowW:1,windowH:1,keyframes:shot.keyframes.map(k=>({...k,centerX:.5,centerY:.5}))};delete next.split;return next;});
    };
    // Valid, shot-relevant context region: same predicate the region-union loop uses.
    const regionApplies=(r:any,shot:{start:number;end:number})=>[r.start,r.end,r.x,r.y,r.width,r.height,r.confidence].every(Number.isFinite) &&
      r.end > r.start && r.end > shot.start && r.start < shot.end && r.x >= 0 && r.y >= 0 && r.width > 0 && r.height > 0 &&
      r.x+r.width <= 1.001 && r.y+r.height <= 1.001 && r.confidence >= .7;
    // Shared by the existing 4:3 subject check and the pre-supplied-region re-evaluation below.
    const subjectFitEval=(shot:{start:number;end:number},maxWidth:number,regions:Array<{x:number;y:number;width:number;height:number}>)=>{
      const width = Math.min(1,maxWidth);
      const samples=rawSamples.filter(s=>s.time>=shot.start&&s.time<shot.end);
      const faces=samples.flatMap(s=>s.faces.filter(f=>f.confidence>=.8));
      const ids=[...new Set(faces.map(f=>f.track_id).filter((id): id is string=>!!id))];
      const body=associatedBodyEnvelope(samples,ids);
      const lefts=[...regions.map(r=>Math.max(0,r.x-.015)),...faces.map(f=>Math.max(0,f.x-.025)),...(body?[body.left]:[])];
      const rights=[...regions.map(r=>Math.min(1,r.x+r.width+.015)),...faces.map(f=>Math.min(1,f.x+f.width+.025)),...(body?[body.right]:[])];
      const minimumCenter=rights.length?Math.max(width/2,...rights.map(x=>x-width/2)):width/2;
      const maximumCenter=lefts.length?Math.min(1-width/2,...lefts.map(x=>x+width/2)):1-width/2;
      return {width,samples,body,minimumCenter,maximumCenter,conflict:minimumCenter>maximumCenter};
    };
    // Window with sample-derived object regions only (no supplied regions): what the no-supplied-region path
    // would have presented. Used only to ask whether measured-subject evidence already required full source.
    type PreWindow={windowW:number;windowH:number;keyframes:Array<{time:number;centerX:number;centerY?:number}>};
    const preSuppliedWindow=new Map<typeof shots[number],PreWindow>(shots.map((sh):[typeof shots[number],PreWindow]=>{
      const objs=(objectRegions.get(sh)||[]).filter(r=>regionApplies(r,sh));
      if(!objs.length)return [sh,{windowW:sh.windowW,windowH:sh.windowH,keyframes:sh.keyframes.map(k=>({...k}))}];
      const l=Math.max(0,Math.min(...sh.keyframes.map(k=>k.centerX-sh.windowW/2),...objs.map(r=>r.x-.025)));
      const r2=Math.min(1,Math.max(...sh.keyframes.map(k=>k.centerX+sh.windowW/2),...objs.map(r=>r.x+r.width+.025)));
      const t=Math.max(0,Math.min(...sh.keyframes.map(k=>k.centerY-sh.windowH/2),...objs.map(r=>r.y-.025)));
      const b=Math.min(1,Math.max(...sh.keyframes.map(k=>k.centerY+sh.windowH/2),...objs.map(r=>r.y+r.height+.025)));
      return [sh,{windowW:r2-l,windowH:b-t,keyframes:[{time:sh.start,centerX:(l+r2)/2,centerY:(t+b)/2}]}];
    }));
    for (const shot of shots) {
      const regions = [...(options.protectedContentRegions || []),...(objectRegions.get(shot)||[])].filter(r =>
        [r.start,r.end,r.x,r.y,r.width,r.height,r.confidence].every(Number.isFinite) &&
        r.end > r.start && r.end > shot.start && r.start < shot.end &&
        r.x >= 0 && r.y >= 0 && r.width > 0 && r.height > 0 &&
        r.x+r.width <= 1.001 && r.y+r.height <= 1.001 && r.confidence >= .7);
      if (!regions.length) continue;
      contentConstrainedShots.add(shot);
      const left = Math.max(0,Math.min(...shot.keyframes.map(k=>k.centerX-shot.windowW/2),...regions.map(r=>r.x-.025)));
      const right = Math.min(1,Math.max(...shot.keyframes.map(k=>k.centerX+shot.windowW/2),...regions.map(r=>r.x+r.width+.025)));
      const top = Math.max(0,Math.min(...shot.keyframes.map(k=>k.centerY-shot.windowH/2),...regions.map(r=>r.y-.025)));
      const bottom = Math.min(1,Math.max(...shot.keyframes.map(k=>k.centerY+shot.windowH/2),...regions.map(r=>r.y+r.height+.025)));
      shot.windowW=right-left; shot.windowH=bottom-top;
      shot.keyframes=[{time:shot.start,centerX:(left+right)/2,centerY:(top+bottom)/2}];
    }
    // Select an eligible close-up before converting wider Fit windows to4:3.
    // Otherwise presentation adds review status first and accidentally prevents
    // every downstream single-face portrait choice. General geometry, no cut IDs.
    const presentationShots = shots.map(originalShot => {
      const local=rawSamples.filter(s=>s.time>=originalShot.start&&s.time<originalShot.end);
      const closeup=options.windowScope==='shot'&&!originalShot.split
        ? closeupPortraitPresentation(local,originalShot.start,originalShot.end,sourceWidth,sourceHeight,[...(options.protectedContentRegions||[]),...(objectRegions.get(originalShot)||[])],options.pairFocusReview===true) : null;
      const compactPair=options.windowScope==='shot'&&!originalShot.split
        ? groupPortraitPresentation(local,originalShot.start,originalShot.end,sourceWidth,sourceHeight,[...(options.protectedContentRegions||[]),...(objectRegions.get(originalShot)||[])]) : null;
      const pairFocus=options.pairFocusReview&&options.windowScope==='shot'
        ? boundedPairComposition(local,originalShot.start,originalShot.end,sourceWidth,sourceHeight) : null;
      const focusWarnings=pairFocus?auditPairComposition(pairFocus.panels,local,sourceWidth,sourceHeight):[];
      const focusEligible=pairFocus&&focusWarnings.every(p=>p.samples>0&&!p.flags.some(f=>f==='off-center-face'||f==='tight-headroom'||f==='other-face-fragment'||f==='other-person-fragment'||f==='shoulder-intent-cropped'));
      const focusShot=focusEligible ? {...originalShot,kind:'group' as const,windowW:1,windowH:1,
        keyframes:[{time:originalShot.start,centerX:.5,centerY:.5}],
        split:{speaker1X:.25,speaker2X:.75,dividerX:.5,focusPanels:pairFocus.panels},
        contextStatus:'unresolved-review-required' as const,uncertainty:'Two persistent measured faces with bounded head/shoulder views. '+(pairFocus.changed?'Geometry adjusted to avoid measured competing-person fragments. ':'')+'Hands, side objects, screen content, speaker dominance and scene meaning remain unverified.'} : null;
      const bodyOnly=options.bodyOnlyPortraitReview&&options.windowScope==='shot'&&!originalShot.split?bodyOnlyPortraitProposal(local,originalShot.start,originalShot.end,sourceWidth,sourceHeight,[...(options.protectedContentRegions||[]),...(objectRegions.get(originalShot)||[])]):null;
      const movingBody=options.bodyOnlyPortraitReview&&options.windowScope==='shot'&&!originalShot.split&&!bodyOnly?movingBodyPortraitProposal(local,originalShot.start,originalShot.end,sourceWidth,sourceHeight,[...(options.protectedContentRegions||[]),...(objectRegions.get(originalShot)||[])]):null;
      const shot:ReturnType<typeof SmartReframeService.computeShotComposition>[number]=focusShot||compactPair||closeup||bodyOnly||movingBody||originalShot;
      if (options.unresolvedContextPolicy === 'balanced-inset-review' && shot.presentationProtection?.reason === 'measured-subject-conflict') return shot;
      if (options.automaticFitAspect !== '4:3' || shot.split || shot.contextStatus==='unresolved-preserved' || shot.contextStatus==='crowd-preserved') return shot;
      const maxWidth = shot.windowH * (4/3) * sourceHeight/sourceWidth;
      if (shot.windowW <= maxWidth && shot===originalShot && !shot.split && (options.protectedContentRegions||[]).some(r=>regionApplies(r,shot))) {
        // Supplied protected context must not discard measured-subject protection that the same samples
        // (plus sample-derived objects) already required. Re-run the same subject check on the window without
        // supplied regions. Second evaluation, only for shots a valid supplied region constrains and that would
        // otherwise skip the check. A baseline that would have recovered a 4:3 window is not restored (partial scope).
        const pre=preSuppliedWindow.get(shot);
        const preMax=pre?pre.windowH*(4/3)*sourceHeight/sourceWidth:0;
        if(pre&&pre.windowW>preMax){
          const objs=(objectRegions.get(shot)||[]).filter(r=>regionApplies(r,shot));
          const pe=subjectFitEval(shot,preMax,objs);
          const prec=pe.conflict?constrainedFit43(pe.samples,[...objs,...(pe.body?[{x:pe.body.left,y:pe.body.top,width:pe.body.right-pe.body.left,height:pe.body.bottom-pe.body.top,confidence:1}]:[])],sourceWidth,sourceHeight,pre.keyframes[0]?.centerX):null;
          if(pe.conflict&&!prec)return {...shot,presentationProtection:{preserveWindow:true as const,reason:'measured-subject-conflict' as const},kind:'fit' as const,windowW:1,windowH:1,
            contextStatus:'unresolved-review-required' as const,
            uncertainty:'Safe full-source Fit: measured subjects already required full source before supplied protected context was added. Review the scene before sharing.',
            keyframes:[{time:shot.start,centerX:.5,centerY:.5}]};
        }
      }
      if (shot.windowW <= maxWidth) return shot;
      const regions=[...(options.protectedContentRegions||[]),...(objectRegions.get(shot)||[])].filter(r=>r.confidence>=.7 && r.start<shot.end && r.end>shot.start &&
        [r.x,r.y,r.width,r.height].every(Number.isFinite) && r.x>=0 && r.y>=0 && r.width>0 && r.height>0 && r.x+r.width<=1.001 && r.y+r.height<=1.001);
      const {width,samples,body,minimumCenter,maximumCenter,conflict}=subjectFitEval(shot,maxWidth,regions);
      // A preferred presentation ratio cannot overrule measured content.
      // Preserve the full source when no 4:3 window can contain it together.
      // Failure at a shallow crop height is not failure of every 4:3 view.
      // Expand to full source height and re-center before a source-aspect strip.
      // All sampled people, faces, explicit/object regions and the established
      // padded body envelope still constrain this recovery.
      const recovered=conflict?constrainedFit43(samples,[...regions,...(body?[{x:body.left,y:body.top,width:body.right-body.left,height:body.bottom-body.top,confidence:1}]:[])],sourceWidth,sourceHeight,shot.keyframes[0]?.centerX):null;
      if(recovered)return {...shot,kind:'fit' as const,windowW:recovered.windowW,windowH:recovered.windowH,
        presentationProtection:{preserveWindow:true as const,reason:'measured-context' as const},
        contextStatus:'unresolved-review-required' as const,
        uncertainty:'Expanded full-height 4:3 Fit contains sampled face/person boxes and supplied context regions. Unseen side content and between-sample motion remain unverified.',
        keyframes:[{time:shot.start,centerX:recovered.centerX,centerY:recovered.centerY}]};
      if(conflict)return {...shot,presentationProtection:{preserveWindow:true as const,reason:'measured-subject-conflict' as const},kind:'fit' as const,windowW:1,windowH:1,
        contextStatus:'unresolved-review-required' as const,
        uncertainty:'Safe full-source Fit: preferred 4:3 would cut measured subjects or side content. Review the scene before sharing.',
        keyframes:[{time:shot.start,centerX:.5,centerY:.5}]};
      return {...shot, windowW:width, contextStatus:'unresolved-review-required' as const,
        uncertainty:conflict
          ? 'Preferred 4:3 automatic Fit cannot include all measured side text/subjects together. Review this context conflict before sharing.'
          : 'Preferred 4:3 automatic Fit keeps measured text/face anchors where available, but other side objects/action remain unverified.',
        keyframes:shot.keyframes.map(k=>({...k,centerX:conflict
          ? Math.max(width/2,Math.min(1-width/2,k.centerX))
          : Math.max(minimumCenter,Math.min(maximumCenter,k.centerX))}))};
    });
    if (options.windowScope === 'shot') return preservePresentationRegions(anchorFitToMeasuredFaces(presentFit43(applyAutomaticLayoutPolicy(presentationShots.map(shot => {
      // Automatic Fill is a portrait-shaped window, not a synonym for zoom.
      // Only expand a reliable single-person/body window to portrait. Never
      // trim its measured extent just because one face is visible. Existing
      // protected-content unions can still force a wider Fit presentation.
      if (shot.kind !== 'solo' || shot.contextStatus || contentConstrainedShots.has(shot)) return shot;
      const samples = rawSamples.filter(s => s.time >= shot.start && s.time < shot.end);
      const ids = [...new Set(samples.flatMap(s => s.faces.map(f => f.track_id).filter((id): id is string => !!id)))];
      if (ids.length !== 1 || !associatedBodyEnvelope(samples, ids)) return shot;
      const portrait = (9/16) * sourceHeight/sourceWidth;
      const height = Math.max(shot.windowH, shot.windowW/portrait);
      if (!(height > 0 && height <= 1)) return shot;
      const width = height*portrait;
      return {...shot, windowW:width, windowH:height, keyframes:shot.keyframes.map(k => ({...k,
        centerX:Math.max(width/2,Math.min(1-width/2,k.centerX)),
        centerY:Math.max(height/2,Math.min(1-height/2,k.centerY))}))};
    }),options.layoutPolicy,sourceWidth,sourceHeight),sourceWidth,sourceHeight),options.automaticFitAspect==='4:3'?rawSamples:[],sourceWidth,sourceHeight,options.pairFocusReview===true));
    // An explicit sparse-review conflict requires one common full-source
    // window in clip scope, not a full-width first shot and narrowed later
    // shots after the presentation bridge. Shot scope remains independent.
    if (options.unresolvedContextPolicy === 'balanced-inset-review' && shots.some(s =>
        s.presentationProtection?.reason === 'measured-subject-conflict')) {
      return shots.map(shot => {
        const next = {...shot,kind:'fit' as const,windowW:1,windowH:1,
          presentationProtection:{preserveWindow:true as const,reason:'measured-subject-conflict' as const},
          contextStatus:'unresolved-review-required' as const,
          uncertainty:'Full-source clip review Fit: sparse face boxes in one shot cannot fit one4:3 window. Detector identity, bodies and scene meaning remain unverified.',
          keyframes:shot.keyframes.map(k=>({...k,centerX:.5,centerY:.5}))};
        delete next.split;return next;
      });
    }
    // A source cut may change the subject, not the presentation's crop size.
    // Use the widest required context in both axes for the ENTIRE analyzed
    // clip, including edited slices. A full-source fallback deliberately makes
    // this full-source throughout rather than jumping between zoom levels.
    // Unknown importance is not proof that every pixel is essential. The
    // explicit review candidate can size from measured subject shots instead,
    // but it must expose the resulting context risk, not call it a safe crop.
    // Crowds remain protected; an all-unknown clip still preserves full source.
    const reviewCandidate = options.unresolvedContextPolicy === 'shared-subject-window';
    const constraints = reviewCandidate ? shots.filter(s => s.contextStatus !== 'unresolved-preserved' || contentConstrainedShots.has(s)) : shots;
    const sizedFrom = constraints.length ? constraints : shots;
    const windowW = Math.max(...sizedFrom.map(s=>s.windowW));
    const windowH = Math.max(...sizedFrom.map(s=>s.windowH));
    return preservePresentationRegions(anchorClipFitToMeasuredFaces(presentFit43(applyAutomaticLayoutPolicy(shots.map(s=>({...s,
      contextStatus: s.contextStatus === 'unresolved-preserved' && reviewCandidate && (windowW < 1 || windowH < 1)
        ? 'unresolved-review-required' as const : s.contextStatus,
      windowW,windowH,keyframes:s.keyframes.map(k=>({...k,
      centerX:Math.max(windowW/2,Math.min(1-windowW/2,k.centerX)),
      centerY:Math.max(windowH/2,Math.min(1-windowH/2,k.centerY)),
    }))})),options.layoutPolicy,sourceWidth,sourceHeight),sourceWidth,sourceHeight),rawSamples,sourceWidth,sourceHeight));
  }

  public static buildShotCompositionFilter(options: {
    plan: ReturnType<typeof SmartReframeService.computeShotComposition>;
    sourceWidth: number; sourceHeight: number; start?: number; duration: number; tag?: string; canvasScale?: number;
  }): string {
    const fps=AUTOMATIC_SHOT_FPS;
    const start=Math.max(0,options.start||0),end=start+options.duration;
    const shots=options.plan.filter(s=>s.end>start && s.start<end);
    if (!shots.length) return this.buildBlurBackgroundFilter({tag:options.tag});
    const tag=options.tag||'shots';
    const labels=shots.map((_,i)=>`${tag}_input${i}`);
    let graph=`split=${shots.length}${labels.map(l=>`[${l}]`).join('')};`;
    shots.forEach((s,i)=>{
      const a=Math.max(start,s.start),b=Math.min(end,s.end),st=a-start;
      const frameAt=(t:number)=>{
        const k=s.keyframes;let n=0;while(n+1<k.length && k[n+1].time<=t)n++;
        if(n+1===k.length)return {...k[n],time:t-a};
        const f=Math.max(0,Math.min(1,(t-k[n].time)/(k[n+1].time-k[n].time||1)));
        return {time:t-a,centerX:k[n].centerX+(k[n+1].centerX-k[n].centerX)*f,centerY:k[n].centerY+(k[n+1].centerY-k[n].centerY)*f};
      };
      const kfs=[frameAt(a),...s.keyframes.filter(k=>k.time>a && k.time<b).map(k=>({...k,time:k.time-a})),frameAt(b)];
      const f=s.split?.focusPanels ? buildPanelsFilter(s.split.focusPanels,canvasDims('9:16',options.canvasScale??1).width,canvasDims('9:16',options.canvasScale??1).height,`${tag}_${i}_focus`,{width:options.sourceWidth,height:options.sourceHeight}) : s.split ? this.buildSplitPodcastFilter({speaker1X:s.split.speaker1X,speaker2X:s.split.speaker2X,dividerX:s.split.dividerX,
        splitFit:'contain',canvasWidth:canvasDims('9:16',options.canvasScale??1).width,canvasHeight:canvasDims('9:16',options.canvasScale??1).height,
        sourceWidth:options.sourceWidth,sourceHeight:options.sourceHeight,tag:`${tag}_${i}_split`})
        : this.buildGroupFitFilter({keyframes:kfs,windowW:s.windowW,windowH:s.windowH,sourceWidth:options.sourceWidth,sourceHeight:options.sourceHeight,tag:`${tag}_${i}`,canvasWidth:canvasDims('9:16',options.canvasScale??1).width,canvasHeight:canvasDims('9:16',options.canvasScale??1).height});
      const frames = Math.max(1, Math.round((b-start)*fps)-Math.round((a-start)*fps));
      graph+=`[${labels[i]}]trim=start=${st.toFixed(6)}:duration=${(b-a).toFixed(6)},settb=AVTB,setpts=PTS-${st.toFixed(6)}/TB,${f},tpad=stop_mode=clone:stop_duration=0.1,fps=${fps}:start_time=0:eof_action=pass,trim=end_frame=${frames},setpts=N/(${fps}*TB),setsar=1[${tag}_part${i}];`;
    });
    // Pad decoded frames before fps at both stages. Padding after fps can only
    // clone a penultimate frame when EOF conversion has already dropped the
    // unique final source frame. Strict trims retain the requested frame count.
    // Rebase concat's microsecond timestamps onto exact 30fps frame ticks.
    graph+=shots.map((_,i)=>`[${tag}_part${i}]`).join('')+`concat=n=${shots.length}:v=1:a=0,settb=1/${fps},setpts=N,tpad=stop_mode=clone:stop_duration=0.1,fps=${fps}:start_time=0:eof_action=pass,trim=end_frame=${Math.max(1,Math.round(options.duration*fps))},setpts=N/(${fps}*TB)`;
    return options.tag?graph:`[0:v]${graph}[out]`;
  }

  public static computeGroupFrameGeometry(options: {
    rawSamples?: Array<{ time?: number; faces?: Array<{ center_x?: number; center_y?: number; width?: number; height?: number; track_id?: string }> }> | null;
    sourceWidth: number;
    sourceHeight: number;
  }): {
    keyframes: Array<{ time: number; centerX: number; centerY: number }>;
    windowW: number;
    /** Fraction of source height; present only when face size data exists. */
    windowH?: number;
  } | null {
    const { rawSamples, sourceWidth, sourceHeight } = options;
    if (!Array.isArray(rawSamples) || rawSamples.length === 0) return null;
    if (!Number.isFinite(sourceWidth) || sourceWidth <= 0 || !Number.isFinite(sourceHeight) || sourceHeight <= 0) return null;

    const clamp01 = (v: number) => Math.min(0.95, Math.max(0.05, v));
    // Ignore short-lived extra detections only when a persistent pair is
    // established. Otherwise keep the conservative original evidence. This
    // is identity persistence, not a face-size threshold that hands can pass.
    const presence = new Map<string, number>();
    for (const sample of rawSamples) {
      for (const id of new Set((sample.faces || []).map((f) => f.track_id).filter(Boolean))) {
        presence.set(id!, (presence.get(id!) || 0) + 1);
      }
    }
    const persistent = new Set([...presence].filter(([, n]) => n >= Math.max(3, rawSamples.length * 0.4)).map(([id]) => id));
    // One stable face plus intermittent hand/logo detections is not a group.
    // With track identities available, require a persistent pair before
    // promoting a single-person crop into a group composition.
    if (presence.size > 0 && persistent.size < 2) return null;
    const groups: Array<{ time: number; cx: number; cy: number; span: number; spanY: number; top: number; bottom: number; faceW: number; faceH: number }> = [];
    rawSamples.forEach((sample, idx) => {
      let allFaces = (sample?.faces || []).filter(
        (f) => Number.isFinite(f?.center_x) && Number.isFinite(f?.center_y)
      );
      if (persistent.size >= 2) {
        allFaces = allFaces.filter((f) => f.track_id && persistent.has(f.track_id));
        // A missing member is not a reason to chase a fleeting extra box.
        if (allFaces.length < 2) return;
      }
      if (allFaces.length === 0) return;
      // Person-scale faces only: small stable false positives (lamps, hands,
      // decor) must not turn a single-speaker shot into a "group" that
      // zooms out to cover artifacts. A group member is at least a quarter
      // of the median face area in the same sample (real two-shots have
      // comparable face sizes; detectors' ghosts are far smaller). The
      // median - not the max - is the reference: a person-scale outlier
      // (e.g. a gesturing hand closeup much larger than the heads) would
      // otherwise inflate the reference and get the real heads filtered
      // out; the vertical-extent guard below handles those outliers.
      const areaOf = (f: any) => Math.max(0, Number(f?.width) || 0) * Math.max(0, Number(f?.height) || 0);
      const sortedAreas = allFaces.map(areaOf).filter((a) => a > 0).sort((a, b) => a - b);
      const refArea = sortedAreas.length ? sortedAreas[Math.floor(sortedAreas.length / 2)] : 0;
      const faces = refArea > 0
        ? allFaces.filter((f) => areaOf(f) >= refArea * 0.25)
        : allFaces;
      if (faces.length === 0) return;
      // Vertical-extent guard: a person-scale detection well below/above the
      // group (e.g. a gesturing hand closeup) is not a head - keep it out of
      // the head band so the window is not stretched to the waist. Reference
      // is the MEDIAN center_y: an area-weighted centroid would itself be
      // dragged by the outlier's large area and filter out the real heads.
      const medY = (() => {
        const ys = faces.map((f) => Number(f.center_y)).sort((a, b) => a - b);
        return ys[Math.floor(ys.length / 2)];
      })();
      const medH = (() => {
        const hs = faces.map((f) => Number(f.height) || 0).filter((h) => h > 0).sort((a, b) => a - b);
        return hs.length ? hs[Math.floor(hs.length / 2)] : 0;
      })();
      const heads = medH > 0
        ? faces.filter((f) => Math.abs(Number(f.center_y) - medY) <= 2.5 * medH)
        : faces;
      const use = heads.length > 0 ? heads : faces;
      const xs = use.map((f) => Number(f.center_x));
      const ys = use.map((f) => Number(f.center_y));
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const sortedW = use.map((f) => Number(f.width) || 0).filter((w) => w > 0).sort((a, b) => a - b);
      const sortedH = use.map((f) => Number(f.height) || 0).filter((h) => h > 0).sort((a, b) => a - b);
      groups.push({
        time: Number.isFinite(sample?.time) ? Number(sample.time) : idx * 0.5,
        cx: (minX + maxX) / 2,
        cy: (Math.min(...ys) + Math.max(...ys)) / 2,
        span: maxX - minX,
        spanY: Math.max(...ys) - Math.min(...ys),
        top: Math.min(...use.map((f) => Number(f.center_y) - (Number(f.height) || 0) / 2)),
        bottom: Math.max(...use.map((f) => Number(f.center_y) + (Number(f.height) || 0) / 2)),
        faceW: sortedW.length ? sortedW[Math.floor(sortedW.length / 2)] : 0,
        faceH: sortedH.length ? sortedH[Math.floor(sortedH.length / 2)] : 0,
      });
    });
    if (groups.length < 3) return null;

    // Single-person clips keep the existing tight tracking: only engage when
    // a real group is on screen for a meaningful share of samples.
    const multiFaceSamples = groups.filter((g) => g.span > 0.02).length;
    if (multiFaceSamples < Math.max(3, groups.length * 0.25)) return null;

    // Window covers the widest group arrangement plus margin; never wider
    // than the source, never so narrow that it defeats the purpose.
    const maxSpan = Math.max(...groups.map((g) => g.span));
    const maxSpanY = Math.max(...groups.map((g) => g.spanY));
    const med = (vals: number[]) => {
      const v = [...vals].sort((a, b) => a - b);
      return v.length ? v[Math.floor(v.length / 2)] : 0;
    };
    const faceWMed = med(groups.map((g) => g.faceW).filter((w) => w > 0));
    const faceHMed = med(groups.map((g) => g.faceH).filter((h) => h > 0));
    const hasSize = faceWMed > 0 && faceHMed > 0;
    let windowW: number;
    let windowH: number | undefined;
    if (hasSize) {
      // Composition policy (judgment, not fixed aspect): width = face span +
      // margins scaled to face size; height = head extent + headroom/body
      // margin, clamped so the rendered band stays between ~34% and ~48% of
      // the 9:16 canvas. Bigger faces, both people still in frame.
      const xCover = maxSpan + Math.max(0.14, 6.0 * faceWMed);
      windowW = Math.min(0.92, Math.max(0.35, xCover));
      const winWPx = windowW * sourceWidth;
      const extentY = Math.max(...groups.map((g) => g.bottom - g.top));
      const desiredHPx = (extentY + 2.6 * faceHMed) * sourceHeight;
      // Floor raised 0.6 -> 0.72: seated/side-by-side subjects have small
      // head extents, and the low floor left the strip at ~34% of canvas
      // (blur-majority). 0.72 keeps such shots near ~40% band presence;
      // the 0.85 cap still bounds the band under ~48%.
      const winHPx = Math.min(sourceHeight, Math.min(Math.max(desiredHPx, winWPx * 0.72), winWPx * 0.85));
      windowH = winHPx / sourceHeight;
    } else {
      // No face size data: legacy fixed 4:3 window behavior, unchanged.
      const xCover = maxSpan * 1.9 + 0.1;
      const yCover = ((maxSpanY * 1.6 + 0.15) * sourceHeight) / (0.75 * sourceWidth);
      windowW = Math.min(0.92, Math.max(0.4, xCover, yCover));
    }

    // A mostly stationary two-shot should not chase detection noise at all.
    // Use a locked composition only when the robust center range fits inside
    // the extra body/movement margin. Larger translations retain tracking.
    if (hasSize) {
      const quantile = (a: number[], q: number) => {
        const sorted = [...a].sort((x, y) => x - y);
        return sorted[Math.floor((sorted.length - 1) * q)];
      };
      const xs = groups.map((g) => g.cx), ys = groups.map((g) => g.cy);
      const centerX = med(xs);
      const driftX = quantile(xs, 0.9) - quantile(xs, 0.1);
      const driftY = quantile(ys, 0.9) - quantile(ys, 0.1);
      if (driftX <= Math.max(0.10, 2.5 * faceWMed) && driftY <= Math.max(0.08, faceHMed)) {
        // Budget actual source-space room for the robust motion envelope,
        // including faces+shoulders/context, not just detected face centers.
        windowW = Math.min(0.92, Math.max(windowW, maxSpan + 6 * faceWMed + driftX));
        // Preserve the composition band's height when width grows, limited
        // by source pixels. No fake zoom or stretched people.
        windowH = Math.min(1, Math.max(windowH || 0, windowW * sourceWidth * 0.72 / sourceHeight));
        const cx = Math.min(1 - windowW / 2, Math.max(windowW / 2, centerX));
        const top = med(groups.map((g) => g.top - 0.9 * g.faceH));
        const cy = Math.min(1 - windowH / 2, Math.max(windowH / 2, top + windowH / 2));
        return { windowW, windowH, keyframes: groups.map((g) => ({ time: g.time, centerX: cx, centerY: cy })) };
      }
    }

    // Camera motion smoothing. Keyframes land every ~0.25s (4fps sampling)
    // and the filter interpolates linearly between them, so velocity is
    // piecewise-constant: any zigzag in the centers reads as judder (user
    // report: movement "not smooth"). Three stages: (1) a 7-tap Gaussian-ish
    // kernel over the raw centers, (2) a deadband that snaps sub-perceptual
    // deltas (<0.3% of frame, ~5px at 1728w) to the previous value, (3) a
    // velocity cap so the camera glides to large moves instead of snapping.
    // With face sizes the window is headroom-biased: its top sits ~0.9
    // face-heights above the highest head (eyes land in the band's upper
    // third), so centerY is the resulting window center, not the raw face
    // midpoint.
    const rawCX = groups.map((g) => g.cx);
    const rawCY = groups.map((g) => {
      if (windowH !== undefined && g.faceH > 0) {
        const top = g.top - 0.9 * g.faceH;
        return Math.min(1 - windowH / 2, Math.max(windowH / 2, top + windowH / 2));
      }
      return g.cy;
    });
    const KERNEL = [1, 3, 6, 8, 6, 3, 1];
    const smooth = (vals: number[]) =>
      vals.map((_, i) => {
        let acc = 0;
        let wsum = 0;
        for (let k = -3; k <= 3; k++) {
          const j = Math.min(vals.length - 1, Math.max(0, i + k));
          const w = KERNEL[k + 3];
          acc += vals[j] * w;
          wsum += w;
        }
        return acc / wsum;
      });
    const post = (vals: number[]) => {
      const sm = smooth(vals);
      const DEADBAND = 0.003;
      const MAXV = 0.12; // fraction of frame per second
      const out: number[] = [];
      for (let i = 0; i < sm.length; i++) {
        if (i === 0) {
          out.push(sm[0]);
          continue;
        }
        const dt = Math.max(0.05, groups[i].time - groups[i - 1].time);
        const prev = out[i - 1];
        const delta = sm[i] - prev;
        const capped = Math.abs(delta) < DEADBAND
          ? 0
          : Math.sign(delta) * Math.min(Math.abs(delta), MAXV * dt);
        out.push(prev + capped);
      }
      return out;
    };
    const smX = post(rawCX);
    const smY = post(rawCY);
    // Upsample with Catmull-Rom splines: the filtergraph interpolates
    // linearly between keyframes, so emitting denser keyframes along a smooth
    // curve removes the velocity step at each original 0.25s boundary.
    const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
      const t2 = t * t;
      const t3 = t2 * t;
      return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
    };
    const UPSAMPLE = 2;
    const keyframes: Array<{ time: number; centerX: number; centerY: number }> = [];
    for (let i = 0; i < groups.length; i++) {
      const t0 = groups[i].time;
      const t1 = i + 1 < groups.length ? groups[i + 1].time : t0;
      for (let u = 0; u < UPSAMPLE; u++) {
        const f = u / UPSAMPLE;
        if (i === groups.length - 1 && u > 0) break;
        const x0 = smX[Math.max(0, i - 1)], x1 = smX[i], x2 = smX[Math.min(smX.length - 1, i + 1)], x3 = smX[Math.min(smX.length - 1, i + 2)];
        const y0 = smY[Math.max(0, i - 1)], y1 = smY[i], y2 = smY[Math.min(smY.length - 1, i + 1)], y3 = smY[Math.min(smY.length - 1, i + 2)];
        // Clamp spline overshoot to this segment, then enforce the speed cap
        // on the emitted path too (not just the coarse samples).
        const time = t0 + f * (t1 - t0);
        const prev = keyframes[keyframes.length - 1];
        const bounded = (value: number, a: number, b: number, previous?: number) => {
          let v = Math.max(Math.min(a, b), Math.min(Math.max(a, b), value));
          if (prev && previous !== undefined) {
            const maxDelta = 0.12 * Math.max(0, time - prev.time);
            v = Math.max(previous - maxDelta, Math.min(previous + maxDelta, v));
          }
          return clamp01(v);
        };
        keyframes.push({ time,
          centerX: bounded(catmull(x0, x1, x2, x3, f), x1, x2, prev?.centerX),
          centerY: bounded(catmull(y0, y1, y2, y3, f), y1, y2, prev?.centerY),
        });
      }
    }

    return { keyframes, windowW, windowH };
  }

  /**
   * Blurred-backdrop group fit filter for single-view multi-person clips:
   * the full group stays visible inside a window cropped from the source and
   * scaled to the canvas width, over a blurred fill of the same footage
   * (CapCut-style fit). The crop window follows the group midpoint via the
   * same piecewise keyframe expressions the tight tracker uses.
   */
  public static buildGroupFitFilter(options: {
    keyframes: Array<{ time: number; centerX: number; centerY: number }>;
    windowW: number;
    /** Composition window height as a fraction of source height (from
     * computeGroupFrameGeometry when face sizes are known). Omit for the
     * legacy 4:3 window. */
    windowH?: number;
    sourceWidth: number;
    sourceHeight: number;
    canvasWidth?: number;
    canvasHeight?: number;
    /** Vertical placement of the foreground strip: 0 = top, 1 = bottom. */
    focusY?: number;
    /** Chain-safe embedding: see buildSplitPodcastFilter. */
    tag?: string;
  }): string {
    const {
      keyframes,
      windowW,
      windowH,
      sourceWidth,
      sourceHeight,
      canvasWidth = 1080,
      canvasHeight = 1920,
      focusY = AUTOMATIC_FIT_FOCUS_Y,
      tag,
    } = options;
    const gS = canvasWidth / 1080;

    // Composition window: 4:3, not the source's own wide aspect. A
    // source-aspect window on wide footage yields a thin strip users reject;
    // the 4:3 crop-with-fill is the pattern competitor tools ship for
    // both-people-visible single view (Opus "Fit"), and it covers upper
    // bodies instead of just faces.
    const winW = Math.round(windowW * sourceWidth);
    const winH = windowH !== undefined
      ? Math.min(sourceHeight, Math.max(1, Math.round(windowH * sourceHeight)))
      : Math.min(sourceHeight, Math.round(winW * 0.75));

    const kfs = [...keyframes]
      .filter((k) => Number.isFinite(k.time) && Number.isFinite(k.centerX))
      .sort((a, b) => a.time - b.time);
    // Retain the full timeline under the expression-size budget.
    if (kfs.length > 40) {
      const all = [...kfs];
      kfs.splice(0, kfs.length, ...Array.from({ length: 40 }, (_, i) => all[Math.round(i * (all.length - 1) / 39)]));
    }
    const piecewise = (vals: Array<{ time: number; v: number }>, last: number): string => {
      let expr = last.toFixed(4);
      for (let i = vals.length - 2; i >= 0; i--) {
        const k0 = vals[i];
        const k1 = vals[i + 1];
        const dt = Math.max(0.001, k1.time - k0.time);
        const dv = k1.v - k0.v;
        expr = `if(lte(t\\,${k1.time.toFixed(3)})\\,${k0.v.toFixed(4)}+(${dv.toFixed(4)})*(t-${k0.time.toFixed(3)})/${dt.toFixed(3)}\\,${expr})`;
      }
      return expr;
    };

    let cropX: string;
    let cropY: string;
    if (kfs.length === 0) {
      cropX = '(in_w-out_w)/2';
      cropY = '(in_h-out_h)/2';
    } else {
      const xExpr = piecewise(kfs.map((k) => ({ time: k.time, v: k.centerX })), kfs[kfs.length - 1].centerX);
      const yExpr = piecewise(kfs.map((k) => ({ time: k.time, v: k.centerY })), kfs[kfs.length - 1].centerY);
      cropX = `min(max(in_w*min(max(${xExpr}\\,0)\\,1)-out_w/2\\,0)\\,in_w-out_w)`;
      cropY = `min(max(in_h*min(max(${yExpr}\\,0)\\,1)-out_h/2\\,0)\\,in_h-out_h)`;
    }

    const L = (s: string) => (tag ? `${tag}_${s}_` : s);
    const inner =
      `split=2[${L('gbg')}][${L('gfg')}];` +
      `[${L('gbg')}]scale=${canvasWidth}:${canvasHeight}:force_original_aspect_ratio=increase,crop=${canvasWidth}:${canvasHeight},boxblur=${Math.round(25 * gS)}:5,eq=brightness=-0.15:contrast=0.95[${L('gb')}];` +
      `[${L('gfg')}]crop=${winW}:${winH}:'${cropX}':${cropY},scale=${canvasWidth}:-2[${L('gf')}];` +
      `[${L('gb')}][${L('gf')}]overlay=(W-w)/2:(H-h)*${focusY}`;

    if (tag) return inner;
    return `[0:v]${inner}[out]`;
  }

  /**
   * Generates FFmpeg filter expression for Dual-Speaker Podcast Split Layout (OpenShorts / Opus Clip style):
   * Stacks Speaker 1 on top (1080x960) and Speaker 2 on bottom (1080x960) into a 1080x1920 (9:16) frame,
   * with clean dividing line between speakers where captions rest.
   *
   * When per-speaker geometry (from computeSplitSpeakerGeometry) is supplied,
   * each panel zooms to the geometry's crop window around the measured face
   * position (x and y anchors); without it the legacy anchor-only behavior is
   * preserved byte-for-byte.
   */
  public static buildSplitPodcastFilter(options: {
    speaker1X?: number;
    speaker2X?: number;
    canvasWidth?: number;
    canvasHeight?: number;
    sourceWidth?: number;
    sourceHeight?: number;
    speaker1Geometry?: { x: number; y: number; windowW: number };
    speaker2Geometry?: { x: number; y: number; windowW: number };
    /** 'contain' fits each speaker's whole original camera region into their
     * panel (padding when the aspect differs) instead of a face-anchored
     * cover crop. User request: the full per-person facecam view must be
     * visible, not a punch-in. */
    splitFit?: 'cover' | 'contain';
    /** Actual on-screen boundary between the two camera regions (fraction of
     * source width), e.g. the split-screen divider. Falls back to the
     * speaker-anchor midpoint when unknown. Only used with splitFit=contain. */
    dividerX?: number;
    /** Chain-safe embedding (Pro editor graph): consumes the incoming stream
     * (no [0:v] prefix), ends UNLABELED so callers can keep appending filters,
     * and prefixes every link label with the tag. Must be unique per graph. */
    tag?: string;
  } = {}): string {
    const {
      speaker1X = 0.25,
      speaker2X = 0.75,
      canvasWidth = 1080,
      canvasHeight = 1920,
      sourceWidth = 1920,
      sourceHeight = 1080,
      speaker1Geometry,
      speaker2Geometry,
      splitFit = 'cover',
      dividerX,
      tag,
    } = options;

    const halfHeight = Math.round(canvasHeight / 2);
    const spk1XClamped = Math.min(0.9, Math.max(0.1, speaker1X));
    const spk2XClamped = Math.min(0.9, Math.max(0.1, speaker2X));

    const cropXExpr = (spkX: number) => `min(max(in_w*${spkX}-out_w/2\\,0)\\,in_w-out_w)`;
    const cropYExpr = (spkY: number) => `min(max(in_h*${spkY}-out_h/2\\,0)\\,in_h-out_h)`;
    // Scale so the geometry's window (fraction of source width) maps to the
    // panel width. Even height keeps yuv420p-compatible dimensions downstream.
    const scaledHeightFor = (windowW: number) => {
      const h = Math.round((sourceHeight * canvasWidth) / (Math.min(0.95, Math.max(0.05, windowW)) * sourceWidth));
      return Math.max(halfHeight, h % 2 === 0 ? h : h + 1);
    };

    const panelChain = (
      inputLabel: string,
      outputLabel: string | null,
      spkXClamped: number,
      geometry?: { x: number; y: number; windowW: number }
    ): string => {
      if (geometry) {
        const gx = Math.min(0.9, Math.max(0.1, geometry.x));
        const gy = Math.min(0.9, Math.max(0.1, geometry.y));
        return (
          `[${inputLabel}]scale=-1:${scaledHeightFor(geometry.windowW)}:force_original_aspect_ratio=increase,` +
          `crop=${canvasWidth}:${halfHeight}:'${cropXExpr(gx)}':'${cropYExpr(gy)}'` +
          (outputLabel ? `[${outputLabel}]` : '')
        );
      }
      // scale=-1:H fixes height=H and ignores force_original_aspect_ratio=increase
      // for width, so sources narrower than the panel (aspect < W/H, e.g. portrait
      // or square) scale to width < W and fail crop=W:H. Keep scale=-1:H for
      // panel-wider/landscape sources and scale=W:H:increase for narrower sources.
      const isWiderThanPanel = sourceWidth * halfHeight >= canvasWidth * sourceHeight;
      const scaleFilter = isWiderThanPanel
        ? `scale=-1:${halfHeight}:force_original_aspect_ratio=increase`
        : `scale=${canvasWidth}:${halfHeight}:force_original_aspect_ratio=increase`;
      return (
        `[${inputLabel}]${scaleFilter},` +
        `crop=${canvasWidth}:${halfHeight}:'${cropXExpr(spkXClamped)}':(in_h-out_h)/2` +
        (outputLabel ? `[${outputLabel}]` : '')
      );
    };

    // Contain mode: each panel shows the speaker's ENTIRE original camera
    // region (source edge to the detected divider), scaled to fit with black
    // padding when the region aspect differs from the panel. Nothing of the
    // original per-person view is cropped away.
    if (splitFit === 'contain') {
      const part = Number.isFinite(dividerX)
        ? Math.min(0.9, Math.max(0.1, Number(dividerX)))
        : (spk1XClamped + spk2XClamped) / 2;
      const containChain = (inputLabel: string, outputLabel: string | null, x0: number, x1: number) =>
        `[${inputLabel}]crop=in_w*${(x1 - x0).toFixed(4)}:in_h:in_w*${x0.toFixed(4)}:0,` +
        `scale=${canvasWidth}:${halfHeight}:force_original_aspect_ratio=decrease,` +
        `pad=${canvasWidth}:${halfHeight}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1` +
        (outputLabel ? `[${outputLabel}]` : '');
      if (tag) {
        return `split=2[${tag}s1][${tag}s2];` +
          containChain(`${tag}s1`, `${tag}top`, 0, part) + ';' +
          containChain(`${tag}s2`, `${tag}bot`, part, 1) + ';' +
          `[${tag}top][${tag}bot]vstack`;
      }
      return `[0:v]split=2[spk1][spk2];` +
        containChain('spk1', 'v_top', 0, part) + ';' +
        containChain('spk2', 'v_bot', part, 1) + ';' +
        `[v_top][v_bot]vstack[out]`;
    }

    if (tag) {
      return `split=2[${tag}s1][${tag}s2];` +
        panelChain(`${tag}s1`, `${tag}top`, spk1XClamped, speaker1Geometry) + ';' +
        panelChain(`${tag}s2`, `${tag}bot`, spk2XClamped, speaker2Geometry) + ';' +
        `[${tag}top][${tag}bot]vstack`;
    }

    return `[0:v]split=2[spk1][spk2];` +
      panelChain('spk1', 'v_top', spk1XClamped, speaker1Geometry) + ';' +
      panelChain('spk2', 'v_bot', spk2XClamped, speaker2Geometry) + ';' +
      `[v_top][v_bot]vstack[out]`;
  }

  /**
   * Generates FFmpeg filter expression for 9:16 Blurred Background (General / B-roll mode):
   * Used when no face is detected or for screen recordings / nature / animations.
   * Blurs and darkens the 9:16 background, and overlays the crisp 16:9 source centered.
   */
  public static buildBlurBackgroundFilter(options: {
    canvasWidth?: number;
    canvasHeight?: number;
    blurRadius?: number;
    brightness?: number;
    /** Chain-safe embedding: see buildSplitPodcastFilter. */
    tag?: string;
  } = {}): string {
    const {
      canvasWidth = 1080,
      canvasHeight = 1920,
      blurRadius: blurRadiusDesign = 25,
      brightness = -0.15,
      tag,
    } = options;
    const blurRadius = Math.round(blurRadiusDesign * (canvasWidth / 1080));

    if (tag) {
      return `split=2[${tag}bg][${tag}fg];` +
        `[${tag}bg]scale=${canvasWidth}:${canvasHeight}:force_original_aspect_ratio=increase,crop=${canvasWidth}:${canvasHeight},boxblur=${blurRadius}:5,eq=brightness=${brightness}:contrast=0.95[${tag}b];` +
        `[${tag}fg]scale=${canvasWidth}:-1:force_original_aspect_ratio=decrease[${tag}f];` +
        `[${tag}b][${tag}f]overlay=(W-w)/2:(H-h)/2`;
    }

    return `[0:v]split=2[bg][fg];` +
      `[bg]scale=${canvasWidth}:${canvasHeight}:force_original_aspect_ratio=increase,crop=${canvasWidth}:${canvasHeight},boxblur=${blurRadius}:5,eq=brightness=${brightness}:contrast=0.95[v_blur];` +
      `[fg]scale=${canvasWidth}:-1:force_original_aspect_ratio=decrease[v_fg];` +
      `[v_blur][v_fg]overlay=(W-w)/2:(H-h)/2[out]`;
  }

  /**
   * Analyzes face tracking samples and selects the optimal layout mode:
   * - 'blur': If >= 70% of frames have no faces (B-roll, landscape, animation, graphic)
   * - 'split': If two distinct persistent speakers on left (x <= 0.45) and right (x >= 0.55)
   * - 'screencast': If explicitly requested or screencast detected
   * - 'track': Default active speaker tracking
   */
  /** Geometric crowd evidence only, not a semantic activity classifier.
   * Four or more concurrent faces in a majority of samples cannot establish a
   * two-person conversation. Keep the whole scene instead of picking extremes.
   */
  public static isCrowdScene(samples: ReframeSample[]): boolean {
    return Array.isArray(samples) && samples.length > 0 &&
      samples.filter(s=>(s.faces||[]).filter(f=>Number.isFinite(f.width*f.height)&&f.width>0&&f.height>0).length>=4).length / samples.length >= .5;
  }

  /**
   * Shared split-layout eligibility gate (used by determineOptimalLayoutMode and
   * layoutPickerService). Requires geometric crowd safety, strictly 2 concurrent
   * faces (>= 0.1% frame area), spatial separation, comparable face sizes (>= 0.25
   * area ratio), and sustained simultaneous presence (>= 35% of samples, >= 2
   * frames) of the same persistent track_id pair across cut boundaries.
   */
  public static evaluateSplitEligibility(
    samples: ReframeSample[],
    sceneCuts: number[] = []
  ): { eligible: boolean; speaker1X?: number; speaker2X?: number; pairRatio: number } {
    if (!Array.isArray(samples) || samples.length === 0 || this.isCrowdScene(samples)) {
      return { eligible: false, pairRatio: 0 };
    }

    const needsAssociation =
      sceneCuts.length > 0 ||
      samples.some((s) => (s.faces || []).some((f) => !f.track_id));

    const workingSamples: ReframeSample[] = needsAssociation
      ? samples.map((s) => ({
          time: s.time,
          faces: (s.faces || []).map((f) => ({ ...f })),
        }))
      : samples;

    if (needsAssociation) {
      this.associateTracks(workingSamples, 0.35, sceneCuts);
    }

    const pairCounts = new Map<string, { leftXs: number[]; rightXs: number[] }>();

    for (const sample of workingSamples) {
      const validFaces = (sample.faces || []).filter(
        (f) => Number.isFinite(f.width * f.height) && f.width * f.height >= 0.001
      );
      if (validFaces.length !== 2) continue;

      const sorted = [...validFaces].sort((a, b) => a.center_x - b.center_x);
      const leftFace = sorted[0];
      const rightFace = sorted[1];

      if (
        leftFace.center_x > 0.45 ||
        rightFace.center_x < 0.55 ||
        rightFace.center_x - leftFace.center_x < 0.30
      ) {
        continue;
      }

      const areaL = leftFace.width * leftFace.height;
      const areaR = rightFace.width * rightFace.height;
      const maxArea = Math.max(areaL, areaR);
      if (maxArea <= 0 || Math.min(areaL, areaR) / maxArea < 0.25) {
        continue;
      }

      const idL = leftFace.track_id;
      const idR = rightFace.track_id;
      if (!idL || !idR || idL === idR) continue;

      const pairKey = idL < idR ? `${idL}::${idR}` : `${idR}::${idL}`;
      let entry = pairCounts.get(pairKey);
      if (!entry) {
        entry = { leftXs: [], rightXs: [] };
        pairCounts.set(pairKey, entry);
      }
      entry.leftXs.push(leftFace.center_x);
      entry.rightXs.push(rightFace.center_x);
    }

    let bestPair: { leftXs: number[]; rightXs: number[] } | null = null;
    for (const entry of pairCounts.values()) {
      if (!bestPair || entry.leftXs.length > bestPair.leftXs.length) {
        bestPair = entry;
      }
    }

    if (!bestPair) {
      return { eligible: false, pairRatio: 0 };
    }

    const pairRatio = bestPair.leftXs.length / workingSamples.length;
    if (bestPair.leftXs.length < 2 || pairRatio < 0.35) {
      return { eligible: false, pairRatio };
    }

    const avgLeft = bestPair.leftXs.reduce((a, b) => a + b, 0) / bestPair.leftXs.length;
    const avgRight = bestPair.rightXs.reduce((a, b) => a + b, 0) / bestPair.rightXs.length;
    return {
      eligible: true,
      speaker1X: Math.round(avgLeft * 100) / 100,
      speaker2X: Math.round(avgRight * 100) / 100,
      pairRatio,
    };
  }

  public static determineOptimalLayoutMode(
    samples: ReframeSample[],
    options: { isScreencastHint?: boolean; preferredMode?: ReframeLayoutMode; fallbackMode?: ReframeLayoutMode; sceneCuts?: number[] } = {}
  ): { layoutMode: ReframeLayoutMode; speaker1X?: number; speaker2X?: number } {
    if (options.preferredMode) {
      return { layoutMode: options.preferredMode };
    }
    if (options.isScreencastHint) {
      return { layoutMode: 'screencast' };
    }

    // Measurement unavailable: use the caller's fallback hint (e.g. a genre
    // recommendation) when provided, else the historical 'blur' default.
    if (!Array.isArray(samples) || samples.length === 0) {
      return { layoutMode: options.fallbackMode ?? 'blur' };
    }

    if (this.isCrowdScene(samples)) return { layoutMode: 'blur' };
    let noFaceFrames = 0;

    for (const sample of samples) {
      const faces = sample.faces || [];
      if (faces.length === 0) {
        noFaceFrames++;
      }
    }

    if (noFaceFrames / samples.length >= 0.70) {
      return { layoutMode: 'blur' };
    }

    const splitEval = this.evaluateSplitEligibility(samples, options.sceneCuts);
    if (splitEval.eligible) {
      return {
        layoutMode: 'split',
        speaker1X: splitEval.speaker1X,
        speaker2X: splitEval.speaker2X,
      };
    }

    // Anchorability check: 'track' tight-crops around the dominant face. A
    // clip should only commit to that crop when an anchorable subject (a face
    // occupying at least TRACK_ANCHOR_MIN_FACE_AREA of the frame) is present
    // in at least half the samples. Measured 15 Nov 2026 on the NASA Moon
    // Base window: only 25% of samples had any face >= 2% of frame (distant
    // people in wide shots), and the resulting tight crop clipped source
    // title text at both edges; fitting the full frame is the right call
    // there. A global median was rejected: it hides mixed-shot clips where a
    // close subject is present for most of the runtime. Two-shot split above
    // is position-based and intentionally unaffected.
    let anchorableSamples = 0;
    for (const sample of samples) {
      const hasAnchor = (sample.faces || []).some((f) => {
        const a = f.width * f.height;
        return Number.isFinite(a) && a >= SmartReframeService.TRACK_ANCHOR_MIN_FACE_AREA;
      });
      if (hasAnchor) anchorableSamples++;
    }
    if (anchorableSamples / samples.length < SmartReframeService.TRACK_ANCHOR_MIN_SAMPLE_RATIO) {
      return { layoutMode: 'blur' };
    }

    return { layoutMode: 'track' };
  }

  /**
   * Estimates credible two-speaker anchor positions from CV samples for the
   * split layout's speaker-centered crop windows. Deliberately looser than
   * the split LAYOUT decision: that decision gates an AUTOMATIC layout change
   * (20% prevalence, left <= 0.45 / right >= 0.55 / separation >= 0.30), while
   * anchors are a starting point for a layout the user explicitly picked and
   * can adjust with the panel sliders - they only need a persistent
   * left-of-center vs right-of-center pair (separation >= 0.15, comfortably
   * above the caption-zone 0.08 distinguishability floor). Measured 16 Nov
   * 2026 on the TOS two-shot fixture: speakers at 0.31/0.59 (separation
   * 0.28) miss the decision rule but are exactly the anchors a manual Split
   * pick needs. Requires >= 2 qualifying samples so a single stray detection
   * cannot fabricate anchors. Returns null when no credible two-speaker
   * geometry exists (single-subject, same-side pairs, faceless clips), in
   * which case callers keep the symmetric defaults.
   */
  public static estimateSpeakerAnchors(
    samples: ReframeSample[]
  ): { speaker1X: number; speaker2X: number } | null {
    if (!Array.isArray(samples) || samples.length === 0) return null;
    const leftFaceXs: number[] = [];
    const rightFaceXs: number[] = [];
    for (const sample of samples) {
      const faces = sample.faces || [];
      if (faces.length < 2) continue;
      const sorted = [...faces].sort((a, b) => a.center_x - b.center_x);
      const leftFace = sorted[0];
      const rightFace = sorted[sorted.length - 1];
      if (leftFace.center_x < 0.5 && rightFace.center_x > 0.5 && (rightFace.center_x - leftFace.center_x) >= 0.15) {
        leftFaceXs.push(leftFace.center_x);
        rightFaceXs.push(rightFace.center_x);
      }
    }
    if (leftFaceXs.length < 2) return null;
    const avgLeft = leftFaceXs.reduce((a, b) => a + b, 0) / leftFaceXs.length;
    const avgRight = rightFaceXs.reduce((a, b) => a + b, 0) / rightFaceXs.length;
    return {
      speaker1X: Math.round(avgLeft * 100) / 100,
      speaker2X: Math.round(avgRight * 100) / 100,
    };
  }

  /**
   * Minimum face area (fraction of frame) that qualifies a detection as a
   * crop-anchorable subject. 0.02 = 2% of frame. PROVISIONAL heuristic
   * (15 Nov 2026): chosen from the NASA Moon Base window (75th percentile
   * sample-max area 2.05% for wide documentary shots), not from a measured
   * talking-head distribution; revisit with broader evidence.
   */
  private static readonly TRACK_ANCHOR_MIN_FACE_AREA = 0.02;
  /**
   * Minimum fraction of samples that must contain an anchorable subject
   * before 'track' commits the whole clip to a tight crop.
   */
  private static readonly TRACK_ANCHOR_MIN_SAMPLE_RATIO = 0.5;

  /**
   * Provenance-aware layout resolution (see CropConfig.layout_mode_source):
   * - user-chosen and legacy/unknown-provenance crop layouts stay authoritative.
   * - a genre-recommended layout (auto-stamped at analysis time, or the project
   *   genre profile's recommendedLayoutMode) is only a hint: measured
   *   content-aware detection decides when samples exist. Exception: 'screencast'
   *   engages when the hint exists AND analysis found a static facecam track (the
   *   geometric screen-with-facecam signal) AND measurement did not find a
   *   two-shot conversation. Faceless sources (documentary, B-roll, pure
   *   gameplay) no longer inherit split_stacked duplication from a genre label.
   */
  public static computeContentFramingDecision(args: {genre?:string|null;samples:ReframeSample[];explicitMode?:ReframeLayoutMode}):ContentFramingDecision {
    const measured=this.determineOptimalLayoutMode(args.samples);
    return chooseContentFraming({genre:args.genre,measuredMode:measured.layoutMode,explicitMode:args.explicitMode,
      sampleCount:args.samples.length,crowd:this.isCrowdScene(args.samples),possibleEmbeddedCamera:!!this.findStaticFacecamTrack(args.samples),
      hasAnchorableFace:args.samples.filter(s=>s.faces.some(f=>f.width*f.height>=this.TRACK_ANCHOR_MIN_FACE_AREA)).length/Math.max(1,args.samples.length)>=.5});
  }

  public static resolveLayoutWithProvenance(args: {
    cropLayoutMode?: ReframeLayoutMode;
    cropLayoutSource?: 'genre_recommendation' | 'user' | 'legacy_unknown' | 'auto';
    genrePreferredLayoutMode?: ReframeLayoutMode;
    samples: ReframeSample[];
    facecamSuggestionPresent: boolean;
    sceneCuts?: number[];
  }): { layoutMode: ReframeLayoutMode; speaker1X?: number; speaker2X?: number } {
    const { cropLayoutMode, cropLayoutSource, genrePreferredLayoutMode, samples, facecamSuggestionPresent, sceneCuts } = args;
    const cropAuthoritative = !!cropLayoutMode && cropLayoutSource !== 'genre_recommendation' && cropLayoutSource !== 'auto';
    if (cropAuthoritative) {
      return this.determineOptimalLayoutMode(samples, {
        preferredMode: cropLayoutMode,
        fallbackMode: genrePreferredLayoutMode,
        sceneCuts,
      });
    }
    const genreHint = cropLayoutMode ?? genrePreferredLayoutMode;
    const measured = this.determineOptimalLayoutMode(samples, { fallbackMode: genreHint, sceneCuts });
    // A static facecam track is the screen-with-facecam signal; when it is
    // present the genre hint engages for any measured single-subject outcome.
    // 'track' covers the large-facecam case; 'blur' covers the SMALL static
    // facecam (verified 15 Nov 2026 with a synthetic fixture: a 0.55%-of-frame
    // static face over animated content measures 'blur' under the anchor rule,
    // which is exactly the typical gameplay capture). Only a measured two-shot
    // conversation ('split') overrides the hint. Documentary/B-roll footage is
    // unaffected because findStaticFacecamTrack returns null there (verified
    // on the NASA Moon Base window).
    if (
      genreHint === 'screencast' &&
      Array.isArray(samples) &&
      samples.length > 0 &&
      facecamSuggestionPresent &&
      measured.layoutMode !== 'split'
    ) {
      return { layoutMode: 'screencast' };
    }
    return measured;
  }

  /**
   * Unified dispatcher for smart reframe layout filters.
   */
  public static buildLayoutCropFilter(options: {
    layoutMode?: ReframeLayoutMode;
    aspectRatio: ClipAspectRatio;
    keyframes?: ReframeKeyframe[];
    sourceWidth: number;
    sourceHeight: number;
    duration: number;
    speaker1X?: number;
    speaker2X?: number;
    /** Per-speaker zoom/anchor geometry for the split layout, from
     * computeSplitSpeakerGeometry. Omitted keeps the legacy split framing. */
    splitGeometry?: {
      speaker1: { x: number; y: number; windowW: number };
      speaker2: { x: number; y: number; windowW: number };
    } | null;
    /** Forwarded to buildSplitPodcastFilter: 'contain' fits each speaker's
     * full original camera region (padded) instead of a face-anchored crop. */
    splitFit?: 'cover' | 'contain';
    /** Actual split-screen divider position (fraction of source width). */
    splitDividerX?: number;
    /** Group framing for single-view multi-person clips, from
     * computeGroupFrameGeometry. When present for the track layout in 9:16,
     * the whole group stays visible (blur-fill fit) instead of tight
     * single-subject tracking that cuts people at the edges. */
    groupFrame?: {
      keyframes: Array<{ time: number; centerX: number; centerY: number }>;
      windowW: number;
      windowH?: number;
    } | null;
    screencastMode?: 'split_stacked' | 'circular_inset' | 'rounded_card_inset';
    screencastInsetPosition?: 'bottom_right' | 'bottom_left' | 'top_right' | 'top_left';
    screencastInsetDiameter?: number;
    screencastScreenRatio?: number;
    screencastBackground?: 'black' | 'blur';
    screencastFacecamBox?: { x: number; y: number; w: number; h: number };
    /** Chain-safe embedding (Pro editor graph): see buildSplitPodcastFilter. */
    tag?: string;
    /** Export resolution scale over the 1080-class design canvas (1 = legacy). */
    canvasScale?: number;
  }): string {
    const {
      canvasScale = 1,
      layoutMode = 'track',
      aspectRatio,
      keyframes = [],
      sourceWidth,
      sourceHeight,
      duration,
      speaker1X,
      speaker2X,
      splitGeometry,
      splitFit,
      splitDividerX,
      screencastMode = 'split_stacked',
      screencastInsetPosition,
      screencastInsetDiameter,
      screencastScreenRatio,
      screencastBackground,
      screencastFacecamBox,
      groupFrame,
      tag,
    } = options;
    const lc = canvasDims('9:16', canvasScale);

    if (aspectRatio === '9:16' && (layoutMode === 'track' || !layoutMode) && groupFrame && groupFrame.keyframes.length > 0) {
      return this.buildGroupFitFilter({
        keyframes: groupFrame.keyframes,
        windowW: groupFrame.windowW,
        windowH: groupFrame.windowH,
        sourceWidth,
        sourceHeight,
        canvasWidth: lc.width,
        canvasHeight: lc.height,
        tag,
      });
    }

    if (aspectRatio === '9:16') {
      if (layoutMode === 'split') {
        return this.buildSplitPodcastFilter({
          speaker1X,
          speaker2X,
          canvasWidth: lc.width,
          canvasHeight: lc.height,
          sourceWidth,
          sourceHeight,
          speaker1Geometry: splitGeometry?.speaker1,
          speaker2Geometry: splitGeometry?.speaker2,
          splitFit,
          dividerX: splitDividerX,
          tag,
        });
      }

      if (layoutMode === 'blur') {
        return this.buildBlurBackgroundFilter({
          canvasWidth: lc.width,
          canvasHeight: lc.height,
          tag,
        });
      }

      if (layoutMode === 'screencast') {
        return this.buildScreencastFilter({
          mode: screencastMode,
          insetPosition: screencastInsetPosition,
          insetDiameter: screencastInsetDiameter,
          screenRatio: screencastScreenRatio,
          background: screencastBackground,
          facecamBox: screencastFacecamBox,
          canvasWidth: lc.width,
          canvasHeight: lc.height,
          tag,
        });
      }
    }

    // Default 'track' mode uses smoothed keyframe camera pan
    return this.buildSmartCropFilter(keyframes, aspectRatio, sourceWidth, sourceHeight, duration, canvasScale);
  }

  /**
   * Finds the Python executable to invoke for local CV analysis.
   */
  public static getPythonPath(): string {
    if (process.env.PYTHON_PATH && fs.existsSync(process.env.PYTHON_PATH)) {
      return process.env.PYTHON_PATH;
    }
    // Check project venvs and embedded python distributions (Windows and POSIX)
    const candidates = [
      path.resolve(process.cwd(), 'python_embed/python.exe'),
      path.resolve(process.cwd(), 'server/python_embed/python.exe'),
      path.resolve(process.cwd(), '../server/python_embed/python.exe'),
      path.resolve(process.cwd(), 'server/python/.venv/Scripts/python.exe'),
      path.resolve(process.cwd(), 'python/.venv/Scripts/python.exe'),
      path.resolve(process.cwd(), 'server/python/.venv/bin/python'),
      path.resolve(process.cwd(), 'python/.venv/bin/python'),
      path.resolve(process.cwd(), '../server/python/.venv/bin/python'),
      'python3',
      'python',
    ];

    for (const c of candidates) {
      if ((c.includes('/') || c.includes('\\')) && fs.existsSync(c)) {
        return c;
      }
    }
    return 'python3';
  }

  /**
   * Bounded face/person load and blank-inference capability, not video accuracy.
   * Cached for 60 seconds and invalidated on configured model file identity;
   * a single process is owned at a time, also across configuration changes.
   * Advisory only on /ready, independent of database readiness.
   */
  public static async checkReframeRuntime(force = false): Promise<ReframeRuntimeCapability> {
    const defaultYuNetModel = path.resolve(path.dirname(
      ['server/python/reframe_runtime_probe.py','python/reframe_runtime_probe.py','../server/python/reframe_runtime_probe.py']
        .map(p=>path.resolve(process.cwd(),p)).find(p=>fs.existsSync(p)) || 'server/python/reframe_runtime_probe.py'
    ), 'models/face_detection_yunet_2023mar.onnx');
    const identity=JSON.stringify([this.getPythonPath(),process.env.SMART_REFRAME_FACE_DETECTOR||'yunet',process.env.SMART_REFRAME_YUNET_THRESHOLD||'0.6',
      ...['SMART_REFRAME_YUNET_MODEL','SMART_REFRAME_PERSON_MODEL'].map(key=>{
        const value=process.env[key]||(key==='SMART_REFRAME_YUNET_MODEL'?defaultYuNetModel:'');if(!value)return [key,''];
        try{const st=fs.statSync(value);return [key,value,st.size,st.mtimeMs,st.ctimeMs,st.ino];}catch{return [key,value,'missing'];}
      })]);
    if(this.reframeRuntimeCheck&&this.reframeRuntimePending&&this.reframeRuntimeIdentity!==identity){
      await this.reframeRuntimeCheck;
      return this.checkReframeRuntime(force);
    }
    if(this.reframeRuntimeCheck&&this.reframeRuntimeIdentity===identity&&
       (this.reframeRuntimePending||(!force&&Date.now()-this.reframeRuntimeCheckedAt<60000)))return this.reframeRuntimeCheck;
    this.reframeRuntimeIdentity=identity;this.reframeRuntimeCheckedAt=Date.now();this.reframeRuntimePending=true;
    this.reframeRuntimeCheck = (async () => {
      const pythonPath = this.getPythonPath();
      try {
        const scriptPath = ['server/python/reframe_runtime_probe.py','python/reframe_runtime_probe.py','../server/python/reframe_runtime_probe.py']
          .map(p=>path.resolve(process.cwd(),p)).find(p=>fs.existsSync(p));
        if(!scriptPath)throw Error('Local detector runtime probe is missing.');
        const result = process.platform==='linux'
          ? await supervisedExecFile(pythonPath,[scriptPath],{timeoutMs:8000,maxBuffer:16384})
          : await execFileAsync(pythonPath,[scriptPath],{timeout:8000,killSignal:'SIGKILL',maxBuffer:16384});
        const capability=JSON.parse(result.stdout.trim());
        const scope='local-face-person-load-and-blank-inference-only';
        if(typeof capability?.available!=='boolean'||!['available','unavailable'].includes(capability.base)||
           !['haar','yunet'].includes(capability.face?.kind)||capability.person?.kind!=='nanodet'||capability.scope!==scope||
           !['available','unavailable'].includes(capability.face?.status)||
           !['available','unavailable','not-configured'].includes(capability.person?.status)||
           capability.available!==(capability.base==='available'&&capability.face.status==='available'&&capability.person.status!=='unavailable'))throw Error('Invalid local detector capability response.');
        const runtime:ReframeRuntimeCapability={available:capability.available,pythonPath,base:capability.base,
          face:{kind:capability.face.kind,status:capability.face.status},person:{kind:'nanodet',status:capability.person.status},
          scope,...(!capability.available?{detail:'Local face/person detector failed load or blank inference.'}:{})};
        logger.info('[SmartReframe] Local face/person runtime capability',runtime);
        return runtime;
      } catch {
        logger.warn('[SmartReframe] Local face/person detector runtime probe failed or exceeded its budget.');
        return { available: false, pythonPath, detail:'Local detector runtime probe failed or exceeded its 8-second budget.' };
      }
    })();
    const pending=this.reframeRuntimeCheck;
    void pending.finally(()=>{if(this.reframeRuntimeCheck===pending)this.reframeRuntimePending=false;});
    return pending;
  }
  private static reframeRuntimeIdentity='';
  private static reframeRuntimeCheckedAt=0;
  private static reframeRuntimePending=false;
  private static reframeRuntimeCheck: Promise<ReframeRuntimeCapability> | null = null;

  /**
   * Invokes Python face detection script via execFile with strict timeout and input isolation.
   */
  public static async runCvAnalyzer(
    videoPath: string,
    sampleFps = 4.0,
    startSec = 0.0,
    durationSec = 0.0,
    timeoutMs = 120000,
    maxSamples = 600,
    discoverShortAutoCuts = false,
    discoverShortAutoText = false,
    signal?:AbortSignal
  ): Promise<{
    source_width: number;
    source_height: number;
    source_fps: number;
    duration: number;
    sample_fps: number;
    sample_count: number;
    scene_cuts?: number[];
    protected_content_regions?: Array<{start:number;end:number;x:number;y:number;width:number;height:number;confidence:number}>;
    person_detector?: string | null;
    measured_capabilities?: MeasuredReframeCapabilities;
    face_resolution_passes?:number[][]|null;
    scene_cut_discovery?:{mode:string;status:string;reason?:string;duration_seconds:number;frame_budget?:number;budget?:{unit:string;max_pixel_frames:number;max_duration_seconds:number;max_width?:number;max_height?:number;max_fps?:number;pixel_frames:number|null;source_width?:number;source_height?:number;source_fps?:number;note?:string}};
    source_text_detector?:string|null;
    source_text_coverage?: {status:string;detectors:string[];sample_count:number;max_unsampled_gap_seconds:number;region_count:number;absence_means:string;limitations:string[]};
    scene_cut_evidence?: Array<{ time: number; coarse_time: number; refined: boolean; uncertainty_seconds?: number; correlation?: number;method?:string }>;
    samples: ReframeSample[];
  }> {
    if (!fs.existsSync(videoPath)) {
      const err = new Error(`Video file not found for smart reframe: ${videoPath}`);
      (err as any).code = 'FILE_NOT_FOUND';
      throw err;
    }

    const scriptCandidates = [
      path.resolve(process.cwd(), 'server/python/smart_reframe.py'),
      path.resolve(process.cwd(), 'python/smart_reframe.py'),
      path.resolve(process.cwd(), '../server/python/smart_reframe.py'),
    ];

    const scriptPath = scriptCandidates.find((s) => fs.existsSync(s));

    if (!scriptPath) {
      const err = new Error(`Smart reframe Python script not found at candidate locations: ${scriptCandidates.join(', ')}`);
      (err as any).code = 'SCRIPT_NOT_FOUND';
      throw err;
    }

    const pythonBin = this.getPythonPath();
    const inputPayload = JSON.stringify({
      videoPath,
      sampleFps,
      startSec,
      durationSec,
      maxSamples,
      discoverShortAutoCuts,
      discoverShortAutoText,
    });

    let stdout:string;
    try {
      // Linux owns the whole process group and verifies exit before callers
      // clean sources or, in a future integrated gate, release capacity.
      const result=process.platform==='linux'
        ? await supervisedExecFile(pythonBin,[scriptPath],{input:inputPayload,timeoutMs,maxBuffer:10*1024*1024,signal})
        : await new Promise<{stdout:string;stderr:string}>((resolve,reject)=>{
          const child=execFile(pythonBin,[scriptPath],{timeout:timeoutMs,killSignal:'SIGKILL',maxBuffer:10*1024*1024,signal},(error,stdout,stderr)=>error?reject(error):resolve({stdout,stderr}));
          child.stdin?.on('error',()=>{});child.stdin?.end(inputPayload);
        });
      stdout=result.stdout;
    } catch(error:any) {
      if(error.code==='PROCESS_TIMEOUT'||(process.platform!=='linux'&&error.killed&&error.signal==='SIGKILL'))throw Object.assign(Error(`Smart reframe analysis timed out after ${timeoutMs/1000}s`),{code:'REFRAME_ANALYSIS_TIMEOUT',cause:error});
      if(error.code==='ABORT_ERR'&&signal?.aborted)throw Object.assign(Error('Work was cancelled.'),{code:'WORK_CANCELLED'});
      if(['WORK_CANCELLED','PROCESS_STOP_UNVERIFIED','SUPERVISION_UNAVAILABLE'].includes(error.code))throw error;
      logger.error('[SmartReframe] Python CV analyzer failed',{error:error.message});
      throw Object.assign(Error(`Computer vision analyzer failed: ${error.message}`),{code:'CV_ANALYZER_FAILED',cause:error});
    }
    let result:any;
    try{result=JSON.parse(stdout.trim());if(result===null)throw Error('CV result is null.');}
    catch(error:any){throw Object.assign(Error(`Failed to parse CV analyzer output: ${error.message}`),{code:'MALFORMED_CV_OUTPUT'});}
    if(result.status!=='ok')throw Object.assign(Error(result.error_message||'CV Analyzer returned error status'),{code:result.error_code||'CV_ANALYZER_ERROR'});
    return result;
  }

  /**
   * Main entry point to perform smart reframe analysis for a clip.
   * Acquires clip lock, downloads source, runs CV, extracts keyframes, and persists to DB.
   */
  public static async analyzeClipFraming(clipId:string,userId:string,options:SmartReframeOptions & {localSourcePath?:string;sourceReceipt?:SourceObjectReceipt}={}):Promise<ReframeTrackRecord>{
    return workLifecycle.run('smart-reframe',()=>this.executeClipFraming(clipId,userId,options));
  }
  private static async executeClipFraming(
    clipId: string,
    userId: string,
    options: SmartReframeOptions & { localSourcePath?: string;sourceReceipt?:SourceObjectReceipt } = {}
  ): Promise<ReframeTrackRecord> {
    if(options.signal?.aborted)throw options.signal.reason||Object.assign(Error('Analysis cancelled.'),{code:'WORK_CANCELLED'});
    if (!isMongoConfigured) {
      const err = new Error('Database service is not configured.');
      (err as any).code = 'SERVICE_UNAVAILABLE';
      throw err;
    }

    // 1. Lock check: prevent concurrent analyses for same clip
    if (activeReframeAnalysisSet.has(clipId)) {
      const err = new Error('Smart reframe analysis is already active for this clip.');
      (err as any).code = 'REFRAME_ANALYSIS_ACTIVE';
      throw err;
    }

    activeReframeAnalysisSet.add(clipId);

    const tempTag = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const tempDir = path.join(os.tmpdir(), `vireo-reframe-${clipId}-${tempTag}`);
    let stopVerified=true;

    try {
      // 2. Fetch clip and verify ownership
      const { data: clip, error: clipErr } = await dataRepository
        .from('clips')
        .select('*')
        .eq('id', clipId)
        .maybeSingle();

      if (clipErr || !clip) {
        const err = new Error('Clip not found.');
        (err as any).code = 'CLIP_NOT_FOUND';
        throw err;
      }

      if (clip.user_id !== userId) {
        const err = new Error('Access denied: You do not own this clip.');
        (err as any).code = 'ACCESS_DENIED';
        throw err;
      }

      if (!clip.source_storage_path) {
        const err = new Error('Clip does not have an associated source video.');
        (err as any).code = 'SOURCE_VIDEO_NOT_FOUND';
        throw err;
      }

      // Phase 3b: resolve the project's genre profile so reframe tuning (dead
      // zone, velocity cap, smoothing) and layout preference follow the content
      // type. Explicit per-call options and the user's own layout choice win.
      let genreReframe: ReturnType<typeof resolveGenreReframeOptions> = {};
      let sourceGenre: string | null = null;
      let genrePreferences:any;
      let genreTranscriptIdentity:string|undefined;
      try {
        if (clip.project_id) {
          const { data: proj } = await dataRepository
            .from('projects')
            .select('clip_preferences')
            .eq('id', clip.project_id)
            .maybeSingle();
          genrePreferences=(proj as any)?.clip_preferences;
          if(clip.crop_config?.effective_genre){const{data:transcript}=await dataRepository.from('transcripts').select('*').eq('project_id',clip.project_id).maybeSingle();genreTranscriptIdentity=transcript?transcriptContentIdentity(transcript):undefined;}
        }
      } catch (genreErr: any) {
        logger.warn(`[SmartReframe] Genre profile resolution skipped: ${genreErr.message}`);
      }

      fs.mkdirSync(tempDir, { recursive: true });
      // Reuse the render's already-downloaded source when provided (avoids a
      // second full-source download during render-time auto-generation).
      const localSourcePath = options.localSourcePath ?? path.join(tempDir, 'source.mp4');

      // 3. Download source video to temp location
      logger.info(`[SmartReframe] Downloading source video from Storage for clip ${clipId}: ${clip.source_storage_path}`);
      let sourceReceipt:SourceObjectReceipt|undefined;
      if (!options.localSourcePath || !fs.existsSync(options.localSourcePath)) {
        const downloaded=await downloadObjectToFile('source', clip.source_storage_path, localSourcePath,{requireSnapshotReceipt:true});
        sourceReceipt=downloaded.sourceReceipt;
      }

      const analyzedSourceSha256 = await computeFileStreamSha256(localSourcePath);
      if(options.localSourcePath&&options.sourceReceipt&&sourceObjectReceiptMatches(options.sourceReceipt,clip.source_storage_path,{size:fs.statSync(localSourcePath).size,etag:options.sourceReceipt.etag},analyzedSourceSha256))sourceReceipt=options.sourceReceipt;

      if(clip.crop_config?.effective_genre&&genreTranscriptIdentity!==clip.crop_config.effective_genre.transcriptSha256)throw Object.assign(Error('Selection transcript changed before reframe.'),{code:'GENRE_SELECTION_STALE'});
      sourceGenre=resolveClipReframeGenre(genrePreferences,clip,analyzedSourceSha256)??null;
      genreReframe=resolveGenreReframeOptions(options,sourceGenre);

      // 4. Determine effective clip boundaries
      const trimStart = Number(clip.trim_start_offset || 0);
      const trimEnd = Number(clip.trim_end_offset || 0);
      const startSec = Number(clip.start_seconds) + trimStart;
      const endSec = Number(clip.end_seconds) - trimEnd;
      const durationSec = Number((endSec - startSec).toFixed(3));
      if (![startSec,endSec,durationSec,trimStart,trimEnd].every(Number.isFinite) || startSec < 0 || durationSec <= 0 || trimStart < 0 || trimEnd < 0) {
        const error = new Error('Clip source window is invalid; reframe analysis was not started.');
        (error as any).code = 'INVALID_CLIP_WINDOW';
        throw error;
      }

      const sampleFps = options.sampleFps || 4.0;
      const timeoutMs = options.timeoutMs || 120000;

      // 5. Run local Computer Vision analysis
      logger.info(`[SmartReframe] Starting CV face analysis for clip ${clipId}: start=${startSec}s, dur=${durationSec}s`);
      const cvResult = await this.runCvAnalyzer(localSourcePath, sampleFps, startSec, durationSec, timeoutMs,600,shortAutoCutDiscovery(clip,durationSec),shortAutoTextDiscovery(clip,durationSec),options.signal);

      // 6. Gather scene cuts and speech intervals for audio-visual shot-aware reframe
      let clipSceneCuts = options.sceneCuts ? [...options.sceneCuts] : [];
      let timelineCutJoin:ReturnType<typeof sourceWindowSceneCuts>['audit']={status:'unavailable',reason:'EXPLICIT_LOCAL_CUTS_OR_NOT_REQUESTED'};
      let wordJoin:ReturnType<typeof sourceWindowReframeWords>['audit']={status:'unavailable',reason:options.speechIntervals?'EXPLICIT_LOCAL_SPEECH_INTERVALS':'TRANSCRIPT_NOT_READ'};
      let speechIntervals = options.speechIntervals;
      let wordTimings: Array<{ start: number; end: number; word?: string }> = [];

      try {
        if (clipSceneCuts.length === 0) {
          // Timeline fusion emits timestamp-bearing objects. Resolve its
          // existing source/transcript freshness boundary before rebasing;
          // project ID alone is not a join to this downloaded source window.
          const {MultimodalTimelineService}=await import('./multimodal/multimodalTimelineService.js');
          const analysisRec=await MultimodalTimelineService.getFreshAnalysis(clip.project_id,userId);
          const joined=sourceWindowSceneCuts(analysisRec,{sourceReceipt,sourceSha256:analyzedSourceSha256,start:startSec,end:endSec});
          clipSceneCuts=joined.cuts;timelineCutJoin=joined.audit;
        }

        if (!speechIntervals) {
          const { data: transcriptRec } = await dataRepository
            .from('transcripts')
            .select('*')
            .eq('project_id', clip.project_id)
            .maybeSingle();

          const joined=sourceWindowReframeWords(transcriptRec,{sourceReceipt,sourceSha256:analyzedSourceSha256,start:startSec,end:endSec});
          wordTimings=joined.words;wordJoin=joined.audit;
          speechIntervals=wordTimings.map(w=>({start:w.start,end:w.end}));
        }
      } catch (ctxErr: any) {
        logger.warn(`[SmartReframe] Optional timeline/transcript enrichment skipped: ${ctxErr.message}`);
      }

      // Current local-CV cuts are independent of optional timeline/transcript
      // reads. A failed/stale enrichment must not discard these boundaries.
      if(Array.isArray(cvResult.scene_cuts)){
        clipSceneCuts=mergeDetectedSceneCuts(clipSceneCuts,cvResult.scene_cuts,durationSec,cvResult.scene_cut_evidence);
      }

      // 7. Associate tracks and select dominant subject. A persistent static
      // track (geometric facecam signature) is a user-correctable suggestion:
      // exclude it from dominant-subject selection for screencast layouts so
      // the tracked path follows content, and persist its box in metadata.
      const { tracks, faceCount } = this.associateTracks(cvResult.samples,0.35,clipSceneCuts);
      const facecamSuggestion = this.findStaticFacecamTrack(cvResult.samples);
      const wantsScreencast =
        (clip.crop_config?.layout_mode ?? genreReframe.preferredLayoutMode) === 'screencast';
      let selectionTracks = tracks;
      if (wantsScreencast && facecamSuggestion && tracks.has(facecamSuggestion.trackId)) {
        selectionTracks = new Map(tracks);
        selectionTracks.delete(facecamSuggestion.trackId);
        if (selectionTracks.size === 0) selectionTracks = tracks; // never drop the only subject
      }
      const { dominantTrackId, score } = this.selectDominantTrack(selectionTracks, cvResult.samples.length, { speechIntervals });
      const resolvedLayout = this.resolveLayoutWithProvenance({
        cropLayoutMode: clip.crop_config?.layout_mode,
        cropLayoutSource: (clip.crop_config as any)?.layout_mode_source,
        genrePreferredLayoutMode: genreReframe.preferredLayoutMode,
        samples: cvResult.samples,
        facecamSuggestionPresent: !!facecamSuggestion,
        sceneCuts: clipSceneCuts,
      });
      const contentDecision = process.env.SMART_REFRAME_CONTENT_AWARE === '1'
        ? this.computeContentFramingDecision({genre:sourceGenre,samples:cvResult.samples,
            explicitMode:clip.crop_config?.layout_mode && !['genre_recommendation','auto'].includes((clip.crop_config as any).layout_mode_source) ? clip.crop_config.layout_mode : undefined})
        : null;
      const {speaker1X,speaker2X} = resolvedLayout;
      const adaptiveScenes = adaptiveSceneEligible(clip,process.env.SMART_REFRAME_ADAPTIVE_SCENES === '1');
      const layoutMode = adaptiveScenes ? 'track' : contentDecision?.layoutMode ?? resolvedLayout.layoutMode;

      logger.info(
        `[SmartReframe] Analysis complete for clip ${clipId}: detected ${faceCount} tracks, dominant: ${dominantTrackId} (score: ${score}), layout: ${layoutMode}`
      );

      // 8. Smooth trajectory with shot-aware partitioning, AV speaker tracking & hard cuts
      const smoothedKeyframes = this.smoothAndGenerateKeyframes({
        samples: cvResult.samples,
        dominantTrackId,
        duration: durationSec,
        deadZone: genreReframe.deadZone,
        maxVelocity: genreReframe.maxVelocity,
        smoothingAlpha: genreReframe.smoothingAlpha,
        aspectRatio: clip.aspect_ratio as ClipAspectRatio,
        sourceWidth: cvResult.source_width,
        sourceHeight: cvResult.source_height,
        sourceFps: cvResult.source_fps,
        sceneCuts: clipSceneCuts,
        speechIntervals,
      });

      // 8b. Optional current-source word-boundary timing alignment. This is
      // not diarization or verified voice-to-face identity. No-op without words.
      const fusedKeyframes = applyWordEnergyFusion(smoothedKeyframes, wordTimings, { sourceCutTimes: clipSceneCuts });

      // 9. Persist to public.reframe_tracks table
      let automaticGamingEvidence:any;
      if(process.env.VIREO_AUTOMATIC_GAMING_REVIEW==='1'&&startSec===0){
        const {data:gamingProject}=await dataRepository.from('projects').select('automatic_gaming_evidence').eq('id',clip.project_id).maybeSingle();
        const e=(gamingProject as any)?.automatic_gaming_evidence;
        if(e?.sourceSha256===analyzedSourceSha256&&e.sourceWidth===cvResult.source_width&&e.sourceHeight===cvResult.source_height&&Math.abs(e.durationSeconds-durationSec)<.05)automaticGamingEvidence=e;
      }
      let embeddedCameraReview:unknown;
      // The optional panel experiment and conservative source-structure veto
      // share decoding only. Ordinary Auto never extracts a proposed camera.
      const sourceSplitGuard=embeddedSourceSplitMeasurementEligible({sourceReceipt,layoutSource:clip.crop_config?.layout_mode_source,cropMode:clip.crop_config?.mode,aspect:clip.aspect_ratio,duration:durationSec,sceneCuts:clipSceneCuts,inferredLayout:layoutMode});
      if(sourceSplitGuard||embeddedCameraMeasurementEligible({flag:process.env.VIREO_EMBEDDED_CAMERA_PANEL_REVIEW,sourceReceipt,layoutSource:clip.crop_config?.layout_mode_source,aspect:clip.aspect_ratio,duration:durationSec,sceneCuts:clipSceneCuts})){
        const measurementInput=path.join(tempDir,'inset-review-input.json');
        const measurementOutput=path.join(tempDir,'inset-review-output.json');
        fs.writeFileSync(measurementInput,JSON.stringify({raw_samples:cvResult.samples,metadata:{analyzed_source_start:startSec,analyzed_source_end:endSec,clip_duration:durationSec}}));
        try{
          const scriptPath=[path.resolve(process.cwd(),'server/python/measured_inset_review.py'),path.resolve(process.cwd(),'python/measured_inset_review.py'),path.resolve(process.cwd(),'../server/python/measured_inset_review.py')].find(p=>fs.existsSync(p))!;
          await execFileAsync(this.getPythonPath(),[scriptPath,localSourcePath,measurementInput,measurementOutput,String(startSec),String(durationSec)],{timeout:8000,maxBuffer:256*1024,env:{...process.env,OMP_NUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1'}});
          const candidate=JSON.parse(fs.readFileSync(measurementOutput,'utf8'));
          if(embeddedCameraPanelReview({receipt:candidate,sha256:analyzedSourceSha256,sourceStart:startSec,sourceEnd:endSec,sourceWidth:cvResult.source_width,sourceHeight:cvResult.source_height})){const {observations,...compactReceipt}=candidate;embeddedCameraReview=compactReceipt;}
        }catch(error:any){logger.warn('[SmartReframe] Optional inset geometry review unavailable',{code:error?.code??'MEASUREMENT_UNAVAILABLE'});}
      }
      let sourceGamingProduction:Awaited<ReturnType<typeof produceGamingSceneEvidence>>|undefined;
      if(process.env.VIREO_SOURCE_AWARE_GAMING==='1'){
        const workerPath=[path.resolve(process.cwd(),'server/python/gaming_scene/measure_gaming_geometry.py'),path.resolve(process.cwd(),'python/gaming_scene/measure_gaming_geometry.py'),path.resolve(process.cwd(),'../server/python/gaming_scene/measure_gaming_geometry.py')].find(p=>fs.existsSync(p))||'';
        sourceGamingProduction=await produceGamingSceneEvidence({enabled:true,apiKey:process.env.OPENROUTER_API_KEY||'',model:process.env.VIREO_GAMING_ROLE_MODEL||'nvidia/nemotron-3.5-super-vl:free',sourcePath:localSourcePath,sourceVerified:!!sourceReceipt,sourceSha256:analyzedSourceSha256,sourceStart:startSec,sourceEnd:endSec,sourceWidth:cvResult.source_width,sourceHeight:cvResult.source_height,crop:clip.crop_config,aspect:clip.aspect_ratio,sceneCuts:clipSceneCuts,shotCompositionOwned:adaptiveScenes||process.env.SMART_REFRAME_SHOT_COMPOSITION==='1',rawSamples:cvResult.samples,python:this.getPythonPath(),workerPath,outputDir:path.join(tempDir,'source-gaming'),signal:options.signal});
        logger.info('[SmartReframe] Optional source-gaming evidence stage',{status:sourceGamingProduction.status});
      }
      const trackPayload: Partial<ReframeTrackRecord> = {
        clip_id: clipId,
        project_id: clip.project_id,
        user_id: userId,
        status: 'ready',
        analysis_version: Number(clip.render_version || 1),
        sample_interval_ms: Math.round(1000 / sampleFps),
        source_width: cvResult.source_width,
        source_height: cvResult.source_height,
        detected_face_count: faceCount,
        dominant_track_id: dominantTrackId,
        layout_mode: layoutMode,
        raw_samples: cvResult.samples,
        smoothed_keyframes: fusedKeyframes,
        metadata: {
          ...(sourceGamingProduction?.evidence?{gaming_source_scene_evidence:sourceGamingProduction.evidence}:{}),
          ...(sourceGamingProduction?{gaming_source_scene_producer:{version:1,status:sourceGamingProduction.status,cameraRegionId:sourceGamingProduction.cameraRegionId}}:{}),
          participant_manual_review:adaptiveScenes&&sourceGenre==='podcast_interview'&&process.env.SMART_REFRAME_AUTO_CONVERSATION_SPLIT==='1'&&process.env.VIREO_PARTICIPANT_EXPANDED_REVIEW==='1'?'expanded-three-v1':null,
          participant_panels_review:adaptiveScenes&&sourceGenre==='podcast_interview'&&process.env.SMART_REFRAME_AUTO_CONVERSATION_SPLIT==='1'&&process.env.VIREO_PARTICIPANT_ASPECT_REVIEW==='1'?'aspect-face-v1':null,
          embedded_camera_panel_review_enabled:!!embeddedCameraReview&&process.env.VIREO_EMBEDDED_CAMERA_PANEL_REVIEW==='1',
          embedded_source_split_guard_enabled:!!embeddedCameraReview&&sourceSplitGuard,
          embedded_camera_panel_review:embeddedCameraReview,
          automatic_gaming_review_enabled:!!automaticGamingEvidence,
          automatic_gaming_evidence:automaticGamingEvidence,
          dominant_score: score,
          layout_mode: layoutMode,
          content_framing_decision: contentDecision,
          // Decision-provided Xs win; otherwise persist estimated anchors so a
          // later MANUAL Split pick can frame measured speakers instead of the
          // symmetric defaults. Null when no credible two-speaker geometry.
          speaker1X: speaker1X ?? SmartReframeService.estimateSpeakerAnchors(cvResult.samples)?.speaker1X ?? null,
          speaker2X: speaker2X ?? SmartReframeService.estimateSpeakerAnchors(cvResult.samples)?.speaker2X ?? null,
          // Preserve the exact boundaries used by smoothing for downstream
          // shot-aware layout work and reproducible cached-track evidence.
          shot_composition_candidate: adaptiveScenes || process.env.SMART_REFRAME_SHOT_COMPOSITION === '1',
          shot_composition_window_scope: adaptiveScenes ? 'shot' : 'clip',
          conversation_split_candidate: adaptiveScenes && sourceGenre === 'podcast_interview' && process.env.SMART_REFRAME_AUTO_CONVERSATION_SPLIT === '1',
          automatic_fit_aspect: adaptiveScenes && process.env.SMART_REFRAME_AUTOMATIC_FIT_4_3 === '1' ? '4:3' : null,
          analyzed_source_path: clip.source_storage_path,
          analyzed_source_sha256: analyzedSourceSha256,
          analyzed_source_receipt: sourceReceipt,
          analyzed_source_start: startSec,
          analyzed_source_end: endSec,
          clip_duration: durationSec,
          scene_cuts: clipSceneCuts,
          scene_cut_timeline_join: timelineCutJoin,
          transcript_word_join:wordJoin,
          scene_cut_evidence: cvResult.scene_cut_evidence || [],
          person_detector: cvResult.person_detector ?? null,
          measured_capabilities: measuredReframeCapabilities(cvResult.measured_capabilities),
          face_resolution_passes: cvResult.face_resolution_passes ?? null,
          scene_cut_discovery: cvResult.scene_cut_discovery ?? null,
          source_text_detector: cvResult.source_text_detector ?? null,
          source_text_coverage: cvResult.source_text_coverage ?? null,
          protected_content_regions: cvResult.protected_content_regions || [],
          cv_duration: cvResult.duration,
          sample_fps: cvResult.sample_fps,
          total_samples: cvResult.samples.length,
          genre_context_key:reframeGenreContextKey(genrePreferences,clip,analyzedSourceSha256),
          keyframe_count: fusedKeyframes.length, word_energy_fused: wordTimings.length > 0,
          // User-correctable suggestion only (static geometry, not intent proof)
          facecam_box: facecamSuggestion?.box ?? null,
          facecam_track_id: facecamSuggestion?.trackId ?? null,
        },
        analyzed_trim_start: trimStart,
        analyzed_trim_end: trimEnd,
        analyzed_aspect_ratio: clip.aspect_ratio || '9:16',
        updated_at: new Date().toISOString(),
      };

      // Cache only the existing normal baseline. Sparse visual observations and
      // manual genre declarations do not authorize additional scene narrowing.
      // Retain actual policy/focus/default fields instead of a minimal config
      // that cannot match the real consumer's exact configuration fingerprint.
      const autoConfig={...(clip.crop_config||{}),mode:'smart',layout_mode_source:'auto'};
      const planningTrack={...trackPayload,sourceObjectVerified:!!sourceReceipt,isStale:false,cutLocalRecoveryEligible:true};
      const normalPlan=this.explicitAutoLayoutPlan(planningTrack,autoConfig,durationSec,clip.aspect_ratio);
      const normalSnapshot=snapshotAutomaticScenePlan(planningTrack,autoConfig,durationSec,normalPlan);
      if(normalSnapshot)(trackPayload.metadata as any).automatic_scene_plan=normalSnapshot;

      const assertGenreContextCurrent=async()=>{
        const{data:project,error}=await dataRepository.from('projects').select('clip_preferences').eq('id',clip.project_id).maybeSingle();
        if(error||!project||reframeGenreContextKey(project.clip_preferences,clip,analyzedSourceSha256)!==(trackPayload.metadata as any).genre_context_key)throw Object.assign(Error('Genre preferences changed during analysis.'),{code:'GENRE_CONTEXT_CHANGED'});
        if(clip.crop_config?.effective_genre){const{data:transcript}=await dataRepository.from('transcripts').select('*').eq('project_id',clip.project_id).maybeSingle();if(!transcript||transcriptContentIdentity(transcript)!==genreTranscriptIdentity)throw Object.assign(Error('Transcript changed during analysis.'),{code:'GENRE_SELECTION_STALE'});}
      };
      await assertGenreContextCurrent();
      if(options.signal?.aborted)throw options.signal.reason||Object.assign(Error('Analysis cancelled before persistence.'),{code:'WORK_CANCELLED'});
      const { data: savedRecord, error: upsertErr } = await dataRepository
        .from('reframe_tracks')
        .upsert(trackPayload, { onConflict: 'clip_id, analysis_version' })
        .select()
        .single();

      await assertGenreContextCurrent();
      if (upsertErr) {
        logger.error(`[SmartReframe] Failed to save reframe track for clip ${clipId}: ${upsertErr.message}`);
        // Return constructed record even if DB upsert had issue so client isn't blocked
        return {
          id: crypto.randomUUID(),
          ...trackPayload,
          created_at: new Date().toISOString(),
        } as ReframeTrackRecord;
      }

      return savedRecord as ReframeTrackRecord;
    } catch(error:any){if(error?.code==='PROCESS_STOP_UNVERIFIED')stopVerified=false;throw error;} finally {
      // A failed stop proof must not free the duplicate guard or delete files
      // that an unverified child could still be using.
      if(stopVerified)activeReframeAnalysisSet.delete(clipId);
      try {
        if (stopVerified&&fs.existsSync(tempDir)) {
          fs.rmSync(tempDir, { recursive: true, force: true });
        }
      } catch (rmErr: any) {
        logger.warn(`[SmartReframe] Failed to clean tempDir ${tempDir}: ${rmErr.message}`);
      }
    }
  }

  /**
   * Retrieves the reframe tracking record for a clip, checking ownership and staleness.
   */
  public static async getReframeTrack(
    clipId: string,
    userId: string,
    expectedSourceSha256?: string,
    verifyObjectReceipt = false
  ): Promise<(ReframeTrackRecord & { isStale?: boolean; sourceObjectVerified?:boolean }) | null> {
    if (!isMongoConfigured) return null;

    // Fetch clip to verify ownership and current trim/aspect ratio
    const { data: clip, error: clipErr } = await dataRepository
      .from('clips')
      .select('id, user_id, project_id, candidate_id, crop_config, selection_source_receipt, source_storage_path, start_seconds, end_seconds, trim_start_offset, trim_end_offset, aspect_ratio')
      .eq('id', clipId)
      .maybeSingle();

    if (clipErr || !clip || clip.user_id !== userId) {
      return null;
    }

    const { data: track, error: trackErr } = await dataRepository
      .from('reframe_tracks')
      .select('*')
      .eq('clip_id', clipId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (trackErr || !track) {
      return null;
    }

    let {isStale} = reframeTrackFreshness(clip,track,expectedSourceSha256);
    if(track.metadata?.genre_context_key!==undefined||clip.crop_config?.effective_genre){
      try{const {data:project,error}=await dataRepository.from('projects').select('clip_preferences').eq('id',clip.project_id).maybeSingle();
        if(error||!project||genreTrackStale(project.clip_preferences,clip,track))isStale=true;
        if(clip.crop_config?.effective_genre){const{data:transcript}=await dataRepository.from('transcripts').select('*').eq('project_id',clip.project_id).maybeSingle();if(!transcript||transcriptContentIdentity(transcript)!==clip.crop_config.effective_genre.transcriptSha256)isStale=true;}
      }catch{isStale=true;}
    }
    let sourceObjectVerified:boolean|undefined;
    // Embedded-region review and source-structure guards require an independently
    // verified object receipt at every consumer, including ordinary export.
    const cutLocalSplit=track.metadata?.cut_local_split_recovery_review_enabled===true&&track.layout_mode==='split'&&track.metadata?.shot_composition_candidate!==true&&Array.isArray(track.metadata?.scene_cuts)&&track.metadata.scene_cuts.length>0;
    if(verifyObjectReceipt||track.metadata?.automatic_gaming_review_enabled===true||track.metadata?.automatic_scene_plan||track.metadata?.gaming_source_scene_evidence||cutLocalSplit||track.metadata?.embedded_camera_panel_review_enabled===true||track.metadata?.embedded_source_split_guard_enabled===true){
      sourceObjectVerified=false;
      const receipt=track.metadata?.analyzed_source_receipt;
      if(receipt && clip.source_storage_path){
        try{sourceObjectVerified=sourceObjectReceiptMatches(receipt,clip.source_storage_path,await headObject('source',clip.source_storage_path),track.metadata?.analyzed_source_sha256);}catch{}
      }
      if(!sourceObjectVerified)isStale=true;
    }
    return {
      ...track,
      sourceObjectVerified,
      isStale,
    };
  }
}
