import {cutLocalRecoveryTimelineEligible} from '../shared/cutLocalRecoveryTimeline.js';
import {producerItemPunch} from '../shared/producerItemPunch.js';
import {duplicateCaptionPayload} from '../shared/duplicateCaptionPayload.js';
import {constantSpeedSourceSplit} from '../shared/constantSpeedSourceSplit.js';
import {deriveSelectionSegments} from './transcription/selectionSegments.js';
import {freshColdOpenInterval} from '../shared/freshColdOpenInterval.js';
import {assertManualPlacement,assertPlacementTree,manualPlacementFilter} from '../shared/manualVideoPlacement.js';
import {splitReviewItemCropConfig} from '../shared/automaticSplitEvidence.js';
import{cacheBuiltinSoundEffect}from'./builtinSoundEffectAssetService.js';
import {readEditorAndFreezePendingHook} from '../db/repositories/pendingHookInitializationRepository.js';
import {automaticFitFocusY} from '../shared/automaticFitGeometry.js';
import {placeFreshHookInUpperBand,type FreshHookBandReview} from '../shared/freshHookPictureBand.js';
import {projectHook} from '../shared/hookDisplayMode.js';
import {reframeTrackFreshness} from '../shared/reframeTrackFreshness.js';
import {nonPortraitAutoFullSourceFit} from '../shared/nonPortraitAutoFit.js';
import {fitFreshAutoHook} from '../shared/freshAutoHookFit.js';
import {automaticHeadlineText} from '../shared/autoHookTitle.js';
import {normalizeHookTiming,hookProjectExportIssue,applyHookPreset} from '../shared/hookDisplayMode.js';
import {pinnedHttpsAssetFetch} from '../utils/pinnedHttpsAssetFetch.js';
import {editorCachePath} from '../utils/editorCachePath.js';
import {saveEditorRevision,createEditorRevision} from '../db/repositories/editorRevisionRepository.js';
import {getMongoDb,getMongoClient} from '../db/mongoClient.js';
import {visibleEditorAssetItems} from '../shared/visibleEditorAssets.js';
import {primaryVisibleVideoItems,usesGeneratedSliceGraph} from '../shared/primaryVideoItems.js';
import {usesAutomaticSourceClock,automaticSourceWindow} from '../shared/automaticSourceClock.js';
import {resolveMeasuredItemPlan} from './itemShotPlanService.js';
import {freshEditorCaptionAppearance} from '../shared/freshEditorCaptionAppearance.js';
import {NEW_CAPTION_PRESET_ID,resolveCaptionPreset,FONT_EM_PER_ASS_SIZE} from '../shared/captionPresets.js';
import {shotPlanOptions} from '../shared/shotPlanOptions.js';
import {validateAutomaticLayoutCropConfig} from '../shared/automaticLayoutValidation.js';
import {normalizeEditorCanvasAspect} from '../shared/editorCanvasAspect.js';
import {candidateCompositionOptions} from '../shared/automaticLayoutCandidate.js';
import {newSpeechEdgeFades,dialogueProgramFades} from '../shared/dialogueEdgeFades.js';
import {captionCompositionWindows,captionPersistedPanelWindows,type CaptionLayoutWindow} from '../shared/sceneCaptionPlacement.js';
import {trackerHandoffSpec,buildTrackerHandoffFilter} from '../shared/trackerHandoff.js';
import {legacyFit43Plan,legacyPolicyFallback} from '../shared/automaticLayoutPolicy.js';
import {expandSceneLayoutProject,validateSceneLayoutOverrides} from '../shared/sceneLayoutOverrides.js';
import {freezeAutomaticPlan,freezeAutomaticKeyframes} from '../shared/automaticFraming.js';
import { validateFramingWindow, FramingWindowError, FRAMING_WINDOW_ERROR_CODE } from '../shared/framingWindow.js';
import { assertPanelViewsAssigned } from '../shared/panelLayouts.js';
import { canvasDims } from '../shared/renderResolution.js';
import fs from 'node:fs';
import { normalizePanels, defaultPanelSlots, buildPanelsFilter, buildManualSplitFilter } from '../shared/panelLayouts.js';
import { FIT_BAND_ASPECT, effectiveFitBand, fitBandApplies } from '../shared/fitBand.js';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegStatic from 'ffmpeg-static';

import { dataRepository, ownerContext } from '../db/repositories/dataRepository.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';
import {
  AppError,
  isValidUUID,
  ClipRecord,
  ProjectRecord,
  ProducerEditPlan,
  EditorProject,
  EditorTrack,
  EditorTrackItem,
  EditorCanvasConfig,
  EditorTransform,
  EditorKeyframe,
  EditorTransition,
  EditorEffect,
  EditorFilter,
  EditorColorAdjustments,
  EditorMask,
  EditorChromaKey,
  EditorSpeedConfig,
  EditorTextConfig,
  EditorAudioConfig,
  EditorCaptionItem,
  CreateEditorProjectDTO,
  UpdateEditorProjectDTO,
  SplitItemDTO,
  RippleDeleteDTO,
  DuplicateItemDTO,
  FreezeFrameDTO,
  EDITOR_RESOURCE_LIMITS,
  SAFE_EDITOR_FONTS,
  SafeEditorFont,
  EDITOR_TRANSITION_TYPES,
  EDITOR_EFFECT_TYPES,
  EDITOR_FILTER_PRESETS,
  ClipAspectRatio,
  CropConfig,
  ReframeKeyframe,
  ReframeLayoutMode,
  ReframeTrackRecord,
} from '../types/index.js';
import { downloadObjectToFile, uploadFile, signObjectGet } from './objectStorageService.js';
import {prepareEditorProjectSourceAsset} from './editorProjectSourceAssetService.js';
import {assertSelectionSourceCurrent} from './selectionSourceGuardService.js';
import { CaptionService } from './captionService.js';
import { isKnownCaptionStyle } from '../shared/captionPresets.js';
import { buildCropFilter, buildFitFilter, buildBlurFitChain, buildBackdropFitChain, type CanvasBackdropSpec } from './clipRenderService.js';
import { AudioEnhancementService } from './audioEnhancementService.js';
import {
  LoudnormMeasured,
  LoudnormNormalizationError,
  LoudnormTwoPassService,
  type LoudnormMeasurementGraph,
} from './loudnormTwoPassService.js';
import { AudioDuckingService } from './audioDuckingService.js';
import { SoundDesignService } from './soundDesignService.js';
import { SmartReframeService } from './smartReframeService.js';
import { partitionCaptionCues, shiftCaptionItemsForRippleDelete } from '../utils/editorRippleCut.js';
import { readBoundedAssetResponse, EDITOR_OVERLAY_TIMEOUT_MS } from '../utils/boundedAssetResponse.js';
import { validateClientEditorSourcePath, validateEditorSourcePath, isAllowedEditorSourcePath, overlayAssetExtension } from '../utils/editorAssetValidator.js';
import{suppressStaleCaptionEmojis}from'../shared/sparseCaptionEmojiProject.js';
import{cacheBundledCaptionEmoji}from'./captionEmojiAssetService.js';
import { roundedCardPng } from '../utils/roundedCardPng.js';
import { getDrawtextFfmpeg } from '../utils/drawtextFfmpeg.js';
import { resolveXfadeName, getTransitionPreset, clampTransitionDuration } from '../shared/transitionPresets.js';
import { drawtextFontArg, assFontsDirArg } from './editorFontFiles.js';

const execFileAsync = promisify(execFile);
const ffmpegBin = (ffmpegStatic as unknown as string) || 'ffmpeg';

export interface CompiledRenderGraph {
  /** Offline qualification only. Not selected by production render execution. */
  sliceStaging?: { stages:Array<{filterComplex:string[];videoMap:string;audioMap:string}>;tailFilterComplex:string[] };
  inputArgs: string[];
  filterComplex: string[];
  videoMap: string;
  /** Output frame size of the compiled graph (design canvas times resolution scale). */
  canvas?: { width: number; height: number };
  audioMap: string;
  outputArgs: string[];
  duration: number;
  /**
   * Present only when compiled with loudnorm='measure' AND the project requests
   * loudness normalization (audio.normalized or an enhancement preset with
   * normalize_enabled): an audio-only filter graph (same slice trims/speed/concat/
   * acrossfade/pre-loudnorm enhancement chains as the render graph) ending in a
   * terminal ebur128 meter. Running it decodes no video.
   */
  measurement: LoudnormMeasurementGraph | null;
  /**
   * How dialogue loudness normalization was applied, when requested:
   * 'linear' (two-pass measured) or 'dynamic-prerendered' (legacy one-pass
   * loudnorm on a bounded audio-only pre-render, used when linear mode is
   * infeasible for the measured peaks/range). Undefined when not requested.
   */
  normalizationMode?: 'linear' | 'dynamic-prerendered' | 'skipped-silent';
}

/** Mode for loudnorm emission: default one-pass (legacy), 'measure', measured
 * two-pass linear, dialogue pre-rendered into a normalized WAV file, or 'off'
 * (no loudnorm emitted - used when the dialogue is measured silent and
 * normalization would abort an otherwise valid render). */
export type LoudnormCompileMode =
  | 'off'
  | 'measure'
  | { measured: LoudnormMeasured }
  | { preNormalizedDialoguePath: string };

/**
 * Clip-level reframing context resolved once by ClipRenderService.resolveReframeDecision
 * and handed to compileRenderGraph so Pro renders frame slices exactly like the Quick
 * path would frame the same source (audit finding H-1).
 * Reframe keyframes are clip-relative; slices rebase them into slice-local time.
 */
export interface ProReframeContext {
  aspectRatio: ClipAspectRatio;
  cropConfig: CropConfig | null;
  /** Effective clip start in source-file seconds (start_seconds + trim_start_offset). */
  clipStartSec: number;
  mode: 'smart' | 'fallback_center' | 'manual';
  layoutMode: ReframeLayoutMode | string;
  track: (ReframeTrackRecord & { isStale?: boolean }) | null;
  /** Export resolution scale over the 1080-class design canvas (1 = legacy). */
  canvasScale?: number;
  /** ACTUAL decoded source size from ffprobe at render. Required for any framing_window. */
  decodedSource?: { width: number; height: number } | null;
  sourceStoragePath?: string | null;
  /** Independently measured actual render-input bytes and clip asset identity. */
  sourceSha256?: string;
  sourceAssetId?: string;
  /** Decoded source probe, not guessed from editor audio settings. */
  sourceHasAudio?: boolean;
}

