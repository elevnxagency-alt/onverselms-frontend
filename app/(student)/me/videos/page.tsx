'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { clock } from '@/lib/videos';
import type { StudentVideo, VideoPlayback } from '@/types/api';
import css from '../../student.module.css';

/** Asks our backend for a fresh signed URL, then shows Bunny's player inside the page. The signing happens on the server. */
function Player({ video, onClose, onUnavailable }: { video: StudentVideo; onClose: () => void; onUnavailable: () => void }) {
  const [src, setSrc] = useState('');
  const [err, setErr] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { box.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, []);

  useEffect(() => {
    let live = true;
    setSrc(''); setErr(''); setLoaded(false); setSlow(false);
    api<VideoPlayback>(`/me/videos/${video._id}/playback`)
      .then((p) => live && setSrc(p.embedUrl))
      .catch((x) => { if (live) { setErr(errMsg(x)); onUnavailable(); } });
    return () => { live = false; };
  }, [video._id, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // A player that never reports loaded gets a way out instead of a spinner forever.
  useEffect(() => {
    if (!src || loaded) return;
    const t = setTimeout(() => setSlow(true), 15000);
    return () => clearTimeout(t);
  }, [src, loaded]);

  return (
    <section className={css.stage} ref={box} aria-label={`Player: ${video.title}`}>
      <div className={css.stagehead}>
        <h2>{video.title}</h2>
        <button className={css.vbtn} onClick={onClose}>Close</button>
      </div>
      <div className={css.player}>
        {src && (
          <iframe
            key={`${src}`}
            src={src}
            title={video.title}
            loading="eager"
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            onLoad={() => setLoaded(true)}
          />
        )}
        {err ? (
          <div className={css.pmsg} role="alert">
            <p>{err}</p>
            <button onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          </div>
        ) : !loaded && (
          <div className={css.pmsg} role="status" aria-live="polite">
            <div className={css.spin} aria-hidden="true" />
            <p>{slow ? 'This is taking longer than usual.' : 'Loading the player'}</p>
            {slow && <button onClick={() => setAttempt((n) => n + 1)}>Reload</button>}
          </div>
        )}
      </div>
      {video.description && <p className={css.note}>{video.description}</p>}
    </section>
  );
}

export default function VideosPage() {
  const [videos, setVideos] = useState<StudentVideo[] | null>(null);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState<StudentVideo | null>(null);

  const load = useCallback(() => api<StudentVideo[]>('/me/videos').then(setVideos).catch((x) => setErr(errMsg(x))), []);
  useEffect(() => { load(); }, [load]);

  if (err) return <p>{err}</p>;
  if (!videos) return <p className={css.note}>Loading videos</p>;
  return (
    <>
      <h1>Videos</h1>
      {selected && <Player key={selected._id} video={selected} onClose={() => setSelected(null)} onUnavailable={load} />}
      {videos.length === 0 ? (
        <p className={css.note}>No videos are available yet. New ones show up here as soon as they are ready.</p>
      ) : (
        <ul className={css.vlist}>
          {videos.map((v) => (
            <li key={v._id} className={css.vitem}>
              {(v as StudentVideo & { thumbnailUrl?: string }).thumbnailUrl && (
                <img src={(v as StudentVideo & { thumbnailUrl?: string }).thumbnailUrl} alt="" loading="lazy" style={{ width: 120, flexShrink: 0, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 8 }} />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3>{v.title}</h3>
                {(v.description || v.durationSeconds) && <p>{[clock(v.durationSeconds), v.description].filter(Boolean).join('  ·  ')}</p>}
              </div>
              <button className={css.vbtn} aria-pressed={selected?._id === v._id} onClick={() => setSelected(v)}>
                {selected?._id === v._id ? 'Playing' : 'Play'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
