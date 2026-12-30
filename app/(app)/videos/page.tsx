'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, errMsg } from '@/lib/api';
import { stamp } from '@/lib/format';
import { VIDEO_BUSY, VIDEO_STATUS_LABEL, clock, fileSize } from '@/lib/videos';
import { Empty } from '@/components/ui';
import { useCourses } from '@/components/courses/CoursePicker';
import VideoUploadModal from '@/components/videos/VideoUploadModal';
import VideoOrderModal from '@/components/videos/VideoOrderModal';
import VideoEditModal from '@/components/videos/VideoEditModal';
import type { Video } from '@/types/api';

export default function VideoManagement() {
  const [rows, setRows] = useState<Video[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [editing, setEditing] = useState<Video | null>(null);
  const [toast, setToast] = useState('');
  const courses = useCourses();

  const say = (m: string) => { setToast(m); setTimeout(() => setToast(''), 6000); };
  const load = useCallback(() => api<Video[]>('/videos').then(setRows).catch((x) => say(errMsg(x))), []);
  useEffect(() => { load(); }, [load]);

  // While anything is still uploading or processing, keep the list fresh so "Ready" appears by itself.
  const waiting = !!rows?.some((r) => VIDEO_BUSY.includes(r.status));
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [waiting, load]);

  async function remove(v: Video) {
    if (!window.confirm(`Delete "${v.title}"? It is removed from Bunny Stream too and students lose access at once.`)) return;
    try {
      await api(`/videos/${v._id}`, { method: 'DELETE' });
      say('Deleted.');
      load();
    } catch (x) {
      say(errMsg(x));
    }
  }

  return (
    <>
      <div className="bar-head">
        <div>
          <h1 className="h-page">Video management</h1>
          <p className="muted">Students watch only the videos of their own courses. Change a video’s courses on the Courses page.</p>
        </div>
        <div>
          <button className="btn" onClick={() => setOrdering(true)}>Reorder videos</button>{' '}
          <button className="btn btn-primary" onClick={() => setUploading(true)}>Upload video</button>
        </div>
      </div>
      {toast && <p className="err" role="status">{toast}</p>}

      {!rows ? null : rows.length === 0 ? <Empty>No videos yet. Upload the first one and it appears here while it is processed.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Video</th><th>Courses</th><th>Status</th><th>Length</th><th>Added</th><th><span className="vid-sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v._id}>
                  <td>
                    {v.thumbnailUrl && <img src={v.thumbnailUrl} alt="" style={{ width: 96, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 6, display: 'block', marginBottom: 6 }} />}
                    <span className="who">{v.title}</span>
                    <span className="sub">{v.prompts.length} {v.prompts.length === 1 ? 'prompt' : 'prompts'}</span>
                    {v.description && <span className="sub">{v.description}</span>}
                    {v.failureReason && (v.status === 'ERROR' || v.status === 'UPLOAD_FAILED') && <span className="sub">{v.failureReason}</span>}
                  </td>
                  <td>{courses.filter((c) => v.courseIds.includes(c._id)).map((c) => c.title).join(', ') || <span className="muted">None, hidden from students</span>}</td>
                  <td>
                    <span className={`pill pill-V-${v.status}`}>{VIDEO_STATUS_LABEL[v.status]}</span>
                    {v.status === 'PROCESSING' && v.bunnyStatus === 3 && typeof v.encodeProgress === 'number' && <span className="sub">{v.encodeProgress}% encoded</span>}
                    {v.status === 'READY' && v.courseIds.length > 0 && <span className="sub">Students can watch</span>}
                  </td>
                  <td>{clock(v.durationSeconds) || <span className="muted">{fileSize(v.sizeBytes) || '-'}</span>}</td>
                  <td>{stamp(v.createdAt)}</td>
                  <td className="r"><button className="btn btn-quiet btn-sm" onClick={() => setEditing(v)}>Edit</button>{' '}<button className="btn btn-quiet btn-drop btn-sm" onClick={() => remove(v)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <VideoEditModal video={editing} onClose={() => setEditing(null)} onDone={(m) => { setEditing(null); say(m); load(); }} />
      )}

      {ordering && (
        <VideoOrderModal courses={courses} onClose={() => setOrdering(false)} onDone={(m) => { setOrdering(false); say(m); }} />
      )}

      {uploading && (
        <VideoUploadModal
          onClose={() => setUploading(false)}
          onDone={(m) => { setUploading(false); say(m); load(); }}
        />
      )}
    </>
  );
}