export class ProEditorService {
  /**
   * Retrieves an existing EditorProject or creates a new one initialized from the clip
   * and optional Producer plan.
   */
  public static async getOrCreateEditorProject(
    clipId: string,
    userId: string,
    dto: CreateEditorProjectDTO = { clip_id: clipId }
  ): Promise<EditorProject> {
    if (!ownerContext.getStore()) {
      return ownerContext.run(userId, () => this.getOrCreateEditorProject(clipId, userId, dto));
    }

    if (!isValidUUID(clipId)) {
      throw new AppError('Invalid clip ID.', 400, 'INVALID_UUID');
    }

    if(config.pendingHookInitialization){
      const frozen=await readEditorAndFreezePendingHook(await getMongoClient(),await getMongoDb(),{userId,clipId});
      if(frozen)return this.withSourceDuration(frozen as EditorProject,clipId,userId);
    }

    // 1. Check if an EditorProject already exists for this clip
    const { data: existingProject,error:existingProjectError } = await dataRepository
      .from('editor_projects')
      .select('*')
      .eq('clip_id', clipId)
      .eq('user_id', userId)
      .maybeSingle();

    if(existingProjectError)throw new AppError('Editor project read is unavailable.',503,existingProjectError.code||'DATABASE_UNAVAILABLE');
    if (existingProject) {
      return await ProEditorService.withSourceDuration(existingProject as EditorProject, clipId, userId);
    }

    // 2. Fetch the clip record
    const { data: clip, error: clipErr } = await dataRepository
      .from('clips')
      .select('*')
      .eq('id', clipId)
      .eq('user_id', userId)
      .maybeSingle();

    if(clipErr)throw new AppError('Clip read is unavailable.',503,clipErr.code||'DATABASE_UNAVAILABLE');
    if (!clip) {
      throw new AppError('Clip not found or access denied.', 404, 'CLIP_NOT_FOUND');
    }

    // 3. Check for Producer plan to initialize from
    let producerPlan: ProducerEditPlan | null = null;
    if (dto.from_producer_plan_id && isValidUUID(dto.from_producer_plan_id)) {
      const { data: plan } = await dataRepository
        .from('producer_plans')
        .select('*')
        .eq('id', dto.from_producer_plan_id)
        .eq('user_id', userId)
        .maybeSingle();
      producerPlan = plan || null;
    } else {
      // Find latest applied plan if available
      const { data: latestPlan } = await dataRepository
        .from('producer_plans')
        .select('*')
        .eq('clip_id', clipId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .maybeSingle();
      if (latestPlan && latestPlan.status === 'applied') {
        producerPlan = latestPlan;
      }
    }

    // 4. Fetch transcript cues for caption track initialization
    const { data: transcript } = await dataRepository
      .from('transcripts')
      .select('*')
      .eq('project_id', clip.project_id)
      .eq('user_id', userId)
      .maybeSingle();
    if (transcript) await assertSelectionSourceCurrent(userId,clip.project_id,(clip as any).selection_source_receipt,clip.source_storage_path);

    // 5. Build initial multi-track structure
    const { data: sourceProject } = await dataRepository.from('projects').select('clip_preferences').eq('id', clip.project_id).eq('user_id', userId).maybeSingle();
    let editorProject = this.buildInitialProject(clip, userId, producerPlan, transcript, dto, sourceProject?.clip_preferences);
    // Only this first-creation path may choose a new generated hook anchor.
    // A saved project returned above never enters source measurement or placement.
    if(clip.auto_hook_title_enabled===true&&projectHook(editorProject)?.text?.hook_style_linked){
      const sha=(clip as any).selection_source_receipt?.source_receipt?.sha256;
      if(typeof sha==='string'&&/^[a-f0-9]{64}$/.test(sha)){
        const track=await SmartReframeService.getReframeTrack(clipId,userId,sha,true);
        const review=this.prepareFreshHookPictureBand(editorProject,clip,track);
        editorProject=review.project;
        logger.info(`[ProEditor] Fresh hook picture-band placement for ${clipId}: ${review.status}: ${review.reason}`);
      }
    }

    // Creation touches the clip in the same transaction, fencing a render
    // which read the absence of an editor project.
    const saved=await createEditorRevision(await getMongoClient(),await getMongoDb(),editorProject);
    logger.info(`[ProEditor] Initialized EditorProject ${saved.id} for clip ${clipId}`);
    return await ProEditorService.withSourceDuration(saved as EditorProject,clipId,userId);
  }

  /**
   * Attaches the source media duration (from the owning project record) so the
   * studio can offer safe beyond-candidate extension: the clip's candidate window
   * is end_seconds, but the source footage (and transcript) may run longer.
   */
  private static async withSourceDuration(project: EditorProject, clipId: string, userId: string): Promise<EditorProject> {
    try {
      const { data: clip } = await dataRepository
        .from('clips')
        .select('project_id')
        .eq('id', clipId)
        .eq('user_id', userId)
        .maybeSingle();
      if (clip?.project_id) {
        const { data: proj } = await dataRepository
          .from('projects')
          .select('duration_seconds')
          .eq('id', clip.project_id)
          .maybeSingle();
        if (typeof proj?.duration_seconds === 'number' && proj.duration_seconds > 0) {
          (project as any).source_duration_seconds = proj.duration_seconds;
        }
      }
    } catch {
      // Non-fatal: extension falls back to the candidate boundary.
    }
    return project;
  }

  /**
   * Retrieves an EditorProject by ID verifying ownership.
   */
  public static async getEditorProject(projectId: string, userId: string): Promise<EditorProject> {
    if (!isValidUUID(projectId)) {
      throw new AppError('Invalid editor project ID.', 400, 'INVALID_UUID');
    }

    if(config.pendingHookInitialization){
      const frozen=await readEditorAndFreezePendingHook(await getMongoClient(),await getMongoDb(),{userId,projectId});
      if(!frozen)throw new AppError('Editor project not found or access denied.',404,'PROJECT_NOT_FOUND');
      return frozen.clip_id?this.withSourceDuration(frozen as EditorProject,frozen.clip_id,userId):frozen as EditorProject;
    }

    const { data: project, error } = await dataRepository
      .from('editor_projects')
      .select('*')
      .eq('id', projectId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw new AppError('Saved editor project could not be read.',503,'DATABASE_UNAVAILABLE');
    if (!project) {
      throw new AppError('Editor project not found or access denied.', 404, 'PROJECT_NOT_FOUND');
    }

    if (project.clip_id) {
      return await ProEditorService.withSourceDuration(project as EditorProject, project.clip_id, userId);
    }
    return project as EditorProject;
  }

  /**
   * Updates an EditorProject with debounced changes, validating all resource limits.
   */
  public static async updateEditorProject(
    projectId: string,
    userId: string,
    dto: UpdateEditorProjectDTO,
    options:{clipSyncRequired?:boolean;clientSupplied?:boolean}={}
  ): Promise<EditorProject> {
    if (!isValidUUID(projectId)) {
      throw new AppError('Invalid editor project ID.', 400, 'INVALID_UUID');
    }

    const current=await this.getEditorProject(projectId,userId);
    const updates=await this.prepareEditorRevision(current,userId,dto,options);
    const expectedVersion=dto.version;
    const updated=await saveEditorRevision(await getMongoClient(),await getMongoDb(),{id:projectId,userId,expectedVersion:expectedVersion!,updates:updates as Record<string,unknown>,requireClipSync:options.clipSyncRequired!==false});
    return updated as unknown as EditorProject;
  }

  /** Validate and stage an editor update without writing. Producer uses this
   * before committing its edit and render admission in one transaction. */
  public static async prepareEditorRevision(current:EditorProject,userId:string,dto:UpdateEditorProjectDTO,options:{clientSupplied?:boolean}={}):Promise<Partial<EditorProject>> {

    // Validate resource limits
    if (dto.tracks) {
      if (dto.tracks.length > EDITOR_RESOURCE_LIMITS.MAX_TRACKS) {
        throw new AppError(`Track limit exceeded (max ${EDITOR_RESOURCE_LIMITS.MAX_TRACKS}).`, 400, 'LIMIT_EXCEEDED');
      }

      let totalItems = 0;
      let textItems = 0;

      for (const track of dto.tracks) {
        totalItems += track.items.length;
        for (const item of track.items) {
          if (item.type === 'TEXT') textItems++;
          if (item.effects && item.effects.length > EDITOR_RESOURCE_LIMITS.MAX_EFFECTS_PER_ITEM) {
            throw new AppError(`Effect limit exceeded per item (max ${EDITOR_RESOURCE_LIMITS.MAX_EFFECTS_PER_ITEM}).`, 400, 'LIMIT_EXCEEDED');
          }
          if (item.keyframes && item.keyframes.length > EDITOR_RESOURCE_LIMITS.MAX_KEYFRAMES_PER_ITEM) {
            throw new AppError(`Keyframe limit exceeded per item (max ${EDITOR_RESOURCE_LIMITS.MAX_KEYFRAMES_PER_ITEM}).`, 400, 'LIMIT_EXCEEDED');
          }
          // Caption preset safety: unknown styles fall back to the legacy default
          if (item.caption && !isKnownCaptionStyle(item.caption.style)) {
            item.caption.style = 'clean';
          }
          // Validate font safety
          if (item.text && item.text.font_family) {
            item.text.font_family = this.validateFont(item.text.font_family);
          }
          // Validate transition safety
          if (item.transition_in && !EDITOR_TRANSITION_TYPES.includes(item.transition_in.type)) {
            throw new AppError(`Invalid transition type: ${item.transition_in.type}`, 400, 'INVALID_TRANSITION');
          }
          if (item.transition_out && !EDITOR_TRANSITION_TYPES.includes(item.transition_out.type)) {
            throw new AppError(`Invalid transition type: ${item.transition_out.type}`, 400, 'INVALID_TRANSITION');
          }
          try{validateAutomaticLayoutCropConfig(item.crop_config)}catch(e){throw new AppError(String((e as Error).message),400,(e as any).code||'INVALID_CROP_CONFIG')}
          try{validateSceneLayoutOverrides(item)}catch(e){throw new AppError(String((e as Error).message),400,(e as any).code||'INVALID_SCENE_LAYOUT')}
          ProEditorService.assertItemFramingWindow(item, dto.canvas?.aspect_ratio ?? current.canvas?.aspect_ratio ?? '9:16');
          // Source paths become server-side fetches and FFmpeg inputs — validate strictly.
          if (item.source_path !== undefined && item.source_path !== null) {
            if (options.clientSupplied) await validateClientEditorSourcePath(userId, item.source_path);
            else await validateEditorSourcePath(userId, item.source_path);
          }
        }
      }

      if (totalItems > EDITOR_RESOURCE_LIMITS.MAX_TIMELINE_ITEMS) {
        throw new AppError(`Timeline item limit exceeded (max ${EDITOR_RESOURCE_LIMITS.MAX_TIMELINE_ITEMS}).`, 400, 'LIMIT_EXCEEDED');
      }

      if (textItems > EDITOR_RESOURCE_LIMITS.MAX_TEXT_LAYERS) {
        throw new AppError(`Text layer limit exceeded (max ${EDITOR_RESOURCE_LIMITS.MAX_TEXT_LAYERS}).`, 400, 'LIMIT_EXCEEDED');
      }
    }

    for(const track of dto.tracks??current.tracks)for(const item of track.items) { try { assertPlacementTree(item,{...current.canvas,...dto.canvas}); } catch(e:any) { throw new AppError(e.message,400,'INVALID_MANUAL_PLACEMENT'); } }
    const expectedVersion=dto.version;
    if(!Number.isSafeInteger(expectedVersion)||expectedVersion!==current.version)throw new AppError('This editor project changed elsewhere. Your local edits are kept. Reload or reconcile before saving again.',409,'EDITOR_REVISION_CONFLICT');
    const now = new Date();

    const updates: Partial<EditorProject> = {
      version: expectedVersion+1,
      updated_at: now,
    };

    if (dto.title) updates.title = dto.title.trim().slice(0, 120);
    if (dto.canvas) updates.canvas = normalizeEditorCanvasAspect({ ...current.canvas, ...dto.canvas });
    if (dto.tracks) updates.tracks = dto.tracks;
    if (dto.playhead !== undefined) updates.playhead = Math.max(0, dto.playhead);
    if (dto.settings) updates.settings = { ...current.settings, ...dto.settings };

    const timingNormalized = normalizeHookTiming({ ...current, ...updates } as EditorProject);
    const hookIssue = hookProjectExportIssue(timingNormalized);
    if (hookIssue) throw new AppError(hookIssue, 400, 'INVALID_HOOK_TEXT');
    if (timingNormalized.tracks !== (updates.tracks ?? current.tracks)) updates.tracks = timingNormalized.tracks;

    return updates;
  }

  /**
   * Splits an item on the timeline at the playhead position into two non-destructive items.
   */
  public static async splitItem(
    projectId: string,
    userId: string,
    dto: SplitItemDTO
  ): Promise<EditorProject> {
    const project = await this.getEditorProject(projectId, userId);
    const track = project.tracks.find((t) => t.id === dto.track_id);
    if (!track) throw new AppError('Track not found.', 404, 'TRACK_NOT_FOUND');
    if (track.locked) throw new AppError('Cannot split locked track.', 400, 'TRACK_LOCKED');

    const itemIndex = track.items.findIndex((i) => i.id === dto.item_id);
    if (itemIndex === -1) throw new AppError('Item not found.', 404, 'ITEM_NOT_FOUND');

    const item = track.items[itemIndex];
    const splitTime = dto.split_time;

    // Validate that split time is strictly inside item duration
    if (splitTime <= item.timeline_start + 0.1 || splitTime >= item.timeline_end - 0.1) {
      throw new AppError('Split time must be within item timeline range with at least 0.1s margin.', 400, 'INVALID_SPLIT_TIME');
    }

    const speed = item.speed.speed || 1.0;
    const offsetSeconds = splitTime - item.timeline_start;
    const constantMedia=(item.type==='VIDEO'||item.type==='AUDIO')&&!item.is_freeze&&!item.is_title_card&&!item.speed?.speed_ramp;
    const sourceSplitPoint = constantMedia?constantSpeedSourceSplit(item,splitTime):item.source_start+offsetSeconds*speed;
    if(sourceSplitPoint===undefined)throw new AppError('Source split is outside this media item.',400,'INVALID_SPLIT_TIME');

    // Partition caption cues if this is a CAPTION track or item contains caption cues
    let firstCaption = item.caption ? JSON.parse(JSON.stringify(item.caption)) : undefined;
    let secondCaption = item.caption ? JSON.parse(JSON.stringify(item.caption)) : undefined;

    if (track.type === 'CAPTION' || (item.caption && Array.isArray((item.caption as any).cues))) {
      const itemCues = Array.isArray((item.caption as any)?.cues) ? (item.caption as any).cues : [];
      const { leftCues, rightCues } = partitionCaptionCues(itemCues, splitTime, item.timeline_start);
      if (firstCaption) firstCaption.cues = leftCues;
      if (secondCaption) secondCaption.cues = rightCues;
    }

    // Create item 1 (left side)
    const item1: EditorTrackItem = {
      ...JSON.parse(JSON.stringify(item)),
      timeline_end: splitTime,
      source_end: Number(sourceSplitPoint.toFixed(3)),
      transition_out: undefined,
      keyframes: item.keyframes.filter((k) => k.time < offsetSeconds),
      caption: firstCaption,
    };

    // Create item 2 (right side) with new ID
    const item2Keyframes: EditorKeyframe[] = item.keyframes
      .filter((k) => k.time >= offsetSeconds)
      .map((k) => ({
        ...k,
        id: crypto.randomUUID(),
        time: Number((k.time - offsetSeconds).toFixed(3)),
      }));

    const item2: EditorTrackItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: crypto.randomUUID(),
      timeline_start: splitTime,
      source_start: Number(sourceSplitPoint.toFixed(3)),
      transition_in: undefined,
      keyframes: item2Keyframes,
      caption: secondCaption,
    };

    // Replace item with item1 and item2
    track.items.splice(itemIndex, 1, item1, item2);

    return this.updateEditorProject(projectId, userId, {
      version:project.version,
      tracks: project.tracks,
    },{clipSyncRequired:false});
  }

  /**
   * Ripple deletes an item, closing the gap by shifting all subsequent items
   * on unlocked tracks to the left.
   */
  public static async rippleDelete(
    projectId: string,
    userId: string,
    dto: RippleDeleteDTO
  ): Promise<EditorProject> {
    const project = await this.getEditorProject(projectId, userId);
    const track = project.tracks.find((t) => t.id === dto.track_id);
    if (!track) throw new AppError('Track not found.', 404, 'TRACK_NOT_FOUND');
    if (track.locked) throw new AppError('Cannot delete from locked track.', 400, 'TRACK_LOCKED');

    const itemIndex = track.items.findIndex((i) => i.id === dto.item_id);
    if (itemIndex === -1) throw new AppError('Item not found.', 404, 'ITEM_NOT_FOUND');

    const item = track.items[itemIndex];
    const duration = item.timeline_end - item.timeline_start;
    const deletePoint = item.timeline_start;

    // Remove the item
    track.items.splice(itemIndex, 1);

    // Ripple shift: shift all subsequent items on ALL unlocked tracks
    for (const tr of project.tracks) {
      if (tr.locked) continue;
      if (tr.type === 'CAPTION') {
        // Bounds + cue slicing/shift handled by the shared pure helper so items
        // before the cut stay untouched and items after it slide with the timeline.
        tr.items = shiftCaptionItemsForRippleDelete(tr.items, deletePoint, duration);
      } else {
        for (const itm of tr.items) {
          if (itm.timeline_start >= deletePoint) {
            itm.timeline_start = Math.max(0, Number((itm.timeline_start - duration).toFixed(3)));
            itm.timeline_end = Math.max(0, Number((itm.timeline_end - duration).toFixed(3)));
          }
        }
      }
    }

    // Recalculate canvas duration
    const maxEnd = Math.max(
      ...project.tracks.flatMap((t) => t.items.map((i) => i.timeline_end)),
      1.0
    );
    project.canvas.duration = Number(maxEnd.toFixed(3));

    return this.updateEditorProject(projectId, userId, {
      version:project.version,
      tracks: project.tracks,
      canvas: project.canvas,
    },{clipSyncRequired:false});
  }

  /**
   * Duplicates an item placing it immediately after on the same track.
   */
  /**
   * Filler-word removal (quality roadmap E-3, Descript parity).
   * Preview mode returns the proposal (count, seconds, ranges) without touching
   * the project; confirmed mode removes the ranges through applyBatchRippleCuts,
   * cutting video, audio, and caption cues together. Never silent: the response
   * always reports exactly what was removed.
   */
  public static async removeFillers(
    projectId: string,
    userId: string,
    options: { confirmed?: boolean; includeTier2?: boolean } = {}
  ): Promise<{
    preview: boolean;
    summary: {
      totalRanges: number;
      tier1Ranges: number;
      tier2Ranges: number;
      totalDurationSec: number;
      ranges: Array<{ start: number; end: number; tier: number; words: string[]; reason: string }>;
    };
    project?: EditorProject;
  }> {
    const { detectFillerRanges, summarizeFillerRanges } = await import('../utils/fillerDetection.js');
    const { applyBatchRippleCuts } = await import('../utils/editorRippleCut.js');

    const project = await this.getEditorProject(projectId, userId);

    // Word timings come from the caption track (timeline-absolute, same clock as ripple cuts).
    const captionTrack = project.tracks.find((t) => t.type === 'CAPTION' && !t.hidden);
    const words = (captionTrack?.items ?? []).flatMap((item) =>
      (Array.isArray(item.caption?.cues) ? item.caption!.cues : []).flatMap((cue: any) =>
        (Array.isArray(cue.words) ? cue.words : []).map((w: any) => ({
          text: String(w.text ?? w.word ?? ''),
          start: Number(w.start),
          end: Number(w.end),
        }))
      )
    );

    if (words.length === 0) {
      const err = new AppError('No word-level timings available for filler removal; re-analyze captions first.', 400, 'NO_WORD_TIMINGS');
      throw err;
    }

    const ranges = detectFillerRanges(words, { includeTier2: options.includeTier2 !== false });
    const summary = summarizeFillerRanges(ranges);

    if (!options.confirmed) {
      return { preview: true, summary };
    }

    if (ranges.length === 0) {
      return { preview: false, summary, project };
    }

    const next = applyBatchRippleCuts(
      project as any,
      ranges.map((r) => ({ startSec: r.start, endSec: r.end }))
    ) as EditorProject;

    const updated = await this.updateEditorProject(projectId, userId, {
      version:project.version,
      tracks: next.tracks,
      canvas: next.canvas,
    },{clipSyncRequired:false});

    logger.info(
      `[ProEditor] Removed ${summary.totalRanges} filler range(s), ${summary.totalDurationSec}s from project ${projectId}`
    );
    return { preview: false, summary, project: updated };
  }

  public static async duplicateItem(
    projectId: string,
    userId: string,
    dto: DuplicateItemDTO
  ): Promise<EditorProject> {
    const project = await this.getEditorProject(projectId, userId);
    const track = project.tracks.find((t) => t.id === dto.track_id);
    if (!track) throw new AppError('Track not found.', 404, 'TRACK_NOT_FOUND');
    if (track.locked) throw new AppError('Track is locked.', 400, 'TRACK_LOCKED');

    const item = track.items.find((i) => i.id === dto.item_id);
    if (!item) throw new AppError('Item not found.', 404, 'ITEM_NOT_FOUND');

    const duration = item.timeline_end - item.timeline_start;
    const newItemStart = item.timeline_end;
    const newItemEnd = newItemStart + duration;

    const duplicatedCaption=duplicateCaptionPayload(item.caption,item.timeline_start,newItemStart,()=>crypto.randomUUID());

    const duplicatedItem: EditorTrackItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: crypto.randomUUID(),
      timeline_start: Number(newItemStart.toFixed(3)),
      timeline_end: Number(newItemEnd.toFixed(3)),
      keyframes: item.keyframes.map((k) => ({
        ...k,
        id: crypto.randomUUID(),
      })),
      caption: duplicatedCaption,
    };

    track.items.push(duplicatedItem);
    // Sort items by timeline_start
    track.items.sort((a, b) => a.timeline_start - b.timeline_start);

    return this.updateEditorProject(projectId, userId, {
      version:project.version,
      tracks: project.tracks,
    },{clipSyncRequired:false});
  }

  /**
   * Extracts a freeze frame at the specified playhead time and inserts it as a still segment.
   */
  public static async freezeFrame(
    projectId: string,
    userId: string,
    dto: FreezeFrameDTO
  ): Promise<EditorProject> {
    const project = await this.getEditorProject(projectId, userId);
    const track = project.tracks.find((t) => t.id === dto.track_id);
    if (!track) throw new AppError('Track not found.', 404, 'TRACK_NOT_FOUND');
    if (track.locked) throw new AppError('Track is locked.', 400, 'TRACK_LOCKED');

    const item = track.items.find((i) => i.id === dto.item_id);
    if (!item) throw new AppError('Item not found.', 404, 'ITEM_NOT_FOUND');

    const freezeDuration = Math.min(10.0, Math.max(0.5, dto.duration || 2.0));
    const freezeTime = dto.freeze_time;

    // Split item at freeze point if inside
    if (freezeTime > item.timeline_start && freezeTime < item.timeline_end) {
      await this.splitItem(projectId, userId, {
        track_id: dto.track_id,
        item_id: dto.item_id,
        split_time: freezeTime,
      });
    }

    // Refresh project state after split
    const updatedProject = await this.getEditorProject(projectId, userId);
    const targetTrack = updatedProject.tracks.find((t) => t.id === dto.track_id)!;

    // Shift subsequent items on unlocked tracks to create room for freeze duration
    for (const tr of updatedProject.tracks) {
      if (tr.locked) continue;
      for (const itm of tr.items) {
        if (itm.timeline_start >= freezeTime) {
          itm.timeline_start = Number((itm.timeline_start + freezeDuration).toFixed(3));
          itm.timeline_end = Number((itm.timeline_end + freezeDuration).toFixed(3));
        }
      }
    }

    // Insert image/freeze track item
    const freezeItem: EditorTrackItem = {
      id: crypto.randomUUID(),
      track_id: dto.track_id,
      type: 'IMAGE',
      source_asset_id: item.source_asset_id,
      source_path: item.source_path,
      timeline_start: Number(freezeTime.toFixed(3)),
      timeline_end: Number((freezeTime + freezeDuration).toFixed(3)),
      source_start: 0,
      source_end: freezeDuration,
      transform: { ...item.transform },
      speed: { speed: 1.0, pitch_preserved: true },
      effects: [],
      keyframes: [],
      locked: false,
      muted: true,
      hidden: false,
      z_index: item.z_index,
    };

    targetTrack.items.push(freezeItem);
    targetTrack.items.sort((a, b) => a.timeline_start - b.timeline_start);

    return this.updateEditorProject(projectId, userId, {
      version:updatedProject.version,
      tracks: updatedProject.tracks,
    },{clipSyncRequired:false});
  }

  /**
   * Captures a single frame snapshot as a PNG image from the source video.
   */
  public static async captureSnapshot(
    sourceVideoPath: string,
    timestamp: number,
    outputPath: string
  ): Promise<string> {
    if (!fs.existsSync(sourceVideoPath)) {
      throw new AppError('Source video not found.', 404, 'SOURCE_NOT_FOUND');
    }

    const safeTimestamp = Math.max(0, timestamp);
    const args = [
      '-y',
      '-ss', safeTimestamp.toFixed(3),
      '-i', sourceVideoPath,
      '-vframes', '1',
      '-q:v', '2',
      outputPath,
    ];

    await execFileAsync(ffmpegBin, args, { timeout: 15000 });

    if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
      throw new AppError('Failed to capture frame snapshot.', 500, 'FFMPEG_FAILED');
    }

