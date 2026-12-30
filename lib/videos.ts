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

/** A frame from early in the file, used when no thumbnail was picked. null when the browser cannot read this format. */
export const frameFrom = (file: File) =>
  new Promise<Blob | null>((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    const done = (b: Blob | null) => { clearTimeout(timer); URL.revokeObjectURL(url); resolve(b); };
    const timer = setTimeout(() => done(null), 15000);
    video.muted = true;
    video.preload = 'auto';
    video.onerror = () => done(null);
    video.onloadedmetadata = () => { video.currentTime = Math.min(2, video.duration / 2 || 0); };
    video.onseeked = () => {
      if (!video.videoWidth) return done(null);
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(1280, video.videoWidth);
      canvas.height = Math.round((canvas.width * video.videoHeight) / video.videoWidth);
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(done, 'image/jpeg', 0.85);
    };
    video.src = url;
  });
