import type { VideoStatus } from '@/types/api';

export const VIDEO_STATUS_LABEL: Record<VideoStatus, string> = {
  UPLOADING: 'Uploading',
  PROCESSING: 'Processing',
  READY: 'Ready',
  UPLOAD_FAILED: 'Upload failed',
  ERROR: 'Encoding failed',
};

/** Still moving towards ready, so the list keeps refreshing itself. */
export const VIDEO_BUSY: VideoStatus[] = ['UPLOADING', 'PROCESSING'];

/** 125 -> "2:05", 3725 -> "1:02:05". */
export const clock = (secs?: number | null) => {
  if (!secs || secs < 0) return '';
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = Math.floor(secs % 60);
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
};

export const fileSize = (n?: number | null) => {
  if (!n) return '';
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(1)} GB`;
  if (n >= 1024 ** 2) return `${Math.round(n / 1024 ** 2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
};