    return outputPath;
  }

  /**
   * Pre-downloads any remote overlay/sticker URLs (e.g. from GIPHY) to tmpDir before compiling FFmpeg arguments.
   */
  public static async preloadRemoteOverlayAssets(
    project: EditorProject,
    tmpDir: string
  ): Promise<EditorProject> {
    const primary = new Set(primaryVisibleVideoItems(project));
    for (const item of visibleEditorAssetItems(project)) {
      if (primary.has(item)) continue;
      const rawPath = item.source_path;
      if (!rawPath) continue;
      if (rawPath.startsWith('users/')) {
        const prepared = await prepareEditorProjectSourceAsset(project.user_id, item, tmpDir);
        if (prepared) item.source_path = prepared;
        continue;
      }
      const bundledEmoji=cacheBundledCaptionEmoji(rawPath,tmpDir);
      if(bundledEmoji){item.source_path=bundledEmoji;continue;}
      const builtinSound=cacheBuiltinSoundEffect(rawPath,tmpDir);
      if(builtinSound){item.source_path=builtinSound;continue;}

      // Defense in depth: items persisted before source-path validation existed
      // must not be fetched server-side. Disallowed sources are skipped.
      if (!isAllowedEditorSourcePath(project.user_id, rawPath)) {
        logger.warn(`[ProEditor] Skipping disallowed overlay asset for item ${item.id} during preload`);
        continue;
      }

      if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
        try {
          const ext = overlayAssetExtension(rawPath);
          const localCachePath = editorCachePath(tmpDir, 'overlay', item.id, ext);
          if (!fs.existsSync(localCachePath)) {
            // Redirects are not followed: an allowlisted host must not be able
            // to bounce the server-side fetch onto an internal address.
            await validateEditorSourcePath(project.user_id, rawPath);
            const res = await pinnedHttpsAssetFetch(rawPath, AbortSignal.timeout(EDITOR_OVERLAY_TIMEOUT_MS));
            if (res.ok) {
              const buf = await readBoundedAssetResponse(res);
              fs.writeFileSync(localCachePath, buf);
              item.source_path = localCachePath;
            } else {
              await res.body?.cancel();
            }
          } else {
            item.source_path = localCachePath;
          }
        } catch (e) {
          logger.warn(`Failed to preload remote overlay asset: ${e}`);
        }
      }
    }
    return project;
  }

  /** Save-time gate: a malformed or conflicting framing_window is rejected with 400 INVALID_FRAMING_WINDOW. */
  public static assertItemFramingWindow(item: EditorTrackItem, canvasAspect: string): void {
    if ((item as any).framing_window === undefined) return;
    const v = validateFramingWindow((item as any).framing_window, { item: item as any, canvasAspect });
    if (!v.ok) throw new AppError(`Invalid framing window: ${v.reasons.join('; ')}`, 400, FRAMING_WINDOW_ERROR_CODE);
  }

  /** Compiles item.framing_window through the existing buildGroupFitFilter. Throws FramingWindowError (code INVALID_FRAMING_WINDOW). */
  private static buildFramingWindowFilter(item: EditorTrackItem, reframe: ProReframeContext | undefined, _sliceDuration: number, canvas?: { aspect_ratio?: string }): string {
    const fw = (item as any).framing_window;
    const dec = reframe?.decodedSource;
    const v = validateFramingWindow(fw, {
      item: item as any, canvasAspect: canvas?.aspect_ratio ?? reframe?.aspectRatio ?? '9:16',
      decodedWidth: dec?.width ?? null, decodedHeight: dec?.height ?? null, sourcePath: reframe?.sourceStoragePath,
    });
    if (!v.ok) throw new FramingWindowError(v.reasons);
    if (!reframe?.sourceStoragePath) throw new FramingWindowError(['render source identity is missing']);
    const w = v.value;
    const base = item.source_start || 0;
    const kfs = w.keyframes.map((k) => ({ time: Number((k.time - base).toFixed(3)), centerX: k.centerX, centerY: k.centerY }));
    const cs = reframe?.canvasScale ?? 1;
    const dims = canvasDims('9:16', cs);
    const tag = 'vcw' + crypto.createHash('sha256').update(String(item.id || 'x')).digest('hex').slice(0, 16);
    return SmartReframeService.buildGroupFitFilter({
      keyframes: kfs, windowW: w.window.w, windowH: w.window.h, sourceWidth: w.source_width, sourceHeight: w.source_height,
      canvasWidth: dims.width, canvasHeight: dims.height, tag,
    });
  }

  /**
   * Crop filter for one video item slice, mirroring the Quick Clip decision order:
   * per-item manual crop → clip-level smart reframe (dynamic, rebased to the slice
   * window) → blurred layout when no subject → center crop. Title cards need no crop.
   */
  private static buildSliceCropFilter(
    item: EditorTrackItem,
    reframe: ProReframeContext | undefined,
    sliceWindowStartClipRel: number,
    sliceDuration: number,
    canvas?: { background_color?: string; background_spacing?: number; background_corner_radius?: number; aspect_ratio?: string; fit_band?: '4:3' | 'full' }
  ): string | null {
    const cs = reframe?.canvasScale ?? 1;
    const csDims = canvasDims('9:16', cs);
    const ratio = (reframe?.aspectRatio || '9:16') as ClipAspectRatio;

    if ((item as any).manual_placement !== undefined) {
      try { const dims=canvasDims(ratio,cs); return manualPlacementFilter(item,dims.width,dims.height,canvas,reframe?.decodedSource); } catch(e:any) { throw new AppError(e.message,409,'INVALID_MANUAL_PLACEMENT'); }
    }
    if (item.is_title_card) return null;

    if ((item as any).framing_window !== undefined) {
      return ProEditorService.buildFramingWindowFilter(item, reframe, sliceDuration, canvas);
    }

    // Multi-panel scene layout (Three/Four/ScreenShare/Gameplay): each panel is its own source crop.
    const panelCfg = normalizePanels((item as any).panels);
    if (panelCfg) {
      const dims = canvasDims(ratio, cs);
      const bd = {w:dims.width,h:dims.height};
      const tag = 'vcp'+crypto.createHash('sha256').update(String(item.id||'x')).digest('hex').slice(0,12);
      if(panelCfg.slots.some(slot=>slot.sourceRect)&&!reframe?.decodedSource)throw new AppError('Panel source dimensions need review',409,'PANEL_SOURCE_REVIEW_REQUIRED');
      return buildPanelsFilter(panelCfg, bd.w, bd.h, tag,reframe?.decodedSource??undefined);
    }

    // Per-item manual crop override wins over clip-level reframing.
    if (item.crop && (item.crop.mode === 'custom' || item.crop.mode === 'fit' || item.crop.mode === 'fill' || item.crop.mode === 'blur')) {
      // 'fit' letterboxes the whole frame (scale-decrease + pad); 'fill'/'custom'
      // crop to fill the canvas at the (clamped) focus point. Clamping keeps a bad
      // persisted value from pushing the crop window outside the frame (black edges).
      const clampFocus = (v: number | undefined): number =>
        Math.min(1, Math.max(0, typeof v === 'number' && Number.isFinite(v) ? v : 0.5));
      const zoom = Math.min(4, Math.max(1, Number(item.crop.scale ?? 1)));
      const spacingPct = Number(canvas?.background_spacing) || 0;
      const cornerRadius = Number(canvas?.background_corner_radius) || 0;
      const band = fitBandApplies(String(ratio)) && (item.crop.mode === 'fit' || item.crop.mode === 'blur') && effectiveFitBand(canvas as any, item as any) === '4:3';
      const customBackdrop = band || spacingPct > 0 || cornerRadius > 0 || (item.crop.mode === 'fit' && !!canvas?.background_color && canvas.background_color.replace('#', '').toLowerCase() !== '000000');
      if ((item.crop.mode === 'fit' || item.crop.mode === 'blur') && customBackdrop) {
        const spec: CanvasBackdropSpec = { kind: item.crop.mode === 'blur' ? 'blur' : 'color', color: canvas?.background_color, spacingPct, cornerRadius,
          ...(band ? { bandAspect: FIT_BAND_ASPECT, focusX: clampFocus(item.crop.focusX), focusY: clampFocus(item.crop.focusY) } : {}) };
        const tag = 'vcd'+crypto.createHash('sha256').update(String(item.id||'x')).digest('hex').slice(0,12);
        return buildBackdropFitChain(ratio, zoom, spec, tag, cs);
      }
      if (item.crop.mode === 'fit') return buildFitFilter(ratio, zoom, clampFocus(item.crop.focusX), clampFocus(item.crop.focusY), cs);

      if (item.crop.mode === 'blur') {
        // Chain-safe fragment: consumes the trimmed slice stream via split and
        // ends unlabeled, so the caller's comma chain keeps working.
        const tag = 'vcb'+crypto.createHash('sha256').update(String(item.id||'x')).digest('hex').slice(0,12);
        return buildBlurFitChain(ratio, zoom, tag, cs, clampFocus(item.crop.focusX), clampFocus(item.crop.focusY));
      }
      return buildCropFilter(ratio, { focusX: clampFocus(item.crop.focusX), focusY: clampFocus(item.crop.focusY), scale: zoom }, cs);
    }

    // Manual subject tracker (Tracker control): the user picked a subject, so its
    // tracked path drives the crop window for this slice (fill layout only).
    const tr = (item as any).tracker as import('../types/index.js').EditorSubjectTracker | undefined;
    const userLayout = (item as any).crop_config?.layout_mode_source === 'user' ? (item as any).layout_mode : undefined;
    const trWinStart = item.source_start || 0;
    const handoff=(item as any)._tracker_handoff;
    if(handoff&&tr?.enabled&&trWinStart>=handoff.start-1e-5){
      const dims=canvasDims(ratio,cs),filter=buildTrackerHandoffFilter(handoff,trWinStart,sliceDuration,dims.width,dims.height);
      if(filter)return filter;
    }
    const trInWindow = tr?.enabled && Array.isArray(tr.keyframes) ? tr.keyframes.filter((k) => k.time >= trWinStart - 1 && k.time <= trWinStart + sliceDuration + 1) : [];
    if (tr?.enabled && trInWindow.length >= 1 && !userLayout?.match(/^(split|blur|screencast)$/)) {
      const winStart = trWinStart;
      const pick = trInWindow;
      const rebased = pick.map((k) => ({ time: Number(Math.max(0, Math.min(sliceDuration, k.time - winStart)).toFixed(3)), centerX: k.centerX, centerY: k.centerY }));
      const dedup = rebased.filter((k, i) => i === 0 || k.time > rebased[i - 1].time);
      if (dedup.length === 1) return buildCropFilter(ratio, { focusX: dedup[0].centerX, focusY: dedup[0].centerY }, cs);
      return SmartReframeService.buildLayoutCropFilter({
        layoutMode: 'track', aspectRatio: ratio, keyframes: dedup, canvasScale:cs,
        sourceWidth: tr.source_width || 1920, sourceHeight: tr.source_height || 1080, duration: sliceDuration,
      });
    }

    const track = reframe?.track;
    const hasUsableTrack = Boolean(
      reframe &&
      reframe.mode === 'smart' &&
      track &&
      Array.isArray(track.smoothed_keyframes) &&
      track.smoothed_keyframes.length > 0 &&
      !track.isStale
    );

    // An explicit manual Split must not depend on an automatic tracking result.
    if (!hasUsableTrack && userLayout === 'split') {
      const itemSplit = (item as any).crop_config?.split;
      const fallback = reframe?.cropConfig?.split;
      const dims = canvasDims(ratio, cs);
      const tag = 'vcs' + crypto.createHash('sha256').update(String(item.id || 'x')).digest('hex').slice(0, 16);
      return buildManualSplitFilter(dims.width, dims.height,
        itemSplit?.speaker1X ?? fallback?.speaker1X,
        itemSplit?.speaker2X ?? fallback?.speaker2X, tag);
    }

    if (hasUsableTrack && track) {
      // Per-scene layout: a user-set item layout (timeline Split/Fill/Fit/Blur menu)
      // overrides the clip-level layout for this slice only.
      const itemCfg: any = (item as any).crop_config;
      const userItemLayout = itemCfg?.layout_mode_source === 'user' ? (item as any).layout_mode : undefined;
      const effLayout: string = userItemLayout || (reframe!.layoutMode as string);
      const itemSplit = itemCfg?.split;
      // Labeled layout graphs (split/blur/screencast) are embedded inside the
      // per-slice comma chain here, so they must be chain-safe fragments with
      // graph-unique labels - raw [0:v]...[out] forms abort ffmpeg with
      // "Too many inputs specified for the split filter" (editor split exports
      // failed permanently until this).
      const layoutTag = 'vc' + crypto.createHash('sha256').update(String(item.id || 'x')).digest('hex').slice(0, 16);
      const explicitAuto=SmartReframeService.explicitAutoLayoutPlan(track,splitReviewItemCropConfig(item,reframe?.sourceStoragePath||track.metadata?.analyzed_source_path,{start:reframe?.clipStartSec||0,end:(reframe?.clipStartSec||0)+(Number(track.metadata?.clip_duration)||sliceDuration)}),Number(track.metadata?.clip_duration)||sliceDuration,ratio);
      if(nonPortraitAutoFullSourceFit(explicitAuto,ratio))return buildBackdropFitChain(ratio,1,{kind:'blur'},layoutTag,cs);
      const legacyFit=explicitAuto||(!userItemLayout?legacyFit43Plan(track,Number(track.metadata?.clip_duration)||sliceDuration,SmartReframeService.computeGroupFrameGeometry({rawSamples:track.raw_samples,sourceWidth:track.source_width||1920,sourceHeight:track.source_height||1080}),SmartReframeService.isLowConfidenceTrack(track)):undefined);
      if(legacyFit&&ratio==='9:16')return SmartReframeService.buildShotCompositionFilter({plan:freezeAutomaticPlan(legacyFit,item.automatic_framing,reframe?.clipStartSec||0),start:sliceWindowStartClipRel,duration:sliceDuration,sourceWidth:track.source_width||1920,sourceHeight:track.source_height||1080,tag:layoutTag,canvasScale:cs});
      const legacyFallback=!userItemLayout ? legacyPolicyFallback(item.crop_config?.layoutPolicy||reframe?.cropConfig?.layoutPolicy,track,Number(track.metadata?.clip_duration)||sliceDuration) : undefined;
      if(legacyFallback&&ratio==='9:16')return buildBackdropFitChain(ratio,1,{kind:'blur',bandAspect:4/3},layoutTag,cs);
      if (effLayout === 'blur' && ratio === '9:16') {
        return SmartReframeService.buildBlurBackgroundFilter({ canvasWidth: canvasDims(ratio, cs).width, canvasHeight: canvasDims(ratio, cs).height, tag: layoutTag });
      }

      if (effLayout === 'split' || effLayout === 'screencast') {
        const splitGeometry =
          effLayout === 'split'
            ? SmartReframeService.computeSplitSpeakerGeometry({
                rawSamples: (track as any).raw_samples,
                sourceWidth: track.source_width || 1920,
                sourceHeight: track.source_height || 1080,
                speaker1X: itemSplit?.speaker1X ?? reframe!.cropConfig?.split?.speaker1X,
                speaker2X: itemSplit?.speaker2X ?? reframe!.cropConfig?.split?.speaker2X,
              })
            : null;
        return SmartReframeService.buildLayoutCropFilter({
          layoutMode: effLayout as any,
          aspectRatio: ratio,
          keyframes: track.smoothed_keyframes,
          sourceWidth: track.source_width || 1920,
          sourceHeight: track.source_height || 1080,
          duration: sliceDuration,
          speaker1X: itemSplit?.speaker1X ?? reframe!.cropConfig?.split?.speaker1X,
          speaker2X: itemSplit?.speaker2X ?? reframe!.cropConfig?.split?.speaker2X,
          splitGeometry,
          splitFit: (reframe!.cropConfig?.split as any)?.fit,
          splitDividerX: (reframe!.cropConfig?.split as any)?.dividerX,
          tag: layoutTag,
          canvasScale: cs,
          screencastMode: reframe!.cropConfig?.screencast?.mode,
          screencastInsetPosition: reframe!.cropConfig?.screencast?.insetPosition,
          screencastInsetDiameter: reframe!.cropConfig?.screencast?.insetDiameter,
          screencastScreenRatio: reframe!.cropConfig?.screencast?.screenRatio,
          screencastBackground: reframe!.cropConfig?.screencast?.background,
          screencastFacecamBox: SmartReframeService.resolveFacecamBox(reframe!.cropConfig?.screencast, track.metadata),
        });
      }

      if (ratio === '9:16' && track.metadata?.shot_composition_candidate === true) {
        const plan = ProEditorService.resolveShotCompositionPlan(item,reframe!);
        if (plan.length) return SmartReframeService.buildShotCompositionFilter({plan:freezeAutomaticPlan(plan,item.automatic_framing,reframe?.clipStartSec||0),start:sliceWindowStartClipRel,duration:sliceDuration,
          sourceWidth:track.source_width||1920,sourceHeight:track.source_height||1080,tag:layoutTag,canvasScale:cs});
      }
      // Multi-person single-view: keep the whole group visible (blur-fill
      // fit) instead of tight tracking that crops people at the edges.
      const groupFrame = SmartReframeService.computeGroupFrameGeometry({
        rawSamples: (track as any).raw_samples,
        sourceWidth: track.source_width || 1920,
        sourceHeight: track.source_height || 1080,
      });
      if (groupFrame && ratio === '9:16') {
        return SmartReframeService.buildGroupFitFilter({
          keyframes: freezeAutomaticKeyframes(groupFrame.keyframes,item.automatic_framing,reframe?.clipStartSec||0),
          windowW: groupFrame.windowW,
          windowH: groupFrame.windowH,
          sourceWidth: track.source_width || 1920,
          sourceHeight: track.source_height || 1080,
          canvasWidth: csDims.width,
          canvasHeight: csDims.height,
          tag: layoutTag,
        });
      }

      // Same tracking-quality floor as the clip render path: a weak dominant
      // track degrades to the blurred layout instead of a bad tight crop.
      if (!groupFrame && SmartReframeService.isLowConfidenceTrack(track)) {
        logger.warn(
          `[ProEditor] Dominant track score ${Number((track as any).metadata?.dominant_score).toFixed(3)} below tracking floor ${SmartReframeService.TRACK_CONFIDENCE_FLOOR} for editor slice. Degrading to blurred layout.`
        );
        if (ratio === '9:16') {
          return SmartReframeService.buildBlurBackgroundFilter({ canvasWidth: csDims.width, canvasHeight: csDims.height, tag: layoutTag });
        }
        return buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 }, cs);
      }

      // 'track' layout: rebase clip-relative keyframes into slice-local time and
      // extend boundary keyframes so the expression covers the full slice window.
      // Boundary extensions are skipped when an in-window keyframe already sits at
      // the edge — duplicate times would zero-divide the slope pruning downstream.
      const kfs = freezeAutomaticKeyframes(track.smoothed_keyframes,item.automatic_framing,reframe?.clipStartSec||0);
      const windowEnd = sliceWindowStartClipRel + sliceDuration;
      const EPS = 1e-6;
      const rebased: ReframeKeyframe[] = [];
      const hasKfAtStart = kfs.some((k) => Math.abs(k.time - sliceWindowStartClipRel) <= EPS);
      const hasKfAtEnd = kfs.some((k) => Math.abs(k.time - windowEnd) <= EPS);
      const before = [...kfs].reverse().find((k) => k.time < sliceWindowStartClipRel - EPS);
      const after = kfs.find((k) => k.time > windowEnd + EPS);
      if (before && !hasKfAtStart) rebased.push({ time: 0, centerX: before.centerX, centerY: before.centerY });
      for (const k of kfs) {
        if (k.time >= sliceWindowStartClipRel - EPS && k.time <= windowEnd + EPS) {
          rebased.push({
            time: Number(Math.max(0, k.time - sliceWindowStartClipRel).toFixed(3)),
            centerX: k.centerX,
            centerY: k.centerY,
          });
        }
      }
      if (after && !hasKfAtEnd) rebased.push({ time: Number(sliceDuration.toFixed(3)), centerX: after.centerX, centerY: after.centerY });

      if (rebased.length === 0) {
        return buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 }, cs);
      }
      return SmartReframeService.buildLayoutCropFilter({
        layoutMode: 'track',
        aspectRatio: ratio,
        keyframes: rebased,
        sourceWidth: track.source_width || 1920,
        sourceHeight: track.source_height || 1080,
        duration: sliceDuration,
        canvasScale: cs,
      });
    }

    if((item as any).crop_config?.layout_mode_source==='auto')return buildBackdropFitChain(ratio,1,{kind:'blur',bandAspect:4/3,bandPlaceY:automaticFitFocusY(ratio)},'safe'+crypto.createHash('sha256').update(String(item.id||'x')).digest('hex').slice(0,12),cs);
    return buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 }, cs);
  }

  /**
   * Per-item look chain (color adjustments, filter preset, effects, punch-in zoom).
   * Applied inside each slice so every timeline item keeps its own styling instead
   * of the whole render inheriting the first item's look (audit finding M-2).
   * Keyframe times are item-relative, which equals slice-local time after setpts.
   */
  private static buildItemStyleFilters(item: EditorTrackItem, canvasW: number, canvasH: number, fps = 30): string[] {
    const videoFilters: string[] = [];

    if (item.color) {
      const c = item.color;
      // Preview composes brightness and exposure as two CSS brightness()
      // filters, which MULTIPLY each RGB channel. ffmpeg's eq brightness is
      // additive on luma and diverges visibly (measured mean pixel delta ~58
      // at +0.3), so brightness+exposure fold into a lutrgb channel multiply
      // that matches CSS semantics; contrast and saturation stay on eq, where
      // the measured preview/export delta is small (mean ~3 / ~1).
      const bMult = Math.min(4, Math.max(0, (1 + (c.brightness || 0)) * (1 + (c.exposure || 0) * 0.8)));
      if (Math.abs(bMult - 1) > 1e-3) {
        const k = bMult.toFixed(4);
        videoFilters.push(`lutrgb=r='val*${k}':g='val*${k}':b='val*${k}'`);
      }
      const cont = (1.0 + (c.contrast || 0)).toFixed(2);
      const sat = (1.0 + (c.saturation || 0)).toFixed(2);
      videoFilters.push(`eq=contrast=${cont}:saturation=${sat}`);
    }

    if (item.filter && item.filter.preset && item.filter.preset !== 'none') {
      switch (item.filter.preset) {
        case 'warm':
          videoFilters.push('colorbalance=rs=0.1:gs=0.05:bs=-0.1');
          break;
        case 'cool':
          videoFilters.push('colorbalance=rs=-0.1:gs=0.0:bs=0.15');
          break;
        case 'mono':
          // Preview: grayscale(1) contrast(1.2) - include the contrast leg.
          videoFilters.push('hue=s=0');
          videoFilters.push('eq=contrast=1.2');
          break;
        case 'punch':
          // Aligned to the preview's contrast(1.3) saturate(1.4).
          videoFilters.push('eq=contrast=1.3:saturation=1.4');
          break;
        case 'film':
          videoFilters.push('curves=preset=vintage');
          break;
        case 'soft':
          videoFilters.push('eq=contrast=0.90:brightness=0.05');
          break;
        case 'clean':
          videoFilters.push('eq=contrast=1.05:saturation=1.08');
          break;
        case 'creator':
          videoFilters.push('eq=contrast=1.15:saturation=1.30');
          videoFilters.push('colorbalance=rs=0.04:gs=0.02:bs=-0.04');
          break;
      }
    }

    for (const eff of item.effects || []) {
      if (eff.type === 'vignette') {
        videoFilters.push('vignette=PI/4');
      } else if (eff.type === 'blur') {
        const r = Math.max(1, Math.round((eff.intensity || 0.5) * 10 * Math.max(1, canvasH / 1920)));
        videoFilters.push(`boxblur=${r}:1`);
      } else if (eff.type === 'sharpen') {
        videoFilters.push('unsharp=5:5:1.0:5:5:0.0');
      }
    }

    const scaleKeyframes = (item.keyframes || []).filter((k) => k.property === 'scale');
    if (scaleKeyframes.length > 0) {
      const kf = scaleKeyframes[0];
      const kfStart = Math.max(0, kf.time)-Number((item as any)._render_style_source_offset||0);
      const kfDur = 2.5;
      const scaleVal = Math.max(1.02, Math.min(2, kf.value || 1.06));
      const kfEnd = kfStart + kfDur;
      // Punch-in zoom with eased ramp-hold-ramp, matching the producer
      // preview's zoompan curve (0.25s in / 0.35s out). Two earlier forms
      // failed pixel verification: a time-conditional crop size is a silent
      // no-op (crop w/h are init-time), and zoompan does not zoom once the
      // chain contains split/overlay + input seeking. A trim/concat segment
      // zoom aborts the whole render when the punch window extends past the
      // available input. This form chains statically crop+scaled overlay
      // stages, each toggled by overlay's timeline 'enable' over a disjoint
      // sub-window: all size negotiation stays static, no branch can go
      // empty, and a window beyond EOF is simply never shown. Because crop
      // size is init-time, the ease is a 4-step staircase per ramp (a step
      // every ~63-88ms, in motion reads as an ease); the hold is exact.
      const rampIn = Math.min(0.25, kfDur / 2);
      const rampOut = Math.min(0.35, kfDur / 2);
      const STEPS = 4;
      const uid = (String(item.id || 'item').replace(/[^a-zA-Z0-9]/g, '').slice(-8) || 'item');
      type Stage = { zoom: number; t0: number; t1: number };
      const stages: Stage[] = [];
      for (let i = 1; i <= STEPS; i++) {
        stages.push({
          zoom: 1 + ((scaleVal - 1) * i) / STEPS,
          t0: kfStart + (rampIn * (i - 1)) / STEPS,
          t1: kfStart + (rampIn * i) / STEPS,
        });
      }
      stages.push({ zoom: scaleVal, t0: kfStart + rampIn, t1: kfEnd - rampOut });
      for (let j = 1; j <= STEPS; j++) {
        stages.push({
          zoom: 1 + ((scaleVal - 1) * (STEPS - j)) / STEPS,
          t0: kfEnd - rampOut + (rampOut * (j - 1)) / STEPS,
          t1: kfEnd - rampOut + (rampOut * j) / STEPS,
        });
      }
      const parts: string[] = [];
      stages.forEach((st, idx) => {
        const wPunch = Math.round(canvasW / st.zoom);
        const hPunch = Math.round(canvasH / st.zoom);
        const a = `pzA${uid}s${idx}`;
        const b = `pzB${uid}s${idx}`;
        const z = `pzZ${uid}s${idx}`;
        const out = `pzO${uid}s${idx}`;
        // First stage consumes the implicit stream (like the single-stage
        // form did); the last stage leaves its overlay output unlabeled so
        // the comma-joined chain continues from it.
        const inRef = idx === 0 ? '' : `[pzO${uid}s${idx - 1}]`;
        const outRef = idx === stages.length - 1 ? '' : `[${out}]`;
        parts.push(
          `${inRef}split=2[${a}][${b}];[${b}]crop=${wPunch}:${hPunch}:(iw-ow)/2:(ih-oh)/2,scale=${canvasW}:${canvasH}[${z}];[${a}][${z}]overlay=0:0:enable='between(t,${st.t0.toFixed(3)},${st.t1.toFixed(3)})'${outRef}`
        );
      });
      videoFilters.push(parts.join(';'));
    }

    return videoFilters;
  }

  /**
   * Audio tempo chain for a playback speed: atempo is limited to [0.5, 2.0], so
   * out-of-range speeds chain multiple atempo stages (e.g. 4x = 2.0 × 2.0).
   */
  private static audioAtempoChain(speed: number): string {
    if (!Number.isFinite(speed) || speed === 1) return '';
    const factors: number[] = [];
    let s = Math.min(4, Math.max(0.25, speed));
    while (s > 2) { factors.push(2); s /= 2; }
    while (s < 0.5) { factors.push(0.5); s /= 0.5; }
    factors.push(Number(s.toFixed(4)));
    return factors.map((f) => `atempo=${f}`).join(',');
  }

  /**
   * Compiles the entire multi-track EditorProject into a valid FFmpeg RenderGraph V2.
   * Enforces argument array execution with ZERO raw shell string interpolation.
   */
  private static resolveShotCompositionPlan(item:EditorTrackItem,reframe:ProReframeContext){
    const result=resolveMeasuredItemPlan(item,reframe,options=>SmartReframeService.computeShotComposition(options));
    if(result.status==='bypassed')return [];
    if(result.status!=='ready')throw new AppError(`Automatic framing needs source review: ${result.reason}`,409,'AUTOMATIC_PLAN_REVIEW_REQUIRED');
    return result.shots as ReturnType<typeof SmartReframeService.computeShotComposition>;
  }

  /** Bounded adaptive scene contract: same measured shot plan as picture export.
   * Legacy fallback remains unchanged; no claim of a full legacy-layout rewrite. */
  public static captionSceneWindows(project:EditorProject,reframe:ProReframeContext):CaptionLayoutWindow[]{
    reframe={...reframe,track:reframe.track?{...reframe.track,cutLocalRecoveryEligible:cutLocalRecoveryTimelineEligible(project,reframe.clipStartSec||0,Number(reframe.track.metadata?.clip_duration)||project.canvas.duration)} as any:null};
    const physicalOutput=canvasDims(project.canvas.aspect_ratio,reframe.canvasScale??1);
    const source=reframe.decodedSource;
    const persisted=source?captionPersistedPanelWindows(project,source.width,source.height,physicalOutput):[];
    const automatic=()=>{
    const track=reframe.track;
    if(reframe.mode!=='smart'||!track||track.isStale||!track.smoothed_keyframes?.length)return [];
    const expanded=expandSceneLayoutProject(project);
    const items=expanded.tracks.find(t=>t.type==='VIDEO'&&!t.hidden)?.items||[];
    return items.flatMap(item=>{
      const one={...expanded,tracks:[{type:'VIDEO',items:[item]}]};
      // Match ordinary Auto picture export before the experimental-plan gate.
      // captionCompositionWindows owns manual crop/panel/tracker precedence.
      const duration=Number(track.metadata?.clip_duration)||project.canvas.duration;
      const ordinary=SmartReframeService.explicitAutoLayoutPlan(track,splitReviewItemCropConfig(item,reframe.sourceStoragePath||track.metadata?.analyzed_source_path,{start:reframe.clipStartSec||0,end:(reframe.clipStartSec||0)+duration}),duration,project.canvas.aspect_ratio)||
        (item.crop_config?.layout_mode_source!=='user'?legacyFit43Plan(track,duration,SmartReframeService.computeGroupFrameGeometry({rawSamples:track.raw_samples,sourceWidth:track.source_width||1920,sourceHeight:track.source_height||1080}),SmartReframeService.isLowConfidenceTrack(track)):undefined);
      if(project.canvas.aspect_ratio!=='9:16'&&!nonPortraitAutoFullSourceFit(ordinary,project.canvas.aspect_ratio))return [];
      if(ordinary)return captionCompositionWindows(one,ordinary,reframe.clipStartSec||0,track.source_width||1920,track.source_height||1080,physicalOutput,track.metadata?.shot_composition_candidate===true);
      if(track.metadata?.shot_composition_candidate!==true)return [];
      const layout=item.crop_config?.layout_mode_source==='user'?item.layout_mode:reframe.layoutMode;
      if(['blur','split','screencast'].includes(layout||''))return [];
      return captionCompositionWindows(one,ProEditorService.resolveShotCompositionPlan(item,reframe),reframe.clipStartSec||0,track.source_width||1920,track.source_height||1080,physicalOutput,track.metadata?.shot_composition_candidate===true);
    });
    };
    return [...persisted,...automatic()];
  }

  public static prepareTrackerHandoffs(project:EditorProject,reframe?:{track?:any;clipStartSec?:number;cropConfig?:any}):EditorProject{
    if(project.canvas.aspect_ratio==='9:16'&&reframe?.track?.metadata?.shot_composition_candidate===true){
      const track=reframe.track;
      project={...project,tracks:project.tracks.map(t=>t.type!=='VIDEO'?t:{...t,items:t.items.map(item=>{
        if((item as any)._tracker_handoff||!item.tracker?.enabled||item.scene_layout_overrides?.length)return item;
        const plan=SmartReframeService.computeShotComposition(shotPlanOptions({track,candidate:item.crop_config?.automaticLayoutCandidate,layoutPolicy:item.crop_config?.layoutPolicy||reframe.cropConfig?.layoutPolicy,duration:Number(track.metadata?.clip_duration)}));
        const spec=trackerHandoffSpec(item,plan,track.source_width||1920,track.source_height||1080,reframe.clipStartSec||0);
        return spec?{...item,_tracker_handoff:spec}:item;
      })})};
    }
    return project;
  }

  public static compileRenderGraph(
    project: EditorProject,
    sourceVideoPath: string,
    outputPath = '/tmp/render.mp4',
    tmpDir = os.tmpdir(),
    reframe?: ProReframeContext,
    loudnorm?: LoudnormCompileMode
  ): CompiledRenderGraph {
    reframe=reframe?{...reframe,track:reframe.track?{...reframe.track,cutLocalRecoveryEligible:cutLocalRecoveryTimelineEligible(project,reframe.clipStartSec||0,Number(reframe.track.metadata?.clip_duration)||project.canvas.duration)} as any:null}:reframe;
    project=suppressStaleCaptionEmojis(project);
    // Render-only normalization: base crops already use canonical aspect design
    // dimensions. Transitions/overlays must use the same canvas, not stale saved
    // pixel sizes. The requested export tier remains reframe.canvasScale.
    project={...project,canvas:normalizeEditorCanvasAspect(project.canvas)};
    reframe={mode:'fallback_center',layoutMode:'track',track:null,cropConfig:null,clipStartSec:0,...reframe,aspectRatio:(project.canvas.aspect_ratio||reframe?.aspectRatio||'9:16') as ClipAspectRatio};
    // Validate conflicting saved framing channels before evidence resolution can
    // remove an unsupported tracker from a render-only slice.
    for (const t of project.tracks) for (const i of t.items) {
      if (i.framing_window !== undefined) ProEditorService.buildFramingWindowFilter(i, reframe, i.timeline_end-i.timeline_start, project.canvas);
    }
    for(const t of project.tracks)for(const i of t.items)if(i.manual_source_crop){if(i.manual_source_crop.source_path!==reframe.sourceStoragePath||i.manual_source_crop.source_asset_id!==reframe.sourceAssetId)throw new AppError('Manual source crop identity needs review',409,'INVALID_MANUAL_PLACEMENT');assertManualPlacement(i,project.canvas);}
    project=ProEditorService.prepareTrackerHandoffs(project,reframe);
    project=expandSceneLayoutProject(project);
    for (const t of project.tracks) for (const i of t.items) {
      if (i.framing_window !== undefined) ProEditorService.buildFramingWindowFilter(i, reframe, i.timeline_end-i.timeline_start, project.canvas);
    }
    for(const t of project.tracks)for(const i of t.items){try{assertManualPlacement(i,project.canvas)}catch(e:any){throw new AppError(e.message,409,'INVALID_MANUAL_PLACEMENT')}if(i.manual_source_crop&&(i.manual_source_crop.source_path!==reframe.sourceStoragePath||i.manual_source_crop.source_asset_id!==reframe.sourceAssetId))throw new AppError('Manual source crop identity needs review',409,'INVALID_MANUAL_PLACEMENT');}
    assertPanelViewsAssigned(project);
    const inputArgs: string[] = [];
    const filterComplex: string[] = [];
    const outputArgs: string[] = [];
    // Audio-only mirror of the dialogue path (slice a-chains + concat/acrossfade),
    // collected for the two-pass loudnorm measurement graph. Every string appended
    // here is the exact string also appended to filterComplex for that audio chain.
    const audioOnlyChains: string[] = [];
    const qualificationSliceStages:NonNullable<CompiledRenderGraph['sliceStaging']>['stages']=[];
    let qualificationTailStart:number|undefined;

    // Canvas properties
    // Export resolution: the editor canvas is the 1080-class design space; the
    // render canvas is that space times the requested resolution scale.
    const renderCanvasScale = reframe?.canvasScale ?? 1;
    const canvasW = Math.max(2, Math.round(((project.canvas.width || 1080) * renderCanvasScale) / 2) * 2);
    const canvasH = Math.max(2, Math.round(((project.canvas.height || 1920) * renderCanvasScale) / 2) * 2);
    const fps = project.canvas.fps || 30;

    // 1. Primary input: source video
    inputArgs.push('-i', sourceVideoPath);
    let currentInputIdx = 0;
    let sourceAudioLabel = '[0:a]';
    if (reframe?.sourceHasAudio === false) {
      // Keep the normal audio graph/mixing contract for genuinely silent media.
      // This is generated silence, not an invented recording or transcription.
      // It must also reach EOF when a pre-normalized replacement sinks this pad.
      const silentItems=project.tracks.find(t=>t.type==='VIDEO'&&!t.hidden)?.items||[];
      const silenceDuration=Math.max(project.canvas.duration||.1,...silentItems.filter(i=>!i.hidden).map(i=>Number(i.source_end)||((Number(i.source_start)||0)+Math.max(0,i.timeline_end-i.timeline_start)*(i.speed?.speed||1))));
      inputArgs.push('-f','lavfi','-i',`anullsrc=channel_layout=stereo:sample_rate=44100:duration=${silenceDuration.toFixed(6)}`);
      currentInputIdx = 1;
      sourceAudioLabel = '[1:a]';
    }

    // Locate video items
    const videoTracks = project.tracks.filter((t) => t.type === 'VIDEO' && !t.hidden);
    // Only the primary (first) video track forms the base timeline. Secondary VIDEO
    // tracks are B-roll/overlay layers (brollPlanService.insertBrollSuggestions
    // creates them as type 'VIDEO' named 'B-Roll Layer') and are composited by the
    // overlay pass below. Splicing their items into the base concat pulled their
    // window from input 0 (the primary source) instead of their own source_path
    // and shifted/corrupted the base timeline (found during the two-pass loudnorm
    // work, Nov 2026).
    const allVideoItems = primaryVisibleVideoItems(project);
    const primaryAudioGain=(item:EditorTrackItem|undefined)=>{const value=item?.audio?.volume;return videoTracks[0]?.muted||item?.muted?0:typeof value==='number'&&Number.isFinite(value)?Math.min(2,Math.max(0,value)):1;};
    // A uniform base gain belongs after cleanup/normalization, so normalization
    // cannot cancel it. Non-transition ordinary unequal gains are split below.
    const firstGain=allVideoItems.length?primaryAudioGain(allVideoItems[0]):1;
    const uniformGain=allVideoItems.length>0&&allVideoItems.every(i=>primaryAudioGain(i)===firstGain);
    const programGain=uniformGain?firstGain:1;
    // Hard-cut ordinary slices have a known output clock. Reapply unequal gains
    // after normalization without quantizing their boundaries to audio frames.
    const postSliceGains:Array<{duration:number;gain:number}>|null=!uniformGain&&allVideoItems.length>1&&allVideoItems.every(i=>!(i as any).is_title_card&&!(i as any).is_freeze)&&!allVideoItems.slice(1).some(i=>i.transition_in&&resolveXfadeName(i.transition_in.type,i.transition_in.direction))?[]:null;
    const sliceInputGain=(item:EditorTrackItem)=>(uniformGain||postSliceGains!==null)&&primaryAudioGain(item)>0?1:primaryAudioGain(item);

    // Build base video stream
    let videoStreamLabel = '[0:v]';
    let audioStreamLabel = sourceAudioLabel;

    // Base video scaling & crop filter — resolved per slice below (parity with Quick path).
    const canvasDuration = Number((project.canvas.duration || 0).toFixed(3));

    if (allVideoItems.length === 0) {
      // No visible primary item means an empty base, never permission to reveal
      // the original source. Visible overlays and secondary audio still compose.
      filterComplex.push(`color=c=black:s=${canvasW}x${canvasH}:r=${fps}:d=${Math.max(.1,canvasDuration).toFixed(6)},setsar=1,format=yuv420p[base_v]`);
      const emptyAudio=`anullsrc=channel_layout=stereo:sample_rate=44100:duration=${Math.max(.1,canvasDuration).toFixed(6)}[base_a]`;
      filterComplex.push(emptyAudio);
      audioOnlyChains.push(emptyAudio);
      videoStreamLabel='[base_v]';
      audioStreamLabel='[base_a]';
    } else if (usesGeneratedSliceGraph(allVideoItems,canvasDuration)) {
      // Multiple timeline segments: slice real video, or synthesize title cards,
      // then concat (no transitions) or an xfade/acrossfade chain (transitions).
      // Each slice honors its playback speed; deliberate timeline gaps are padded
      // so the export preserves the canvas layout the preview shows.
      const vLabels: string[] = [];
      const aLabels: string[] = [];
      const sliceDurations: number[] = [];
      const UNIFORM_AUDIO = 'aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo';
      let prevTimelineEnd: number | null = null;

      for (let i = 0; i < allVideoItems.length; i++) {
        const item = allVideoItems[i];
        const qualificationStageStart=filterComplex.length;
        const vSlice = `[v_slice_${i}]`;
        const aSlice = `[a_slice_${i}]`;
        const generated=Boolean((item as any).is_title_card||(item as any).is_freeze);
        const timelineDur = Math.max(generated?1/fps:.1, item.timeline_end - item.timeline_start);
        const generatedFrames=Math.max(1,Math.round(item.timeline_end*fps)-Math.round(item.timeline_start*fps));
        const speed = Math.min(4, Math.max(0.25, item.speed?.speed || 1.0));
        const speedVideo = speed !== 1 ? `,setpts=PTS/${speed}` : '';
        const speedAudio = ProEditorService.audioAtempoChain(speed);
        const gap =
          prevTimelineEnd !== null ? Math.max(0, item.timeline_start - prevTimelineEnd) : Math.max(0,item.timeline_start);
        const gapPad = Math.round(gap * fps) > 0;
        prevTimelineEnd = item.timeline_end;

        if ((item as any).is_title_card) {
          // Title card: a solid-colour frame with centred text + matching silent audio.
          const bgHex = ProEditorService.sanitizeHexColor((item as any).background_color, '0B0D12');
          const cardText = ProEditorService.escapeDrawtext((item as any).title_card_text || item.name || '');
          const fontSize = Math.max(32, Math.round(canvasH * 0.06));

          inputArgs.push('-f', 'lavfi', '-i', `color=c=0x${bgHex}:s=${canvasW}x${canvasH}:r=${fps}:d=${((generatedFrames/fps+1/fps)*speed).toFixed(6)}`);
          currentInputIdx++;
          const colorIdx = currentInputIdx;
          inputArgs.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');
          currentInputIdx++;
          const silenceIdx = currentInputIdx;

          const drawtext = cardText
            ? `,drawtext=text='${cardText}':fontcolor=white:fontsize=${fontSize}:x=(w-text_w)/2:y=(h-text_h)/2`
            : '';
          const padV = gapPad ? `,tpad=start_duration=${gap.toFixed(3)}:color=black` : '';
          const padA = gapPad ? `,adelay=delays=${Math.round(gap*1000)}:all=1` : '';
          filterComplex.push(`[${colorIdx}:v]setpts=PTS-STARTPTS${speedVideo},fps=${fps}${drawtext},setsar=1,format=yuv420p,trim=end_frame=${generatedFrames},setpts=N/(${fps}*TB)${padV}${vSlice}`);
          const titleAChain = `[${silenceIdx}:a]atrim=0:${(timelineDur * speed).toFixed(6)},asetpts=PTS-STARTPTS${speedAudio ? ',' + speedAudio : ''},${UNIFORM_AUDIO}${padA}${aSlice}`;
          filterComplex.push(titleAChain);
          audioOnlyChains.push(titleAChain);
          sliceDurations.push(timelineDur + gap);
        } else if ((item as any).is_freeze) {
          // Freeze frame: hold the exact source frame for the whole span by
          // selecting the first frame and cloning it. A timeline gap is black
          // before the hold, not an extension of the frozen source picture.
          const T = Number((item as any).freeze_source_time ?? item.source_start ?? 0);
          const lead = Math.min(0.1, timelineDur);
          inputArgs.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');
          currentInputIdx++;
          const silenceIdx = currentInputIdx;
          const windowStartClipRelFreeze = T - (reframe?.clipStartSec ?? 0);
          const freezeCrop = ProEditorService.buildSliceCropFilter(item, reframe, windowStartClipRelFreeze, timelineDur, project.canvas);
          const freezeStyle = ProEditorService.buildItemStyleFilters(item, canvasW, canvasH, fps);
          const chain = [`trim=start=${T.toFixed(3)}:end=${(T + lead).toFixed(3)}`, 'select=eq(n\\,0)', 'setpts=PTS-STARTPTS'];
          if (freezeCrop) chain.push(freezeCrop);
          chain.push(...freezeStyle);
          chain.push(
            `tpad=stop_mode=clone:stop_duration=${timelineDur.toFixed(3)}`,
            `trim=duration=${timelineDur.toFixed(3)}`,
            `fps=${fps}`,
            'setsar=1',
            'format=yuv420p'
          );
          chain.push(`trim=end_frame=${generatedFrames}`,`setpts=N/(${fps}*TB)`);
          if (gapPad) chain.push(`tpad=start_duration=${gap.toFixed(3)}:color=black`);
          filterComplex.push(`[0:v]${chain.join(',')}${vSlice}`);
          const freezeAChain = `[${silenceIdx}:a]atrim=0:${(timelineDur + gap).toFixed(3)},asetpts=PTS-STARTPTS,${UNIFORM_AUDIO}${aSlice}`;
          filterComplex.push(freezeAChain);
          audioOnlyChains.push(freezeAChain);
          sliceDurations.push(timelineDur + gap);
        } else {
          // Ordinary edits can contain a deliberate one-frame gap. A fixed50ms
          // cutoff drops it at30fps and shortens the saved timeline.
          const gapPad = Math.round(gap * fps) > 0;
          const startStr = (item.source_start || 0).toFixed(6);
          const srcEnd = item.source_end !== undefined ? item.source_end : (item.source_start || 0) + timelineDur * speed;
          const endStr = srcEnd.toFixed(6);
          const sourceWindowSec = Math.max(0.1, srcEnd - (item.source_start || 0));
          const sliceDur = sourceWindowSec / speed;
          // Keyframes are clip-relative; slices trim straight from the source file, so
          // the slice-local window starts at source_start - clipStart.
          const windowStartClipRel = (item.source_start || 0) - (reframe?.clipStartSec ?? 0);
          const sliceCrop = ProEditorService.buildSliceCropFilter(item, reframe, windowStartClipRel, usesAutomaticSourceClock(item,reframe?.track?.metadata?.shot_composition_candidate === true) || item.tracker?.enabled ? sourceWindowSec : timelineDur, project.canvas);
          const styleFilters = ProEditorService.buildItemStyleFilters(item, canvasW, canvasH, fps);
          const exactAutoClock=usesAutomaticSourceClock(item,reframe?.track?.metadata?.shot_composition_candidate === true);
          const chain = [`trim=start=${startStr}:end=${endStr}`, exactAutoClock?`settb=AVTB,setpts=PTS-${startStr}/TB`:'setpts=PTS-STARTPTS'];
          if (sliceCrop) chain.push(sliceCrop);
          chain.push(...styleFilters);
          // Speed change must run BEFORE fps: resampling first and then retimestamping
          // halves/doubles the effective cadence and feeds xfade an invalid frame rate.
          if (speed !== 1) chain.push(...(exactAutoClock?['settb=1/120000']:[]),`setpts=PTS/${speed}`);
          chain.push(exactAutoClock?`fps=${fps}:start_time=0`:`fps=${fps}`, 'setsar=1', 'format=yuv420p');
          if (exactAutoClock) {
            const frames=Math.max(1,Math.round((item.timeline_start+sliceDur)*fps)-Math.round(item.timeline_start*fps));
            chain.push('tpad=stop_mode=clone:stop_duration=0.1',`trim=end_frame=${frames}`,`setpts=N/(${fps}*TB)`);
          }
          if (gapPad) chain.push(`tpad=start_duration=${gap.toFixed(3)}:color=black`);
          filterComplex.push(`[0:v]${chain.join(',')}${vSlice}`);

          const aChain = [`atrim=start=${startStr}:end=${endStr}`, 'asetpts=PTS-STARTPTS'];
          if (speedAudio) aChain.push(speedAudio);
          aChain.push(`volume=${sliceInputGain(item).toFixed(6)}`,UNIFORM_AUDIO);
          if (gapPad) aChain.push(`adelay=delays=${Math.round(gap*1000)}:all=1`);
          const sliceAChain = `${sourceAudioLabel}${aChain.join(',')}${aSlice}`;
          filterComplex.push(sliceAChain);
          audioOnlyChains.push(sliceAChain);
          sliceDurations.push(sliceDur + gap);
          postSliceGains?.push({duration:Math.max(0,srcEnd-(item.source_start||0))/speed+gap,gain:primaryAudioGain(item)});
        }
        qualificationSliceStages.push({filterComplex:filterComplex.slice(qualificationStageStart),videoMap:vSlice,audioMap:aSlice});
        vLabels.push(vSlice);
        aLabels.push(aSlice);
      }

      // Transition chain: xfade for video, acrossfade for audio. Only entered when
      // at least one real (non-cut) transition exists — renders without transitions
      // keep the previous concat path byte-for-byte.
      const boundaryHasTransition = allVideoItems
        .slice(1)
        .some((item) => item.transition_in && resolveXfadeName(item.transition_in.type, item.transition_in.direction));

      if (!boundaryHasTransition) {
        qualificationTailStart=filterComplex.length;
        const concatInputs = vLabels.map((v, i) => `${v}${aLabels[i]}`).join('');
        filterComplex.push(`${concatInputs}concat=n=${allVideoItems.length}:v=1:a=1[base_v][base_a]`);
        audioOnlyChains.push(`${aLabels.join('')}concat=n=${allVideoItems.length}:v=0:a=1[base_a]`);
        videoStreamLabel = '[base_v]';
        audioStreamLabel = '[base_a]';
      } else {
        let accV = vLabels[0];
        let accA = aLabels[0];
        let accDur = sliceDurations[0];
        for (let i = 1; i < allVideoItems.length; i++) {
          const transition = allVideoItems[i].transition_in;
          const isLast = i === allVideoItems.length - 1;
          const outV = isLast ? '[base_v]' : `[xv_${i}]`;
          const outA = isLast ? '[base_a]' : `[xa_${i}]`;

          let xfadeName = transition ? resolveXfadeName(transition.type, transition.direction) : null;
          let duration = 0;
          if (xfadeName) {
            const preset = getTransitionPreset(transition!.type);
            duration = clampTransitionDuration(
              transition!.duration ?? preset?.defaultDurationSec ?? 0.5,
              preset?.defaultDurationSec ?? 0.5
            );
            duration = Math.min(duration, sliceDurations[i - 1] * 0.45, sliceDurations[i] * 0.45);
          }
          if (!xfadeName || duration < 0.05) {
            // Hard cut inside the linear xfade chain: a single-frame crossfade is
            // visually a cut and keeps the graph a single filter path.
            xfadeName = 'fade';
            duration = 1 / fps;
          }
          const offset = Math.max(0, accDur - duration);
          let incomingLabel = vLabels[i];
          let xfadeOut = outV;
          if (transition?.type === 'zoom_lite' && duration >= 0.05) {
            // FFmpeg xfade has no zoom transition. Build one: the first `duration`
            // seconds of the incoming slice scale 1.25 -> 1.0 (per-frame scale +
            // fixed-size center crop), then concat with the untouched remainder and
            // crossfade — the incoming clip visibly zooms into place as it fades in.
            const dStr = duration.toFixed(3);
            const zFrames = Math.max(2, Math.round(duration * fps));
            // Per-frame zoom 1.25 -> 1.0 across the head segment (d=1 keeps cadence;
            // scale+crop cannot animate size because crop cannot reinit mid-stream).
            const zExpr = `1.25-0.25*on/${zFrames - 1}`;
            filterComplex.push(
              `${vLabels[i]}split=2[zzh_${i}][zzr_${i}]`,
              `[zzh_${i}]trim=start=0:end=${dStr},setpts=PTS-STARTPTS,` +
                `zoompan=z='${zExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${canvasW}x${canvasH}:fps=${fps}[zzh2_${i}]`,
              `[zzr_${i}]trim=start=${dStr},setpts=PTS-STARTPTS[zzr2_${i}]`,
              // fps normalizes the branch timebase to match the sibling slice (xfade
              // requires identical timebases on both inputs).
              `[zzh2_${i}][zzr2_${i}]concat=n=2:v=1:a=0,fps=${fps},setsar=1[zzb_${i}]`
            );
            incomingLabel = `[zzb_${i}]`;
            xfadeName = 'fade';
          }
          filterComplex.push(
            `${accV}${incomingLabel}xfade=transition=${xfadeName}:duration=${duration.toFixed(3)}:offset=${offset.toFixed(3)}${xfadeOut}`
          );
          const acrossfadeChain = `${accA}${aLabels[i]}acrossfade=d=${duration.toFixed(3)}${outA}`;
          filterComplex.push(acrossfadeChain);
          audioOnlyChains.push(acrossfadeChain);
          accV = outV;
          accA = outA;
          accDur = accDur + sliceDurations[i] - duration;
        }
        videoStreamLabel = '[base_v]';
        audioStreamLabel = '[base_a]';
      }
    } else {
      // Single video item: the caller input-seeks with -ss clipStart, so filter time
      // is already clip-relative and the item keeps its own crop + styling.
      const single = allVideoItems[0];
      const candidateComposition = reframe?.track?.metadata?.shot_composition_candidate === true;
      const sourceClockComposition = usesAutomaticSourceClock(single,candidateComposition);
      const singleSourceStart = sourceClockComposition ? Math.max(0, (single?.source_start || 0) - (reframe?.clipStartSec ?? 0)) : 0;
      const singleSourceDuration = sourceClockComposition && single ? automaticSourceWindow(single,reframe?.clipStartSec||0,canvasDuration||10).sourceDuration : (canvasDuration || 10) * (single?.tracker?.enabled ? Math.min(4, Math.max(.25, single?.speed?.speed || 1)) : 1);
      const singleCrop = single ? ProEditorService.buildSliceCropFilter(single, reframe, singleSourceStart, singleSourceDuration, project.canvas) : null;
      const styleFilters = single ? ProEditorService.buildItemStyleFilters(single, canvasW, canvasH, fps) : [];
      const singleSpeed = single ? Math.min(4, Math.max(0.25, single.speed?.speed || 1.0)) : 1.0;
      const parts: string[] = [];
      if (singleCrop) parts.push(singleCrop);
      parts.push(...styleFilters);
      // 120000 is exact for 30fps at supported .5/1/2x rates; AVTB
      // truncates odd half-frame PTS and can advance a hard cut by one frame.
      if (singleSpeed !== 1) parts.push(...(sourceClockComposition?['settb=1/120000']:[]),`setpts=PTS/${singleSpeed}`);
      parts.push(sourceClockComposition?`fps=${fps}:start_time=0`:`fps=${fps}`, 'format=yuv420p');
      if (sourceClockComposition) {
        // A 24fps source's final PTS is before its full duration. Resampling
        // it to 30fps can otherwise drop the final output frame even without
        // cuts. Bound the tail hold and enforce the declared frame budget.
        parts.push('tpad=stop_mode=clone:stop_duration=0.1',
          `trim=end_frame=${Math.max(1,Math.round((canvasDuration||10)*fps))}`,`setpts=N/(${fps}*TB)`);
      }
      // No comma between the input pad and the first filter: `[0:v],fps=...` parses
      // as an empty filter and aborts every single-item render (found by Phase 1b tests).
      filterComplex.push(`${videoStreamLabel}${parts.join(',')}[base_v]`);
      videoStreamLabel = '[base_v]';
      if (singleSpeed !== 1) {
        const atempo = ProEditorService.audioAtempoChain(singleSpeed);
        if (atempo) {
          const speedChain = `${audioStreamLabel}${atempo}[base_a_speed]`;
          filterComplex.push(speedChain);
          audioOnlyChains.push(speedChain);
        }
        audioStreamLabel = atempo ? '[base_a_speed]' : audioStreamLabel;
      }
    }

    if(allVideoItems.length===1&&!usesGeneratedSliceGraph(allVideoItems,canvasDuration)&&programGain===0){
      const muteChain=`${audioStreamLabel}volume=0[base_a_muted]`;
      filterComplex.push(muteChain);audioOnlyChains.push(muteChain);audioStreamLabel='[base_a_muted]';
    }

    // Preserve an explicit empty canvas tail before overlays and secondary audio.
    // Transition overlap timing is separate and must not be inferred from item ends.
    const lastBaseEnd=allVideoItems[allVideoItems.length-1]?.timeline_end;
    const terminalGap=lastBaseEnd===undefined?0:Math.max(0,canvasDuration-lastBaseEnd);
    const hasBaseTransition=allVideoItems.slice(1).some(i=>i.transition_in&&resolveXfadeName(i.transition_in.type,i.transition_in.direction));
    const terminalFrames=Math.round(canvasDuration*fps)-Math.round((lastBaseEnd??canvasDuration)*fps);
    if (terminalFrames>0 && !hasBaseTransition) {
      filterComplex.push(`color=c=black:s=${canvasW}x${canvasH}:r=${fps}:d=${(terminalGap+1/fps).toFixed(6)},trim=end_frame=${terminalFrames},setsar=1,format=yuv420p[terminal_black]`);
      filterComplex.push(`${videoStreamLabel}[terminal_black]concat=n=2:v=1:a=0[base_v_tail]`);
      const tailAudio=`${audioStreamLabel}apad=pad_dur=${terminalGap.toFixed(6)},atrim=duration=${canvasDuration.toFixed(6)}[base_a_tail]`;
      filterComplex.push(tailAudio);
      audioOnlyChains.push(tailAudio);
      videoStreamLabel='[base_v_tail]';
      audioStreamLabel='[base_a_tail]';
    }

    // 1b. Overlay / B-Roll Video & Image Layers
    const secondaryTracks = project.tracks.filter(
      (t) =>
        !t.hidden &&
        (t.name.toLowerCase().includes('b-roll') ||
          (t.type === 'VIDEO' && t !== videoTracks[0]) ||
          t.type === 'IMAGE' ||
          t.type === 'OVERLAY')
    );

    for (const st of secondaryTracks) {
      for (const item of st.items) {
        if (item.hidden) continue;
        let assetPath = cacheBundledCaptionEmoji(item.source_path,tmpDir)??item.source_path;
        // Synthesized card backgrounds (social card chrome): no source asset;
        // the PNG is rendered here from the item's own geometry so it always
        // matches the preview's CSS borderRadius rendering.
        const cardSpec = (item as any).card as { width: number; height: number; radius: number; color: string } | undefined;
        if (!assetPath && cardSpec) {
          const cardPath = editorCachePath(tmpDir, 'card', item.id, '.png');
          if (!fs.existsSync(cardPath)) {
            fs.writeFileSync(cardPath, roundedCardPng(cardSpec.width, cardSpec.height, cardSpec.radius, cardSpec.color));
          }
          assetPath = cardPath;
        }
        if (!assetPath) continue;

        // Defense in depth: items persisted before validation existed must not
        // reach FFmpeg. Disallowed sources are skipped with a warning.
        if (!isAllowedEditorSourcePath(project.user_id, assetPath)) {
          logger.warn(`[ProEditor] Skipping disallowed overlay asset for item ${item.id}: ${assetPath.slice(0, 80)}`);
          continue;
        }

        // Check if remote URL was already downloaded / cached into tmpDir
        if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
          const ext = overlayAssetExtension(assetPath);
          const localCachePath = editorCachePath(tmpDir, 'overlay', item.id, ext);
          if (fs.existsSync(localCachePath)) {
            assetPath = localCachePath;
          }
        }

        if (!fs.existsSync(assetPath)) continue;

        currentInputIdx++;
        const isGif = assetPath.toLowerCase().endsWith('.gif');
        if (isGif) {
          inputArgs.push('-ignore_loop', '0');
        }
        inputArgs.push('-i', assetPath);

        const dur = Math.max(0.1, item.timeline_end - item.timeline_start);
        const start = item.timeline_start;
        const end = item.timeline_end;
        const brollTag = `[broll_v_${currentInputIdx}]`;
        const nextCompTag = `[comp_v_${currentInputIdx}]`;

        const isElementOrSticker =
          st.type === 'OVERLAY' ||
          item.type === 'OVERLAY' ||
          (!st.name.toLowerCase().includes('b-roll') && item.type === 'IMAGE');

        if (isElementOrSticker) {
          const scaleVal = item.transform?.scale || 1.0;
          // Versioned semantics: 'design_center' items (new inserts) speak the
          // preview's center-origin 360x640 design space; unmarked legacy items
          // keep the historical raw-canvas-px interpretation unchanged.
          const designSpace = item.transform?.position_space === 'design_center';
          // Design canvas dims per aspect, same convention as TEXT layers.
          const designW = canvasH > canvasW ? 360 : canvasH === canvasW ? 480 : 640;
          const designH = canvasH > canvasW ? 640 : canvasH === canvasW ? 480 : 360;
          const unitX = designSpace ? canvasW / designW : 1;
          const unitY = designSpace ? canvasH / designH : 1;
          // Card items carry their exact design width; other design_center
          // items use the preview's 280px cap as the base.
          const baseDesignW = designSpace ? ((item as any).card?.width ?? 280) : 360;
          // The legacy 80px floor belongs to the native render canvas. Keeping
          // it in output pixels doubles small emoji/stickers in 360p exports.
          // Preserve unmarked legacy sizing and native-tier behavior.
          const minOverlayW = designSpace ? Math.max(1, 80 * renderCanvasScale) : 80;
          const targetW = Math.round(Math.min(canvasW * 0.85, Math.max(minOverlayW, baseDesignW * scaleVal * unitX)));
          const posX = Math.round((item.transform?.position_x || 0) * unitX);
          const posY = Math.round((item.transform?.position_y || 0) * unitY);
          const opacity = item.transform?.opacity ?? 1.0;
          const rotation = item.transform?.rotation || 0;

          const filters: string[] = [`fps=${fps}`];
          if (isGif) {
            filters.push(`trim=duration=${dur.toFixed(2)},setpts=PTS-STARTPTS`);
          } else if (item.type === 'IMAGE' || item.type === 'OVERLAY') {
            filters.unshift('loop=loop=-1:size=1:start=0');
          }
          filters.push(`scale=${targetW}:-1:force_original_aspect_ratio=decrease`);
          if (opacity < 0.99) {
            filters.push(`format=rgba,colorchannelmixer=aa=${opacity.toFixed(2)}`);
          }
          if (rotation !== 0) {
            filters.push(`rotate='${rotation}*PI/180':c=none:ow='rotw(${rotation}*PI/180)':oh='roth(${rotation}*PI/180)'`);
          }

          filterComplex.push(`[${currentInputIdx}:v]${filters.join(',')}${brollTag}`);
          filterComplex.push(
            `${videoStreamLabel}${brollTag}overlay=x='(W-w)/2+${posX}':y='(H-h)/2+${posY}':enable='between(t,${start.toFixed(2)},${end.toFixed(2)})':format=auto${nextCompTag}`
          );
        } else {
          const fitMode = item.crop?.mode || 'fill';
          const scaleCropFilter =
            fitMode === 'fit'
              ? `scale=${canvasW}:${canvasH}:force_original_aspect_ratio=decrease,pad=${canvasW}:${canvasH}:(ow-iw)/2:(oh-ih)/2`
              : `scale=${canvasW}:${canvasH}:force_original_aspect_ratio=increase,crop=${canvasW}:${canvasH}`;

          if (item.type === 'IMAGE') {
            filterComplex.push(
              `[${currentInputIdx}:v]loop=loop=-1:size=1:start=0,fps=${fps},${scaleCropFilter}${brollTag}`
            );
          } else {
            const srcStart = item.source_start || 0;
            filterComplex.push(
              `[${currentInputIdx}:v]trim=start=${srcStart.toFixed(2)}:duration=${dur.toFixed(2)},setpts=PTS-STARTPTS+${start.toFixed(2)}/TB,fps=${fps},${scaleCropFilter}${brollTag}`
            );
          }

          filterComplex.push(
            `${videoStreamLabel}${brollTag}overlay=x=0:y=0:enable='between(t,${start.toFixed(2)},${end.toFixed(2)})'${nextCompTag}`
          );
        }

        videoStreamLabel = nextCompTag;
      }
    }

    // 2. Text layers (sorted by z_index)
    const textTracks = project.tracks.filter((t) => t.type === 'TEXT' && !t.hidden);
    const allTextItems: EditorTrackItem[] = textTracks
      .flatMap((tt) => tt.items)
      .filter((ti) => ti.text && ti.text.text && !ti.hidden)
      .sort((a, b) => (a.z_index || 10) - (b.z_index || 10));

    for (const ti of allTextItems) {
      // Rounded background card: when the item asks for a rounded background
      // and its animation keeps the block centered (none/pop/scale/fade), draw
      // one synthesized rounded card under the whole block instead of ffmpeg's
      // per-line square boxes - matching the preview's single rounded card.
      // Other animations keep the legacy per-line boxes (named limit).
      let forceNoBox = false;
      const wantsRoundedCard =
        !!ti.text?.background_color &&
        (ti.text?.background_corner_radius ?? 0) > 0 &&
        ['none', 'pop', 'scale', 'fade'].includes(ti.text?.animation || 'none');
      if (wantsRoundedCard) {
        const layout = ProEditorService.layoutTextBlock(ti, canvasW, canvasH, project.canvas.aspect_ratio || '9:16');
        const bbox = layout && ProEditorService.measureTextBlockBBox(layout, ti.text?.font_weight, canvasW, canvasH);
        if (layout && bbox) {
          // Card box mirrors the preview's CSS box, not the raw ink bbox:
          // - padding is asymmetric (pad vertical, pad*1.5 horizontal),
          // - height uses line boxes (fontSize * line_height per line, default
          //   1.2) rather than the ink height,
          // - width includes the CSS letter-spacing allowance (drawtext cannot
          //   track; the card still covers the tracked width the preview shows),
          // - width caps at 90% of the canvas like the preview's max width.
          const pad = layout.boxBorderW;
          const padH = Math.round(pad * 1.5);
          const textStyle = ti.text as { line_height?: number; letter_spacing?: number } | undefined;
          const lineHeightFactor = Number(textStyle?.line_height) > 0 ? Number(textStyle?.line_height) : 1.2;
          const trackingPx = Number(textStyle?.letter_spacing) > 0 ? Number(textStyle?.letter_spacing) * layout.scaleRatio : 0;
          const maxLineChars = Math.max(1, ...layout.safeLines.map((l) => l.replace(/\\/g, '').length));
          const nLines = layout.safeLines.length;
          const cardW = Math.min(
            Math.round(0.9 * canvasW),
            Math.round(bbox.w + trackingPx * (maxLineChars - 1) + 2 * padH)
          );
          const cardH = Math.round(nLines * layout.scaledFontSize * lineHeightFactor + 2 * pad);
          const blockCx = bbox.x + bbox.w / 2;
          const blockCy = bbox.y + bbox.h / 2;
          const cardX = Math.max(0, Math.min(canvasW - cardW, Math.round(blockCx - cardW / 2)));
          const cardY = Math.max(0, Math.min(canvasH - cardH, Math.round(blockCy - cardH / 2)));
          const radius = Math.round((ti.text!.background_corner_radius || 0) * layout.scaleRatio);
          const rawBg = (ti.text!.background_color || '').trim().replace(/^#/, '');
          const alpha = /^[0-9a-fA-F]{8}$/.test(rawBg) ? parseInt(rawBg.slice(6, 8), 16) / 255 : 0.8;
          const cardPath = editorCachePath(tmpDir, 'textcard', ti.id, '.png');
          if (!fs.existsSync(cardPath)) {
            fs.writeFileSync(cardPath, roundedCardPng(cardW, cardH, radius, `#${rawBg.slice(0, 6)}`));
          }
          inputArgs.push('-i', cardPath);
          currentInputIdx++;
          const cardTag = `[textcard_${currentInputIdx}]`;
          const nextCardLabel = `[txtcard_${ti.id.slice(0, 6)}]`;
          const alphaChain = alpha < 0.99 ? `,format=rgba,colorchannelmixer=aa=${alpha.toFixed(2)}` : '';
          filterComplex.push(`[${currentInputIdx}:v]loop=loop=-1:size=1:start=0,fps=${fps}${alphaChain}${cardTag}`);
          filterComplex.push(
            `${videoStreamLabel}${cardTag}overlay=x=${cardX}:y=${cardY}:enable='between(t,${layout.start.toFixed(2)},${layout.end.toFixed(2)})':format=auto${nextCardLabel}`
          );
          videoStreamLabel = nextCardLabel;
          forceNoBox = true;
        }
      }
      const drawtextFilter = ProEditorService.compileTextLayerDrawtext(
        ti,
        canvasW,
        canvasH,
        project.canvas.aspect_ratio || '9:16',
        forceNoBox
      );
      if (drawtextFilter) {
        const nextLabel = `[txt_${ti.id.slice(0, 6)}]`;
        filterComplex.push(`${videoStreamLabel}${drawtextFilter}${nextLabel}`);
        videoStreamLabel = nextLabel;
      }
    }

    // 2b. ASS Subtitles (burn if subtitles.ass exists in tmpDir)
    const assPath = path.join(tmpDir, 'subtitles.ass');
    if (fs.existsSync(assPath)) {
      const safeAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\\\:');
      const nextLabel = `[sub_v_${currentInputIdx}]`;
      filterComplex.push(`${videoStreamLabel}ass=${safeAss}${assFontsDirArg()}${nextLabel}`);
      videoStreamLabel = nextLabel;
    }

    // 3. Audio processing: Speech cleanup, secondary tracks, dynamic ducking & master limiting
    const audioFilters: string[] = [];
    const streamsToMix: string[] = [];

    // Excluded lanes/items must not select processing for audible dialogue.
    const visibleAudioConfigItems = project.tracks.filter(t=>!t.hidden&&!t.muted).flatMap(t=>t.items.filter(i=>!i.hidden&&!i.muted));
    const primaryAudioItem = visibleAudioConfigItems
      .find((i) => i.audio?.enhancement && i.audio.enhancement.preset !== 'off');

    // Loudness normalization is emitted at exactly one of two sites (enhancement
    // chain step 7, or the plain normalized flag). Both honor the loudnorm compile
    // mode so the render path can do measure-then-apply two-pass normalization:
    // one-pass loudnorm buffers until EOF and stalls the muxer, which piled up
    // ~740MB of decoded frames on a 120s source and OOM-killed renders (Nov 2026).
    let loudnormTargetI: number | null = null;
    const buildLoudnorm = (targetI: number): string => {
      if (loudnorm === 'measure') return LoudnormTwoPassService.buildMeasureFilter(targetI, -2.0, 11);
      if (loudnorm && typeof loudnorm === 'object' && 'measured' in loudnorm) {
        return LoudnormTwoPassService.buildLinearGainFilter(targetI, loudnorm.measured);
      }
      return `loudnorm=I=${targetI}:TP=-2.0:LRA=11`;
    };
    const preNormPath =
      loudnorm && typeof loudnorm === 'object' && 'preNormalizedDialoguePath' in loudnorm
        ? loudnorm.preNormalizedDialoguePath
        : null;
    if (preNormPath) {
      // The dialogue program (slice trims/speed/concat, enhancement, legacy
      // dynamic loudnorm, fades) was pre-rendered into a bounded audio-only WAV
      // because linear loudnorm is infeasible for the measured peaks/range and
      // in-graph one-pass loudnorm stalls the muxer (OOM on long sources).
      // Inject the WAV as the dialogue source; nothing else may consume the
      // base chain's audio pad in this mode, so sink it when it is filter-produced.
      inputArgs.push('-i', preNormPath);
      currentInputIdx++;
      if (!/^\[\d+:[au]\]$/.test(audioStreamLabel)) {
        filterComplex.push(`${audioStreamLabel}anullsink`);
      }
      filterComplex.push(`[${currentInputIdx}:a]anull[dialogue_pre_gain]`);
    } else {
      if (primaryAudioItem?.audio?.enhancement) {
        const enh = primaryAudioItem.audio.enhancement;
        let loudnormFilter: string | undefined;
        if (enh.normalize_enabled && loudnorm !== 'off') {
          loudnormTargetI = AudioEnhancementService.resolveTargetLufs(enh);
          loudnormFilter = buildLoudnorm(loudnormTargetI);
        }
        const enhanceFilters = AudioEnhancementService.compileFilterGraph(
          enh,
          loudnormFilter ? { loudnormFilter } : undefined
        );
        audioFilters.push(...enhanceFilters);
      } else {
        const needsNormalize = visibleAudioConfigItems.some(i=>i.audio?.normalized);
        if (needsNormalize && loudnorm !== 'off') {
          loudnormTargetI = -16;
          audioFilters.push(buildLoudnorm(-16));
        }
      }

      // Saved edge controls win, including zero. New speech baselines seed these
      // values from word-free time, not across an opening/closing spoken word.
      const edgeFades=dialogueProgramFades(allVideoItems,project.canvas.duration);
      if(edgeFades.fade_in>0)audioFilters.push(`afade=t=in:ss=0:d=${edgeFades.fade_in.toFixed(3)}`);
      if(edgeFades.fade_out>0)audioFilters.push(`afade=t=out:st=${Math.max(0,project.canvas.duration-edgeFades.fade_out).toFixed(3)}:d=${edgeFades.fade_out.toFixed(3)}`);

      filterComplex.push(`${audioStreamLabel}${audioFilters.join(',')||'anull'}[dialogue_pre_gain]`);
    }
    if(postSliceGains?.length){
      filterComplex.push(`[dialogue_pre_gain]asplit=${postSliceGains.length}${postSliceGains.map((_,i)=>`[dialogue_gain_input_${i}]`).join('')}`);
      let at=0;
      postSliceGains.forEach((segment,i)=>{
        const end=at+segment.duration;
        const trim=`atrim=start=${at.toFixed(6)}${i<postSliceGains.length-1?`:end=${end.toFixed(6)}`:''}`;
        filterComplex.push(`[dialogue_gain_input_${i}]${trim},asetpts=PTS-STARTPTS,volume=${segment.gain.toFixed(6)}[dialogue_gain_part_${i}]`);
        at=end;
      });
      filterComplex.push(`${postSliceGains.map((_,i)=>`[dialogue_gain_part_${i}]`).join('')}concat=n=${postSliceGains.length}:v=0:a=1[dialogue_proc]`);
    }else filterComplex.push(`[dialogue_pre_gain]volume=${programGain.toFixed(6)}[dialogue_proc]`);
    const processedDialogueLabel = '[dialogue_proc]';
    // Dialogue input pad ([base_a] / [0:a] / [base_a_speed]) - captured before
    // audioStreamLabel is reassigned to [master_a] by the final mix below.
    const dialogueInputLabel = audioStreamLabel;

    // Process secondary audio tracks (Music, SFX, Voiceover)
    const secondaryAudioTracks = project.tracks.filter(
      (t) => t.type === 'AUDIO' && !t.hidden && !t.muted
    );

    // Count how many items require sidechain ducking under dialogue
    const duckedCount = secondaryAudioTracks.reduce((acc, t) => {
      return (
        acc +
        t.items.filter((item) => {
          if (item.hidden || item.muted || !item.source_path || !fs.existsSync(item.source_path) || !isAllowedEditorSourcePath(project.user_id, item.source_path)) return false;
          return AudioDuckingService.resolveDuckingConfig(item.audio?.ducking).enabled;
        }).length
      );
    }, 0);

    const splitLabels: string[] = [];
    if (duckedCount > 0) {
      const dialogueMixLabel = '[dialogue_mix]';
      for (let i = 0; i < duckedCount; i++) {
        splitLabels.push(`[dialogue_sc_${i + 1}]`);
      }
      filterComplex.push(
        `${processedDialogueLabel}asplit=${duckedCount + 1}${dialogueMixLabel}${splitLabels.join('')}`
      );
      streamsToMix.push(dialogueMixLabel);
    } else {
      streamsToMix.push(processedDialogueLabel);
    }

    let secAudioIdx = 0;
    let currentDuckIdx = 0;
    for (const track of secondaryAudioTracks) {
      for (const item of track.items) {
        if (!item.hidden && !item.muted && item.source_path && fs.existsSync(item.source_path)) {
          if (!isAllowedEditorSourcePath(project.user_id, item.source_path)) {
            logger.warn(`[ProEditor] Skipping disallowed audio asset for item ${item.id} in render graph`);
            continue;
          }
          inputArgs.push('-i', item.source_path);
          currentInputIdx++;
          const rawAudioLabel = `[${currentInputIdx}:a]`;
          secAudioIdx++;

          const vol = item.audio?.volume ?? 0.8;
          const fadeIn = item.audio?.fade_in ?? 0.2;
          const fadeOut = item.audio?.fade_out ?? 0.2;
          const itemDuration = Math.min(
            project.canvas.duration,
            Math.max(0.1, (item.source_end || project.canvas.duration) - (item.source_start || 0))
          );

          const preFilters = [
            `atrim=start=${(item.source_start || 0).toFixed(2)}:end=${(item.source_end || project.canvas.duration).toFixed(2)}`,
            'asetpts=PTS-STARTPTS',
            `volume=${vol.toFixed(2)}`,
            `afade=t=in:ss=0:d=${fadeIn.toFixed(2)}`,
            `afade=t=out:st=${Math.max(0, itemDuration - fadeOut).toFixed(2)}:d=${fadeOut.toFixed(2)}`,
          ];

          if (item.timeline_start > 0) {
            const delayMs = Math.round(item.timeline_start * 1000);
            preFilters.push(`adelay=delays=${delayMs}|${delayMs}:all=1`);
          }

          const preDuckLabel = `[sec_a_${secAudioIdx}_raw]`;
          filterComplex.push(`${rawAudioLabel}${preFilters.join(',')}${preDuckLabel}`);

          // Sidechain Ducking: If ducking enabled (default for music/b-roll), duck under dialogue
          const duckingConfig = AudioDuckingService.resolveDuckingConfig(item.audio?.ducking);
          if (duckingConfig.enabled) {
            const scInput = splitLabels[currentDuckIdx++];
            const duckedLabel = `[sec_a_${secAudioIdx}_ducked]`;
            const duckFilters = AudioDuckingService.compileSidechainFilter(
              scInput,
              preDuckLabel,
              duckedLabel,
              duckingConfig
            );
            filterComplex.push(...duckFilters);
            streamsToMix.push(duckedLabel);
          } else {
            streamsToMix.push(preDuckLabel);
          }
        }
      }
    }

    // Final Mix: Mix dialogue + ducked secondary audio + master peak limiter
    // Note: normalize=0 prevents amix from attenuating speech by 1/N inputs (preserves 100% dialogue gain)
    if (streamsToMix.length > 1) {
      filterComplex.push(
        `${streamsToMix.join('')}amix=inputs=${streamsToMix.length}:duration=first:dropout_transition=2:normalize=0,alimiter=limit=-1.0dB:attack=5:release=50:level=0[master_a]`
      );
      audioStreamLabel = '[master_a]';
    } else {
      filterComplex.push(`${streamsToMix[0]}alimiter=limit=-1.0dB:attack=5:release=50:level=0[master_a]`);
      audioStreamLabel = '[master_a]';
    }

    // Measurement graph: audio-only dialogue path with the ebur128 meter at
    // the loudnorm marker position - exactly where the linear gain is applied
    // in the final render. Post-marker filters are excluded from measurement:
    // the alimiters run with level=0 and never engage post-gain (feasibility
    // bounds gained true peak to <= -2.0dBTP, under their -1.0dB limit, so the
    // delivered post-encode ceiling stays <= -1.5dBTP within 0.5dB AAC overshoot), and
    // the constant gain commutes with the linear fades (~0.1 LU).
    // Secondary audio tracks and ducking mix in after the dialogue chain, so
    // they are excluded by construction.
    let measurement: CompiledRenderGraph['measurement'] = null;
    if (loudnorm === 'measure' && loudnormTargetI !== null) {
      const meterFilter = LoudnormTwoPassService.buildMeasureFilter(loudnormTargetI, -2.0, 11);
      const mIdx = audioFilters.findIndex((f) => f === meterFilter);
      if (mIdx === -1) {
        throw new AppError('Internal error: normalization meter missing from dialogue chain', 500, 'NORMALIZATION_METER_MISSING');
      }
      // Reconstruction for dynamic fallback must retain the same finite bound.
      const preMarkerFilters = [...audioFilters.slice(0, mIdx), `atrim=end=${Number(project.canvas.duration.toFixed(3))}`];
      const postMarkerFilters = audioFilters.slice(mIdx + 1);
      // Bound the measured program to the render duration: the spliced program
      // can run past canvas.duration (the final render truncates with -t), and
      // metering past the truncation measures material nobody renders.
      measurement = {
        programDuration:project.canvas.duration,
        filterComplex: [
          ...audioOnlyChains,
          `${dialogueInputLabel}${[...preMarkerFilters, meterFilter].join(',')}[measure_a]`,
        ],
        audioMap: '[measure_a]',
        targetI: loudnormTargetI,
        dialogueInputLabel,
        preMarkerFilters,
        postMarkerFilters,
      };
    }

    return {
      ...(qualificationTailStart!==undefined && qualificationSliceStages.length>=2 && qualificationSliceStages.length<=12 && inputArgs.length===2 && inputArgs[0]==='-i' && reframe?.sourceHasAudio!==false && allVideoItems.every(i=>!(i as any).is_title_card&&!(i as any).is_freeze) ? {sliceStaging:{stages:qualificationSliceStages,tailFilterComplex:filterComplex.slice(qualificationTailStart)}} : {}),
      inputArgs,
      filterComplex,
      videoMap: videoStreamLabel,
      canvas: { width: canvasW, height: canvasH },
      audioMap: audioStreamLabel,
      outputArgs,
      duration: project.canvas.duration,
      measurement,
    };
  }

  /**
   * Compile the render graph with two-pass loudness normalization when the project
   * requests it: measure the dialogue audio (audio-only pass, no video decode),
   * verify FFmpeg's linear-mode feasibility conditions, then compile the final
   * graph with measured linear loudnorm. Fails with LoudnormNormalizationError
   * (clear job failure) when normalization cannot be applied linearly - FFmpeg
   * would otherwise silently fall back to dynamic mode, whose whole-input buffering
   * stalls the muxer and can OOM the render on long sources.
   */
  public static async compileRenderGraphWithNormalization(
    project: EditorProject,
    sourceVideoPath: string,
    outputPath = '/tmp/render.mp4',
    tmpDir = os.tmpdir(),
    reframe?: ProReframeContext,
    inputSeekArgs: string[] = []
  ): Promise<CompiledRenderGraph> {
    const probe = ProEditorService.compileRenderGraph(project, sourceVideoPath, outputPath, tmpDir, reframe, 'measure');
    if (!probe.measurement) {
      return probe;
    }
    let measured: LoudnormMeasured;
    try {
      measured = await LoudnormTwoPassService.measure(
        [...inputSeekArgs, ...probe.inputArgs],
        probe.measurement
      );
    } catch (err: any) {
      // Silent/degenerate dialogue (screen recordings, muted stems, music-only
      // cuts): normalizing silence must not abort the whole export. Compile the
      // same graph with the loudnorm stage omitted instead.
      if (err instanceof LoudnormNormalizationError && err.silent) {
        logger.warn(
          `[ProEditorService] Dialogue measured silent (${err.reason}); ` +
            `rendering without loudness normalization.`
        );
        const graph = ProEditorService.compileRenderGraph(project, sourceVideoPath, outputPath, tmpDir, reframe, 'off');
        graph.normalizationMode = 'skipped-silent';
        return graph;
      }
      throw err;
    }
    const check = LoudnormTwoPassService.assessLinearFeasibility(measured, probe.measurement.targetI, -2.0, 11);
    if (!check.ok) {
      if (check.fallback === 'dynamic-prerender') {
        fs.mkdirSync(tmpDir, { recursive: true });
        const wavPath = path.join(tmpDir, `dialogue-normalized-${crypto.randomUUID()}.wav`);
        await LoudnormTwoPassService.renderNormalizedDialogue(
          [...inputSeekArgs, ...probe.inputArgs],
          {...probe.measurement,peakConstrained:measured.inputTP+(probe.measurement.targetI-measured.inputI)>-2.0},
          wavPath
        );
        logger.warn(
          `[ProEditorService] Linear loudnorm infeasible (${check.reason}); ` +
            `using pre-rendered dynamic normalization (legacy one-pass on a bounded audio-only program).`
        );
        const graph = ProEditorService.compileRenderGraph(project, sourceVideoPath, outputPath, tmpDir, reframe, {
          preNormalizedDialoguePath: wavPath,
        });
        graph.normalizationMode = 'dynamic-prerendered';
        return graph;
      }
      throw new LoudnormNormalizationError(check.reason);
    }
    const graph = ProEditorService.compileRenderGraph(project, sourceVideoPath, outputPath, tmpDir, reframe, { measured });
    graph.normalizationMode = 'linear';
    return graph;
  }

  /**
   * Helper: validates font family against curated allowlist.
   */
  /** `#RRGGBB` or `RRGGBB` → `RRGGBB` (upper), else the fallback. For ffmpeg `color=0x…`. */
  /** `#RRGGBB`, `#RRGGBBAA`, or `RRGGBB` → `RRGGBB` (upper), else fallback. For ffmpeg `0x…`. */
  public static sanitizeHexColor(hex: unknown, fallback = '0B0D12'): string {
    if (typeof hex === 'string') {
      const clean = hex.trim().replace(/^#/, '');
      const m = clean.match(/^([0-9a-fA-F]{6})/);
      if (m) return m[1].toUpperCase();
    }
    return fallback;
  }

  /**
   * Compiles an EditorTrackItem with EditorTextConfig into an FFmpeg drawtext filter string.
   * Accurately maps geometry, font size, color, background box, outline, shadow, and motion animations.
   */
  /** Shared text-block layout: the exact wrap, sizing and geometry both the
   * drawtext compiler and the rounded-card measurer must agree on. */
  private static layoutTextBlock(
    item: EditorTrackItem,
    canvasW: number,
    canvasH: number,
    aspectRatio: string = '9:16'
  ): {
    safeLines: string[]; font: SafeEditorFont; scaledFontSize: number; scaleRatio: number;
    posX: number; posY: number; start: number; end: number; boxBorderW: number; lineGap: number;
  } | null {
    if (!item.text || !item.text.text) return null;

    // Multi-line text (e.g. the auto-headline's wrapped title) renders as one drawtext
    // per line, vertically stacked and block-centered on the item position - mirroring
    // both the legacy headline layout and the preview's centered multi-line block.
    const capped = item.text.text.slice(0, 100).trim();
    if (!capped) return null;
    const rawLines = capped.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
    if (rawLines.length === 0) return null;

    const font = this.validateFont(item.text.font_family);

    // Compute coordinate scale ratio between preview container and export canvas
    // Preview container reference: 9:16 is 360x640, 1:1 is 480x480, 16:9 is 640x360
    const previewH = aspectRatio === '9:16' ? 640 : aspectRatio === '1:1' ? 480 : 360;
    const previewW = aspectRatio === '9:16' ? 360 : aspectRatio === '1:1' ? 480 : 640;
    const scaleRatio = canvasH / previewH;

    const baseSize = item.text.font_size || 36;
    const itemScale = item.transform?.scale || 1.0;
    const scaledFontSize = Math.max(16, Math.round(baseSize * scaleRatio * itemScale));

    // Word-wrap each explicit line to the same width the preview block allows (90% of
    // canvas, ~0.5em average advance), so long single-line text breaks where the
    // preview wraps instead of overflowing the canvas. Explicit newlines are kept.
    const maxChars = Math.max(8, Math.floor((0.9 * canvasW) / (scaledFontSize * 0.5)));
    const wrappedLines: string[] = [];
    for (const line of rawLines) {
      let rest = line;
      while (rest.length > maxChars) {
        let cut = rest.lastIndexOf(' ', maxChars);
        if (cut < Math.floor(maxChars * 0.5)) cut = maxChars;
        wrappedLines.push(rest.slice(0, cut).trimEnd());
        rest = rest.slice(cut).trimStart();
      }
      if (rest) wrappedLines.push(rest);
    }
    const finalLines = wrappedLines.slice(0, 4);

    // Literal UTF-8 text is transported in a textfile, never inside filter syntax.
    // Preserve punctuation such as CHILD'S and disable %{...} expansion.
    const safeLines = finalLines;

    const posX = Math.round((item.transform?.position_x || 0) * (canvasW / previewW));
    const posY = Math.round((item.transform?.position_y || 0) * scaleRatio);

    const start = Math.max(0, item.timeline_start);
    const end = Math.max(start + 0.1, item.timeline_end);

    const boxBorderW = Math.max(4, Math.round((item.text.background_padding || 8) * scaleRatio));
    const lineGap = Math.max(2, Math.round(scaledFontSize * 1.15));
    return { safeLines, font, scaledFontSize, scaleRatio, posX, posY, start, end, boxBorderW, lineGap };
  }

  /** New editor creation only, never a saved/manual geometry migration. */
  public static prepareFreshHookPictureBand(project:EditorProject,clip:any,track:any):FreshHookBandReview {
    const unavailable=(reason:string):FreshHookBandReview=>({project,status:'unavailable',reason});
    const sha=clip?.selection_source_receipt?.source_receipt?.sha256;
    if(clip?.crop_config?.mode!=='smart'||clip?.crop_config?.layout_mode_source!=='auto')return unavailable('Only a new explicit Auto smart layout is eligible.');
    if(typeof sha!=='string'||!/^[a-f0-9]{64}$/.test(sha)||!track||track.status!=='ready'||track.isStale||track.sourceObjectVerified!==true||reframeTrackFreshness(clip,track,sha).isStale)return unavailable('A current independently verified source framing track is required.');
    const duration=Number(clip.end_seconds)-Number(clip.start_seconds)-Number(clip.trim_start_offset||0)-Number(clip.trim_end_offset||0);
    const plan=SmartReframeService.explicitAutoLayoutPlan(track,clip.crop_config,duration,clip.aspect_ratio);
    if(!Array.isArray(plan)||!plan.length||plan.some((s:any,i:number)=>s.kind!=='fit'||s.split||s.windowW!==1||s.windowH!==1||!s.keyframes?.length||s.keyframes.some((k:any)=>k.centerX!==.5||k.centerY!==.5)||Math.abs(s.start-(i?plan[i-1].end:0))>.001)||Math.abs(plan[plan.length-1].end-duration)>.001)return unavailable('Only a complete static whole-source Auto Fit supplies this placement geometry.');
    if(project.canvas.aspect_ratio!==clip.aspect_ratio||project.clip_id!==clip.id)return unavailable('The fresh canvas and clip identity must match.');
    if(project.tracks.some(t=>!['VIDEO','TEXT','CAPTION','AUDIO'].includes(t.type)&&!t.hidden&&t.items.some(i=>!i.hidden)))return unavailable('Other visual layers require a separate collision review.');
    const video=project.tracks.filter(t=>t.type==='VIDEO'&&!t.hidden).flatMap(t=>t.items);
    if(video.length!==1||video.some(i=>i.crop||i.panels||i.framing_window||i.tracker?.enabled||i.keyframes?.length||i.crop_config?.layout_mode_source!=='auto'||i.transform?.scale!==1||i.transform?.rotation!==0||i.transform?.position_x!==0||i.transform?.position_y!==0||i.source_asset_id!==clip.id||i.source_path!==clip.source_storage_path||Math.abs(i.source_start-(clip.start_seconds+Number(clip.trim_start_offset||0)))>.001||Math.abs(i.source_end-(clip.end_seconds-Number(clip.trim_end_offset||0)))>.001||i.timeline_start!==0||Math.abs(i.timeline_end-duration)>.001||(i.speed?.speed??1)!==1)||Math.abs(project.canvas.duration-duration)>.001)return unavailable('Edited or multi-item picture geometry is not eligible.');
    if(project.tracks.filter(t=>t.type==='TEXT'&&!t.hidden).flatMap(t=>t.items).filter(i=>!i.hidden).length!==1)return unavailable('Other text layers require a separate collision review.');
    const hook=projectHook(project);if(!hook?.text)return unavailable('One generated hook is required.');
    const w=project.canvas.width,h=project.canvas.height;
    if(![w,h,track.source_width,track.source_height].every(Number.isFinite)||w<=0||h<=0||w*h>2073600||track.source_width<=0||track.source_height<=0)return unavailable('Picture dimensions exceed the bounded placement probe.');
    const layout=this.layoutTextBlock(hook,w,h,project.canvas.aspect_ratio),bbox=layout&&this.measureTextBlockBBox(layout,hook.text.font_weight,w,h,3000);
    if(!layout||!bbox||bbox.x<=0||bbox.x+bbox.w>=w||bbox.y<=0||bbox.y+bbox.h>=h)return unavailable('Complete hook ink bounds could not be measured.');
    if(!hook.text.background_color||!hook.text.background_corner_radius||hook.text.shadow_blur)return unavailable('Only the fresh static rounded-card style is eligible.');
    const cardH=Math.round(layout.safeLines.length*layout.scaledFontSize*(hook.text.line_height||1.2)+2*layout.boxBorderW);
    const cardY=Math.max(0,Math.min(h-cardH,Math.round(bbox.y+bbox.h/2-cardH/2)));
    const stroke=hook.text.stroke_width?Math.max(1,Math.round(hook.text.stroke_width*layout.scaleRatio)):0;
    const bounds={top:Math.min(cardY,bbox.y-stroke),bottom:Math.max(cardY+cardH,bbox.y+bbox.h+stroke)};
    const fraction=Math.min(1,(w/h)/(track.source_width/track.source_height));
    const pictureTop=(1-fraction)*automaticFitFocusY(project.canvas.aspect_ratio)*h;
    return placeFreshHookInUpperBand(project,pictureTop,bounds);
  }

  /**
   * Measures the exact rendered bounding box of a text block by drawing it
   * once with the same drawtext parameters (final, un-animated state) onto a
   * transparent canvas and scanning the alpha channel. Used to size the
   * rounded card underlay so it matches the real font metrics instead of an
   * estimate. Returns null on any probe failure (caller falls back to the
   * legacy per-line boxes).
   */
  private static measureTextBlockBBox(
    layout: NonNullable<ReturnType<typeof ProEditorService.layoutTextBlock>>,
    fontWeight: string | undefined,
    canvasW: number,
    canvasH: number,
    timeoutMs=20000
  ): { x: number; y: number; w: number; h: number } | null {
    try {
      const probeBin = getDrawtextFfmpeg();
      if (!probeBin) return null;
      const { safeLines, font, scaledFontSize, posX, posY, lineGap } = layout;
      const chain = safeLines
        .map((lineText, i) => {
          const offset = (i - (safeLines.length - 1) / 2) * lineGap;
          return `drawtext=${ProEditorService.literalDrawtextArg(lineText)}:${drawtextFontArg(font, fontWeight)}:fontsize=${scaledFontSize}:fontcolor=0xFFFFFF:x='(w-text_w)/2+${posX}':y='(h-text_h)/2+${posY}${offset >= 0 ? '+' : ''}${offset.toFixed(1)}'`;
        })
        .join(',');
      const res = spawnSync(
        probeBin,
        ['-y', '-f', 'lavfi', '-i', `color=c=black@0.0:s=${canvasW}x${canvasH},format=rgba`, '-vf', chain, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
        { maxBuffer: canvasW * canvasH * 4 + 4096, timeout: timeoutMs }
      );
      if (res.status !== 0 || !res.stdout || res.stdout.length < canvasW * canvasH * 4) return null;
      const buf = res.stdout;
      let minX = canvasW, minY = canvasH, maxX = -1, maxY = -1;
      for (let y = 0; y < canvasH; y += 1) {
        const row = y * canvasW * 4;
        for (let x = 0; x < canvasW; x += 1) {
          if (buf[row + x * 4 + 3] > 8) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) return null;
      return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
    } catch {
      return null;
    }
  }

  /** Content-addressed literal files avoid drawtext's two escaping layers. */
  private static literalDrawtextArg(text: string): string {
    const dir = path.join(os.tmpdir(), 'vireo-drawtext-literals');
    fs.mkdirSync(dir, {recursive:true, mode:0o700});
    const file = path.join(dir, crypto.createHash('sha256').update(text).digest('hex') + '.txt');
    if (!fs.existsSync(file)) fs.writeFileSync(file, text, {mode:0o600});
    return `textfile='${file.replace(/\\/g, '/').replace(/:/g, '\\\\:')}':expansion=none`;
  }

  public static compileTextLayerDrawtext(
    item: EditorTrackItem,
    canvasW: number,
    canvasH: number,
    aspectRatio: string = '9:16',
    forceNoBox: boolean = false
  ): string | null {
    const layout = ProEditorService.layoutTextBlock(item, canvasW, canvasH, aspectRatio);
    if (!layout) return null;
    const textCfg = item.text!;
    const { safeLines, font, scaledFontSize, scaleRatio, posX, posY, start, end } = layout;

    const fontColor = this.sanitizeHexColor(textCfg.color, 'FFFFFF');
    const baseOpacity = item.transform?.opacity ?? 1.0;

    const itemDur = end - start;
    const animDur = Math.min(itemDur * 0.45, textCfg.animation_duration || 0.45);
    const anim = textCfg.animation || 'none';

    // Base coordinates: center is (w-text_w)/2 and (h-text_h)/2
    let xExpr = `(w-text_w)/2+${posX}`;
    let yExpr = `(h-text_h)/2+${posY}`;
    let alphaExpr: string = `${baseOpacity.toFixed(2)}`;
    let sizeExpr: string = `${scaledFontSize}`;

    // Apply motion animation expressions
    if (anim === 'fade' && animDur > 0) {
      alphaExpr = `if(lt(t,${(start + animDur).toFixed(2)}),(t-${start.toFixed(2)})/${animDur.toFixed(2)},if(gt(t,${(end - animDur).toFixed(2)}),(${end.toFixed(2)}-t)/${animDur.toFixed(2)},1))*${baseOpacity.toFixed(2)}`;
    } else if (anim === 'slide_up' && animDur > 0) {
      const slidePx = Math.round(50 * scaleRatio);
      yExpr = `((h-text_h)/2+${posY})+if(lt(t,${(start + animDur).toFixed(2)}),${slidePx}*(1-(t-${start.toFixed(2)})/${animDur.toFixed(2)}),0)`;
      alphaExpr = `if(lt(t,${(start + animDur).toFixed(2)}),(t-${start.toFixed(2)})/${animDur.toFixed(2)},if(gt(t,${(end - animDur).toFixed(2)}),(${end.toFixed(2)}-t)/${animDur.toFixed(2)},1))*${baseOpacity.toFixed(2)}`;
    } else if ((anim === 'pop' || anim === 'scale') && animDur > 0) {
      sizeExpr = `${scaledFontSize}*if(lt(t,${(start + animDur).toFixed(2)}),0.6+0.4*(t-${start.toFixed(2)})/${animDur.toFixed(2)},1)`;
      alphaExpr = `if(lt(t,${(start + animDur).toFixed(2)}),(t-${start.toFixed(2)})/${animDur.toFixed(2)},1)*${baseOpacity.toFixed(2)}`;
    } else if (anim === 'bounce_lite' && animDur > 0) {
      const bouncePx = Math.round(20 * scaleRatio);
      yExpr = `((h-text_h)/2+${posY})+if(lt(t,${(start + animDur).toFixed(2)}),${bouncePx}*sin((t-${start.toFixed(2)})/${animDur.toFixed(2)}*7.85)*(1-(t-${start.toFixed(2)})/${animDur.toFixed(2)}),0)`;
      alphaExpr = `if(lt(t,${(start + animDur).toFixed(2)}),(t-${start.toFixed(2)})/${animDur.toFixed(2)},1)*${baseOpacity.toFixed(2)}`;
    }

    const filterParts: string[] = [
      ProEditorService.literalDrawtextArg(safeLines[0]),
      drawtextFontArg(font, textCfg.font_weight),
      `fontsize='${sizeExpr}'`,
      `fontcolor=0x${fontColor}`,
      `alpha='${alphaExpr}'`,
      `x='${xExpr}'`,
      `y='${yExpr}'`,
    ];

    // Background box (suppressed when the caller draws a rounded card underlay)
    if (forceNoBox) {
      filterParts.push('box=0');
    } else if (textCfg.background_color) {
      const boxHex = this.sanitizeHexColor(textCfg.background_color, '000000');
      const boxBorderW = Math.max(4, Math.round((textCfg.background_padding || 8) * scaleRatio));
      filterParts.push(`box=1:boxcolor=0x${boxHex}@0.8:boxborderw=${boxBorderW}`);
    } else {
      filterParts.push('box=0');
    }

    // Stroke / outline
    if (textCfg.stroke_width && textCfg.stroke_width > 0) {
      const strokeW = Math.max(1, Math.round(textCfg.stroke_width * scaleRatio));
      const strokeHex = this.sanitizeHexColor(textCfg.stroke_color, '000000');
      filterParts.push(`borderw=${strokeW}:bordercolor=0x${strokeHex}`);
    }

    // Drop shadow
    if (textCfg.shadow_blur && textCfg.shadow_blur > 0) {
      const shadowOffset = Math.max(2, Math.round(3 * scaleRatio));
      const shadowHex = this.sanitizeHexColor(textCfg.shadow_color, '000000');
      filterParts.push(`shadowx=${shadowOffset}:shadowy=${shadowOffset}:shadowcolor=0x${shadowHex}@0.75`);
    }

    filterParts.push(`enable='between(t,${start.toFixed(2)},${end.toFixed(2)})'`);

    if (safeLines.length === 1) {
      return `drawtext=${filterParts.join(':')}`;
    }

    // Stack lines block-centered on the item position.
    const lineGap = layout.lineGap;
    return safeLines
      .map((lineText, i) => {
        const offset = (i - (safeLines.length - 1) / 2) * lineGap;
        const parts = filterParts.map((p) => {
          if (p.startsWith('textfile=')) return ProEditorService.literalDrawtextArg(lineText);
          if (p.startsWith('y=')) return `y='${yExpr}${offset >= 0 ? '+' : ''}${offset.toFixed(1)}'`;
          return p;
        });
        return `drawtext=${parts.join(':')}`;
      })
      .join(',');
  }

  /**
   * Makes user text safe for an ffmpeg drawtext filter value: strips the characters the
   * drawtext parser treats specially (quotes, colons, backslashes, percent, braces) so no
   * filter injection is possible, keeps it short, and collapses whitespace.
   */
  public static escapeDrawtext(text: unknown): string {
    if (typeof text !== 'string') return '';
    return text
      .replace(/[\r\n]+/g, ' ')
      .replace(/[^A-Za-z0-9 .,!?&()\-]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
  }

  public static validateFont(font?: string): SafeEditorFont {
    if (!font || typeof font !== 'string') return 'Arial';
    const clean = font.trim();
    if ((SAFE_EDITOR_FONTS as readonly string[]).includes(clean)) {
      return clean as SafeEditorFont;
    }
    return 'Arial';
  }

  /** First-creation preparation uses this exact Studio initializer. It does
   * not persist, launch, or infer equivalence with the old Quick pipeline. */
  public static buildInitialCandidateEditor(clip:ClipRecord,userId:string,transcript:any,projectPreferences?:any):EditorProject {
    return this.buildInitialProject(clip,userId,null,transcript,{clip_id:clip.id},projectPreferences,true);
  }

  /** Pure Producer initialization. Its caller commits this document and the
   * plan's clip changes in the same render-admission transaction. */
  public static buildInitialProducerEditor(clip:ClipRecord,userId:string,plan:ProducerEditPlan,transcript:any,preferences?:any):EditorProject{
    return this.buildInitialProject(clip,userId,plan,transcript,{clip_id:clip.id,from_producer_plan_id:plan.id,aspect_ratio:clip.aspect_ratio},preferences);
  }

  /**
   * Builds an initial EditorProject structure from a clip and optional Producer plan.
   */
  private static buildInitialProject(
    clip: ClipRecord,
    userId: string,
    producerPlan: ProducerEditPlan | null,
    transcript: any,
    dto: CreateEditorProjectDTO,
    projectPreferences?: { genre?: string; genreSelectionMode?: string;layoutPolicy?:import('../shared/automaticLayoutPolicy.js').AutomaticLayoutPolicy;framingDefaults?:{version:1;layout:'auto';autoReframe:boolean} } | null,
    strictPreparation=false
  ): EditorProject {
    const rawDuration = clip.end_seconds - clip.start_seconds;
    const aspectRatio = dto.aspect_ratio || clip.aspect_ratio || '9:16';
    const isVertical = aspectRatio === '9:16';
    const canvasW = isVertical ? 1080 : aspectRatio === '1:1' ? 1080 : 1920;
    const canvasH = isVertical ? 1920 : aspectRatio === '1:1' ? 1080 : 1080;

    let trimStart = clip.trim_start_offset || 0;
    let trimEnd = clip.trim_end_offset || 0;
    let duration = rawDuration - trimStart - trimEnd;

    const rawSegments = Array.isArray(transcript?.segments) ? transcript.segments : [];
    const refinedSelection = rawSegments.length > 0 && Array.isArray(transcript?.words) && transcript.words.length > 0
      ? deriveSelectionSegments(rawSegments, transcript.words, { maxBoundarySkewSec: 0.5 })
      : null;
    const coldOpenSegments = refinedSelection?.changed
      ? [...rawSegments, ...refinedSelection.segments]
      : transcript?.segments;
    const teaserInterval=freshColdOpenInterval(clip.cold_open,coldOpenSegments);
    const hasColdOpen = Boolean(teaserInterval);
    const teaserDuration = teaserInterval?.duration??0;
    const finalDuration = Number((hasColdOpen ? duration + teaserDuration : duration).toFixed(3));

    const tracks: EditorTrack[] = [];

    // Mirror the clip-level crop decision into the primary video item: 'fit' and
    // 'manual' are per-item crop overrides in the pro render path; 'smart'/unset
    // leaves item.crop undefined so the smart-reframe track (or center fallback)
    // applies exactly as the Quick Clip path decides. Without this mirror the pro
    // path fill-cropped every clip, silently overriding fit letterboxing.
    const explicitCrop=(clip as any).crop_config;
    const prefDefault=projectPreferences?.layoutPolicy?.defaultLayout;
    const storedClipCrop = explicitCrop?.layout_mode_source!=='user'&&prefDefault&&prefDefault!=='auto'?{...explicitCrop,mode:prefDefault==='fit'?'fit_blur':'manual',layout_mode:'track',layout_mode_source:'user',layoutPolicy:projectPreferences?.layoutPolicy}:explicitCrop;
    const newAutomaticDefault=projectPreferences?.framingDefaults?.version===1&&projectPreferences.framingDefaults.layout==='auto'&&!producerPlan&&storedClipCrop?.layout_mode_source!=='user'&&storedClipCrop?.framing_request!=='explicit_center'&&!['manual','custom','fit','fit_blur'].includes(storedClipCrop?.mode);
    const clipCrop = newAutomaticDefault?{...storedClipCrop,mode:'smart',layout_mode:'track',layout_mode_source:'auto',layoutPolicy:projectPreferences?.layoutPolicy||storedClipCrop?.layoutPolicy}:storedClipCrop;
    // First editor initialization must retain an existing explicit Quick crop zoom.
    // This seed is not applied to saved editor projects or scene overrides.
    const requestedCropScale = Number(clipCrop?.scale ?? 1);
    const seededScale = Number.isFinite(requestedCropScale) ? Math.min(4, Math.max(1, requestedCropScale)) : 1;
    const seededCrop: { mode: 'fill' | 'fit' | 'blur' | 'custom'; band?: '4:3'; focusX: number; focusY: number; scale: number } | undefined =
      clipCrop?.mode === 'fit_blur'
        ? { mode: 'blur', band: '4:3', focusX: clipCrop.focusX ?? 0.5, focusY: clipCrop.focusY ?? 0.5, scale: seededScale }
        : clipCrop?.mode === 'fit'
        ? { mode: 'blur', band: '4:3', focusX: clipCrop.focusX ?? 0.5, focusY: clipCrop.focusY ?? 0.5, scale: seededScale }
        : clipCrop?.mode === 'manual'
          ? { mode: 'custom', focusX: clipCrop.focusX ?? 0.5, focusY: clipCrop.focusY ?? 0.5, scale: seededScale }
          : undefined;

    // Track 1: Main Video Track (Multi-slice with Cold Open if enabled)
    const videoTrackId = crypto.randomUUID();
    const videoItems: EditorTrackItem[] = [];

    if (hasColdOpen) {
      const co = {start_seconds:teaserInterval!.start,end_seconds:teaserInterval!.end};
      const teaserSpeechFades=strictPreparation?newSpeechEdgeFades(transcript?.words,co.start_seconds,co.end_seconds):{fade_in:.1,fade_out:.1};
      videoItems.push({
        id: crypto.randomUUID(),
        track_id: videoTrackId,
        type: 'VIDEO',
        source_asset_id: clip.id,
        source_path: clip.source_storage_path,
        timeline_start: 0,
        timeline_end: teaserDuration,
        source_start: Number(co.start_seconds.toFixed(3)),
        source_end: Number(co.end_seconds.toFixed(3)),
        transform: {
          position_x: 0,
          position_y: 0,
          scale: 1.0,
          rotation: 0,
          opacity: 1.0,
        },
        ...(newAutomaticDefault?{automatic_framing:{enabled:projectPreferences?.framingDefaults?.autoReframe!==false,...(projectPreferences?.framingDefaults?.autoReframe===false?{freeze_source_time:Number(co.start_seconds.toFixed(3))}:{})}}:{}),
      crop: seededCrop ? { ...seededCrop } : undefined,
        layout_mode: clipCrop?.layout_mode || 'track',
        crop_config: clipCrop ? structuredClone(clipCrop) : undefined,
        speed: { speed: 1.0, pitch_preserved: true },
        audio: {
          volume: clip.volume !== undefined ? clip.volume : 1.0,
          fade_in: teaserSpeechFades.fade_in,
          fade_out: teaserSpeechFades.fade_out,
          normalized: true,
          target_lufs: -16,
        },
        effects: [],
        keyframes: [],
        locked: false,
        muted: Boolean(clip.muted),
        hidden: false,
        z_index: 0,
      });
    }

    const speechEdgeFades = strictPreparation ? newSpeechEdgeFades(transcript?.words,clip.start_seconds+trimStart,clip.end_seconds-trimEnd) : {fade_in:.15,fade_out:.25};
    const videoItemId = crypto.randomUUID();
    const videoItem: EditorTrackItem = {
      id: videoItemId,
      track_id: videoTrackId,
      type: 'VIDEO',
      source_asset_id: clip.id,
      source_path: clip.source_storage_path,
      timeline_start: teaserDuration,
      timeline_end: finalDuration,
      source_start: Number((clip.start_seconds + trimStart).toFixed(3)),
      source_end: Number((clip.end_seconds - trimEnd).toFixed(3)),
      transform: {
        position_x: 0,
        position_y: 0,
        scale: 1.0,
        rotation: 0,
        opacity: 1.0,
      },
      ...(newAutomaticDefault?{automatic_framing:{enabled:projectPreferences?.framingDefaults?.autoReframe!==false,...(projectPreferences?.framingDefaults?.autoReframe===false?{freeze_source_time:clip.start_seconds+trimStart}:{})}}:{}),
      crop: seededCrop ? { ...seededCrop } : undefined,
        layout_mode: clipCrop?.layout_mode || 'track',
        crop_config: clipCrop ? structuredClone(clipCrop) : undefined,
      speed: { speed: 1.0, pitch_preserved: true },
      audio: {
        volume: clip.volume !== undefined ? clip.volume : 1.0,
        fade_in: producerPlan?.operations.find((o) => o.type === 'AUDIO_FADE' && o.enabled)?.parameters.fade_in_sec ?? speechEdgeFades.fade_in,
        fade_out: producerPlan?.operations.find((o) => o.type === 'AUDIO_FADE' && o.enabled)?.parameters.fade_out_sec ?? speechEdgeFades.fade_out,
        normalized: true,
        target_lufs: -16,
      },
      effects: [],
      keyframes: [],
      locked: false,
      muted: Boolean(clip.muted),
      hidden: false,
      z_index: 0,
    };
    videoItems.push(videoItem);

    // A user-selected Gaming genre chooses the Gameplay TEMPLATE for a NEW editor.
    // It does not detect gameplay/facecam roles. Unassigned panels visibly require
    // review and remain export-gated. Existing editors return before this builder.
    const gamingTemplateDefault = !projectPreferences?.framingDefaults && isVertical && ['gaming','watch_party','streaming'].includes(projectPreferences?.genre || '') &&
      (projectPreferences?.genreSelectionMode === 'manual' || projectPreferences?.genreSelectionMode === 'suggested') &&
      clipCrop?.layout_mode_source !== 'user' && !['manual', 'custom'].includes(clipCrop?.mode) &&
      (!clipCrop?.layout_mode || clipCrop.layout_mode_source === 'genre_recommendation' || clipCrop.layout_mode === 'track') &&
      !producerPlan;
    if (gamingTemplateDefault) {
      for (const item of videoItems) {
        const layout = projectPreferences?.genre === 'watch_party' ? 'watch_party' : projectPreferences?.genre === 'streaming' ? 'streaming' : 'gameplay';
        item.panels = { layout, slots: defaultPanelSlots(layout) };
        delete item.crop;
        item.layout_mode = 'track';
        item.crop_config = { ...item.crop_config, layout_mode: 'track', layout_mode_source: 'genre_recommendation' };
      }
    }

    tracks.push({
      id: videoTrackId,
      type: 'VIDEO',
      name: 'Main Video',
      locked: false,
      muted: false,
      hidden: false,
      height: 64,
      items: videoItems,
    });

    // Track 2: Text / Overlay Track
    const textTrackId = crypto.randomUUID();
    const textItems: EditorTrackItem[] = [];

    // If Producer had a hook banner or clip has overlay config, initialize it on text track
    const hookText = producerPlan?.operations.find((o) => o.type === 'HOOK_TEXT')?.parameters.text ||
      clip.overlay_config?.text;

    // Auto-headline parity: the legacy render burns clip.title as a timed headline
    // (ClipRenderService.buildHeadlineSpec) whenever overlay_config is unset. Mirror it
    // as an editable text item so the studio preview shows what export will burn.
    const autoHeadlineText = !hookText ? automaticHeadlineText(clip) : null;
    if (!hookText && autoHeadlineText) {
      const capped = clip.auto_hook_title_enabled===true ? autoHeadlineText : autoHeadlineText.length > 60 ? autoHeadlineText.slice(0, 57).trimEnd() + '...' : autoHeadlineText;
      let headLines = [capped];
      if (capped.length > 26) {
        const words = capped.split(' ');
        let best = -1;
        let bestImbalance = Infinity;
        let acc = 0;
        for (let i = 0; i < words.length - 1; i++) {
          acc += words[i].length + 1;
          const imbalance = Math.abs(capped.length - 2 * acc);
          if (imbalance < bestImbalance) {
            bestImbalance = imbalance;
            best = i;
          }
        }
        if (best >= 0) headLines = [words.slice(0, best + 1).join(' '), words.slice(best + 1).join(' ')];
      }
      const longest = Math.max(...headLines.map((l) => l.length));
      const tier = longest <= 22 ? 64 : longest <= 28 ? 56 : longest <= 34 ? 48 : 40;
      // New Configure titles retain the established 9:16 geometry, expressed in
      // the target preview's own coordinates. Reusing y=-249.5 on a 360px-high
      // landscape preview would place the title outside the visible canvas.
      // Only initialization changes; saved/manual text transforms are untouched.
      const titlePreviewH = aspectRatio === '9:16' ? 640 : aspectRatio === '1:1' ? 480 : 360;
      const titleDesignScale = canvasH / titlePreviewH;
      const configuredTitlePositionY = (211.5 - canvasH / 2) / titleDesignScale;
      textItems.push({
        id: crypto.randomUUID(),
        track_id: textTrackId,
        type: 'TEXT',
        timeline_start: 0,
        timeline_end: Math.min(5, finalDuration),
        source_start: 0,
        source_end: Math.min(5, finalDuration),
        // Legacy draws wrapped lines with the FIRST line top at y=150 (then +fontSize+8
        // per line); the pro item is block-centered on the transform position, so the
        // center sits at 150 + fontSize/2 + (lines-1)/2*(fontSize+8). For the default
        // 2-line wrap: 211.5 export px => (211.5-960)/3 = -249.5 preview px. This keeps
        // the headline below the watermark zone (top-right box ends ~y=129) and matches
        // the legacy layout exactly.
        transform: { position_x: 0, position_y: clip.auto_hook_title_enabled===true ? configuredTitlePositionY : -249.5, scale: 1.0, rotation: 0, opacity: 1.0 },
        speed: { speed: 1.0, pitch_preserved: true },
        text: {
          text: headLines.join('\n'),
          font_family: 'Arial',
          font_size: Math.max(12, Math.round(tier / (clip.auto_hook_title_enabled===true ? titleDesignScale : 3))),
          font_weight: 'regular',
          italic: false,
          alignment: 'center',
          color: '#FFFFFF',
          preset: 'bold',
          animation: 'none',
          auto_headline: true,
        } as any,
        effects: [],
        keyframes: [],
        locked: false,
        muted: true,
        hidden: false,
        z_index: 10,
      });
    }

    if (hookText) {
      textItems.push({
        id: crypto.randomUUID(),
        track_id: textTrackId,
        type: 'TEXT',
        timeline_start: 0,
        timeline_end: 3.5,
        source_start: 0,
        source_end: 3.5,
        transform: { position_x: 0, position_y: -600, scale: 1.0, rotation: 0, opacity: 1.0 },
        speed: { speed: 1.0, pitch_preserved: true },
        text: {
          text: String(hookText),
          font_family: 'Arial',
          font_size: 48,
          font_weight: 'bold',
          italic: false,
          alignment: 'center',
          color: '#FFFFFF',
          background_color: '#000000B3',
          preset: 'bold',
          animation: 'pop',
          auto_headline: true,
        },
        effects: [],
        keyframes: [],
        locked: false,
        muted: true,
        hidden: false,
        z_index: 10,
      });
    }

    tracks.push({
      id: textTrackId,
      type: 'TEXT',
      name: 'Text & Titles',
      locked: false,
      muted: false,
      hidden: false,
      height: 48,
      items: textItems,
    });

    // Track 3: Caption Track
    const captionTrackId = crypto.randomUUID();
    const captionStyle = producerPlan?.operations.find((o) => o.type === 'CAPTION_STYLE')?.parameters.style ||
      CaptionService.resolveDefaultCaptionStyle(clip).captionStyle || NEW_CAPTION_PRESET_ID;

    let initialCues: any[] = [];
    if (transcript) {
      try {
        const extracted = CaptionService.extractCuesForClipSettings(transcript, clip, aspectRatio);
        const rawCues = extracted.cues || [];
        if (hasColdOpen) {
          // Fresh teaser captions use the same source-clock extraction as the
          // main interval. Proposal teaser_text is not a transcript. Main cue-ID
          // overrides belong to the main interval, not this repeated source slice.
          const co={start_seconds:teaserInterval!.start,end_seconds:teaserInterval!.end};
          const teaser=CaptionService.extractCuesForClipSettings(transcript,{
            ...clip,start_seconds:co.start_seconds,end_seconds:co.end_seconds,
            trim_start_offset:0,trim_end_offset:0,caption_overrides:[],
            caption_config:{...clip.caption_config,caption_overrides:[]},
          },aspectRatio);
          initialCues.push(...teaser.cues.map((cue,index)=>({...cue,id:`teaser-${cue.id??index+1}`})));
          for (const c of rawCues) {
            initialCues.push({
              ...c,
              start: Number((c.start + teaserDuration).toFixed(3)),
              end: Number((c.end + teaserDuration).toFixed(3)),
              words: Array.isArray(c.words) ? c.words.map((w:any) => ({...w,
                start:Number((w.start+teaserDuration).toFixed(3)),end:Number((w.end+teaserDuration).toFixed(3))})) : c.words,
              tokens: Array.isArray(c.tokens) ? c.tokens.map((w:any) => ({...w,
                start:Number((w.start+teaserDuration).toFixed(3)),end:Number((w.end+teaserDuration).toFixed(3))})) : c.tokens,
            });
          }
        } else {
          initialCues = rawCues;
        }
      } catch (err: any) {
        if(strictPreparation)throw err;
        logger.warn(`Failed to extract initial cues for EditorProject: ${err.message}`);
      }
    }

    tracks.push({
      id: captionTrackId,
      type: 'CAPTION',
      name: 'Subtitles',
      locked: false,
      muted: false,
      // Respect a clip saved with captions off ("No Caption")
      hidden: clip.caption_enabled === false,
      height: 48,
      items: [
        {
          id: crypto.randomUUID(),
          track_id: captionTrackId,
          type: 'CAPTION',
          timeline_start: 0,
          timeline_end: finalDuration,
          source_start: 0,
          source_end: finalDuration,
          transform: { position_x: 0, position_y: 500, scale: 1.0, rotation: 0, opacity: 1.0 },
          speed: { speed: 1.0, pitch_preserved: true },
          caption: {
            cues: initialCues,
            // Coverage marker for beyond-candidate extend: the studio appends
            // only cues past this clip-local second, so user edits/deletions
            // inside the covered region are never resurrected.
            cues_covered_end: finalDuration,
            style: captionStyle,
            position: clip.caption_position || 'bottom',
            ...freshEditorCaptionAppearance(captionStyle, clip.caption_config, aspectRatio),
            ...(producerPlan?.operations.find((o) => o.type === 'CAPTION_EMPHASIS' && o.enabled)?.parameters.highlight_color ? {highlight_color: producerPlan.operations.find((o) => o.type === 'CAPTION_EMPHASIS' && o.enabled)!.parameters.highlight_color} : {}),
          },
          effects: [],
          keyframes: [],
          locked: false,
          muted: true,
          hidden: false,
          z_index: 20,
        },
      ],
    });

    // Track 4: Sound Design (SFX) Track
    if (transcript && Array.isArray(transcript.words) && transcript.words.length > 0) {
      try {
        const sfxCues = SoundDesignService.generateSoundDesignCues({
          words: transcript.words
            .filter((w: any) => w.start >= clip.start_seconds + trimStart && w.end <= clip.end_seconds - trimEnd)
            .map((w: any) => ({
              ...w,
              start: Number((w.start - clip.start_seconds - trimStart + teaserDuration).toFixed(3)),
              end: Number((w.end - clip.start_seconds - trimStart + teaserDuration).toFixed(3)),
            })),
          durationSeconds: finalDuration,
          coldOpenActive: hasColdOpen,
          coldOpenDuration: teaserDuration,
          genre: clip.genre,
        });

        if (sfxCues.length > 0) {
          const sfxTrack = SoundDesignService.createSfxTrack(sfxCues, finalDuration);
          tracks.push(sfxTrack);
        }
      } catch (err: any) {
        if(strictPreparation)throw err;
        logger.warn(`Failed to initialize sound design track: ${err.message}`);
      }
    }

    // If Producer had punch-in zoom, add keyframe to video item
    const punchInOp = producerPlan?.operations.find((o) => o.type === 'PUNCH_IN' && o.enabled);
    if (punchInOp && punchInOp.parameters.punch_in_start_sec !== undefined) {
      const punch=producerItemPunch(videoItem,punchInOp.parameters,transcript?.words||[]);
      if(!punch.suppressed)videoItem.keyframes.push({
        id: crypto.randomUUID(),
        time: Number(punch.startSec.toFixed(3)),
        property: 'scale',
        value: punchInOp.parameters.scale || 1.06,
        easing: 'ease-in-out',
      });
    }

    const now = new Date();

    const initialized:EditorProject = {
      id: crypto.randomUUID(),
      user_id: userId,
      project_id: clip.project_id,
      clip_id: clip.id,
      version: 1,
      status: 'draft',
      title: dto.title || `Editor: ${clip.title || 'Untitled Clip'}`,
      canvas: {
        width: canvasW,
        height: canvasH,
        aspect_ratio: aspectRatio,
        fps: 30,
        duration: finalDuration,
        background_color: '#000000',
        background_mode: 'color',
      },
      tracks,
      playhead: 0,
      settings: {
        snapping: true,
        safe_guides: true,
        snap_tolerance_sec: 0.15,
        show_safe_zones: true,
      },
      producer_plan_id: producerPlan?.id || null,
      output_storage_path: null,
      preview_video_url: null,
      created_at: now,
      updated_at: now,
    };
    // Configure Auto Hook reuses the existing caption-catalogue adapter. Only a
    // fresh automatically initialized title is linked, never a manual overlay,
    // Producer title or saved editor. Preserve the selected preset and geometry.
    if (clip.auto_hook_title_enabled===true && !hookText && autoHeadlineText) {
      const hook=initialized.tracks.find(t=>t.type==='TEXT')?.items.find(i=>i.text?.auto_headline);
      if(hook?.text){
        hook.text.hook_style_linked=true;
        if(clip.caption_enabled!==false){hook.text.hook_display_mode='hook_captions';hook.text.hook_intro_seconds=Math.min(5,finalDuration);}
        const style=resolveCaptionPreset(captionStyle,clip.caption_config?.presetOverrides,aspectRatio);
        try{
          const fitted=fitFreshAutoHook(applyHookPreset(initialized,style,FONT_EM_PER_ASS_SIZE[style.fontFamily],{layoutAdmission:'fresh-initialization'}));
          const issue=hookProjectExportIssue(fitted);if(issue)throw new Error(issue);
          return fitted;
        }
        catch(error){throw new AppError(`Auto Hook cannot use this caption style: ${(error as Error).message} Turn off Auto Hook or choose a supported caption preset.`,409,'HOOK_PRESET_UNAVAILABLE');}
      }
    }
    return initialized;
  }
}
