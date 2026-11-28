/** A review Fit is a missing-camera fallback, not a replacement for a real
 * legacy path. Inventing Fit over that path makes preview disagree with export.
 * A server shot plan still owns its own presentation and review status. */
export function needsAutomaticFitFallback(explicitAuto:boolean,shots:unknown[]|null|undefined,legacyKeyframes:unknown[]|null|undefined,groupKeyframes:unknown[]|null|undefined):boolean {
 return explicitAuto&&!shots?.length&&!legacyKeyframes?.length&&!groupKeyframes?.length;
}

/** The already selected source-bound shot owns its presentation. 'auto' is an
 * ownership stamp, not a concrete CSS tracking/cover layout. Callers must pass
 * the current scene's admitted shot, never select one by face count here. */
export function previewLayoutForResolvedShot(stored:string,shot:{split?:unknown}|undefined,renderedReview:boolean,manual:boolean):string {
 if(renderedReview||manual||!shot)return stored;
 return shot.split?'split':'track';
}

/** Match native higher-priority picture channels. Test the actual item rather
 * than asking each caller to remember an incomplete manual boolean. */
export function previewShotOwnedElsewhere(item:any):boolean {return Boolean(item?.crop||item?.panels||item?.framing_window!==undefined||item?.tracker?.enabled||item?.crop_config?.layout_mode_source==='user'||item?.manual_placement!==undefined||item?.manual_source_crop!==undefined||item?.is_title_card||item?.is_freeze);}

export interface LowConfidencePreviewFallbackResult {
  /** Whether PreviewCanvas should render the blurred-backdrop fallback instead of center cover crop. */
  useBlurredFallback: boolean;
  /** Whether non-9:16 auto fallback should use the 4:3 foreground band inset over the blurred backdrop. */
  useAuto43Band: boolean;
}

/**
 * Mirrors Quick Export (ClipRenderService.resolveReframeDecision) and Pro Export
 * (ProEditorService.buildSliceCropFilter) when a track has zero detected faces or
 * confidence below TRACK_CONFIDENCE_FLOOR:
 * - 9:16: blurred-backdrop contain fallback regardless of layout_mode_source
 * - 1:1 / 4:5 / 16:9 with layout_mode_source === 'auto': blurred-backdrop 4:3 band fit
 * - 1:1 / 4:5 / 16:9 with layout_mode_source !== 'auto' ('genre_recommendation', 'user', etc.):
 *   center cover crop (no blurred backdrop)
 */
export function resolveLowConfidencePreviewFallback(opts: {
  isUsingRenderedPreview: boolean;
  lowConfidenceTrack: boolean;
  hasManualCrop: boolean;
  hasGroupFitView: boolean;
  primaryLayoutMode: string;
  primaryVideoCropMode: string;
  aspectRatio?: string;
  layoutModeSource?: string;
}): LowConfidencePreviewFallbackResult {
  const eligible =
    !opts.isUsingRenderedPreview &&
    Boolean(opts.lowConfidenceTrack) &&
    !opts.hasManualCrop &&
    !opts.hasGroupFitView &&
    opts.primaryLayoutMode === 'track' &&
    opts.primaryVideoCropMode === 'fill';

  if (!eligible) {
    return { useBlurredFallback: false, useAuto43Band: false };
  }

  const ratio = opts.aspectRatio || '9:16';
  if (ratio === '9:16') {
    return { useBlurredFallback: true, useAuto43Band: false };
  }
  if (opts.layoutModeSource === 'auto') {
    return { useBlurredFallback: true, useAuto43Band: true };
  }
  return { useBlurredFallback: false, useAuto43Band: false };
}
