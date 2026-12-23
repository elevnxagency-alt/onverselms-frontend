'use client';
import { useEffect, useState } from 'react';
import { api as call } from '@/lib/api';
import CoursePicker from '@/components/courses/CoursePicker';

const box = '';
const btn = 'btn btn-sm';
// Same shape the editor was written against: (path, body?, method?).
const api = <T = any,>(path: string, body?: unknown, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = body ? 'POST' : 'GET') =>
  call<T>(path, { method, body });
const blank = () => ({ moduleTitle: '', title: '', prerequisiteIds: [], cards: [{ title: '', text: '' }], quiz: [{ type: 'choice', question: '', options: [], answer: 0 }], task: { type: 'text', instructions: '', rubric: [], passScore: 70 } });
const lines = (s: string) => s.split('\n');
const clean = (a: string[]) => a.map((s) => s.trim()).filter(Boolean);

function Field({ label, value, set, area }: { label: string; value: string; set: (v: string) => void; area?: boolean }) {
  const Tag = area ? 'textarea' : 'input';
  return <label className="field"><span>{label}</span><Tag className={box} value={value} onChange={(e) => set(e.target.value)} /></label>;
}

export default function Editor() {
  const [topics, setTopics] = useState<any[]>();
  const [nodes, setNodes] = useState<any[]>();
  const [topic, setTopic] = useState<any>();
  const [node, setNode] = useState<any>();
  const [error, setError] = useState('');

  async function run(action: () => Promise<unknown>) {
    setError('');
    try { await action(); } catch (e) { setError((e as Error).message); }
  }
  const loadTopics = async () => setTopics(await api('/learn-content/topics'));
  const loadNodes = async (t: any) => setNodes(await api(`/learn-content/nodes?topicId=${t._id}`));
  useEffect(() => { void run(loadTopics); }, []);
  const open = (t: any) => { setTopic(t); setNode(undefined); setNodes(undefined); void run(() => loadNodes(t)); };

  const reload = () => (topic ? loadNodes(topic) : loadTopics());
  const remove = (kind: string, x: any) => confirm(`Delete ${x.title}?`) && run(async () => { await api(`/learn-content/${kind}/${x._id}`, undefined, 'DELETE'); await reload(); });
  const move = (kind: string, list: any[], i: number) => run(async () => {
    const ids = list.map((x) => x._id);
    [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
    await api('/learn-content/order', { kind, ids }, 'PUT');
    await reload();
  });
  const save = (kind: string, x: any) => api(`/learn-content/${kind}${x._id ? `/${x._id}` : ''}`, x, x._id ? 'PUT' : 'POST');

  const list = (kind: string, items: any[] | undefined, edit: (x: any) => void) =>
    !items ? <p>{error ? '' : 'Loading…'}</p> : !items.length ? <p>Nothing here yet.</p> :
    items.map((x, i) => (
      <div key={x._id} style={{ display: 'flex', gap: 8, padding: '4px 0' }}>
        <button className="btn btn-quiet" onClick={() => edit(x)}>{x.title}</button>
        <button className={btn} disabled={!i} onClick={() => move(kind, items, i)}>Up</button>
        <button className={btn} onClick={() => remove(kind, x)}>Delete</button>
      </div>
    ));

  const change = (patch: object) => setNode({ ...node, ...patch });
  const item = (key: 'cards' | 'quiz', i: number, patch: object) => change({ [key]: node[key].map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)) });
  const drop = (key: 'cards' | 'quiz', i: number) => <button className={btn} onClick={() => change({ [key]: node[key].filter((_: any, j: number) => j !== i) })}>Remove</button>;
  const task = (patch: object) => change({ task: { ...node.task, ...patch } });

  const submitNode = () => run(async () => {
    await save('nodes', { ...node, topicId: topic._id, quiz: node.quiz.map((q: any) => ({ ...q, options: clean(q.options) })), task: { ...node.task, rubric: clean(node.task.rubric) } });
    setNode(undefined);
    await loadNodes(topic);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 720 }}>
      {error && <p role="alert" className="err">{error}</p>}
      {node ? (
        <>
          <Field label="Module" value={node.moduleTitle} set={(moduleTitle) => change({ moduleTitle })} />
          <Field label="Node title" value={node.title} set={(title) => change({ title })} />
          <h2>Prerequisites</h2>
          {nodes?.filter((n) => n._id !== node._id).map((n) => (
            <label key={n._id}><input type="checkbox" checked={node.prerequisiteIds.includes(n._id)} onChange={(e) => change({ prerequisiteIds: e.target.checked ? [...node.prerequisiteIds, n._id] : node.prerequisiteIds.filter((p: string) => p !== n._id) })} /> {n.title}</label>
          ))}
          <h2>Cards</h2>
          {node.cards.map((c: any, i: number) => (
            <fieldset key={i} className="field">
              <Field label="Title" value={c.title} set={(title) => item('cards', i, { title })} />
              <Field label="Text" area value={c.text} set={(text) => item('cards', i, { text })} />
              {drop('cards', i)}
            </fieldset>
          ))}
          <button className={btn} onClick={() => change({ cards: [...node.cards, blank().cards[0]] })}>Add card</button>
          <h2>Quiz</h2>
          {node.quiz.map((q: any, i: number) => (
            <fieldset key={i} className="field">
              <select className={box} value={q.type} onChange={(e) => item('quiz', i, { type: e.target.value })}>
                <option value="choice">Multiple choice</option><option value="order">Put in order</option>
              </select>
              <Field label="Question" value={q.question} set={(question) => item('quiz', i, { question })} />
              <Field label={q.type === 'order' ? 'Items in the correct order, one per line' : 'Options, one per line'} area value={q.options.join('\n')} set={(v) => item('quiz', i, { options: lines(v) })} />
              {q.type === 'choice' && <Field label="Correct option number" value={String(q.answer + 1)} set={(v) => item('quiz', i, { answer: (Number(v) || 1) - 1 })} />}
              {drop('quiz', i)}
            </fieldset>
          ))}
          <button className={btn} onClick={() => change({ quiz: [...node.quiz, blank().quiz[0]] })}>Add question</button>
          <h2>Task</h2>
          <select className={box} value={node.task.type} onChange={(e) => task({ type: e.target.value })}><option value="text">Text</option><option value="screenshot">Screenshot</option></select>
          <Field label="Instructions" area value={node.task.instructions} set={(instructions) => task({ instructions })} />
          <Field label="Rubric, one item per line" area value={node.task.rubric.join('\n')} set={(v) => task({ rubric: lines(v) })} />
          <Field label="Pass score (0 to 100)" value={String(node.task.passScore)} set={(v) => task({ passScore: Number(v) || 0 })} />
          <button className={btn} onClick={submitNode}>Save node</button>
          <button className={btn} onClick={() => setNode(undefined)}>Cancel</button>
        </>
      ) : topic ? (
        <>
          <button className="btn btn-quiet btn-sm" onClick={() => { setTopic(undefined); void run(loadTopics); }}>All topics</button>
          <Field label="Topic title" value={topic.title} set={(title) => setTopic({ ...topic, title })} />
          <Field label="Description" area value={topic.description} set={(description) => setTopic({ ...topic, description })} />
          <CoursePicker value={topic.courseIds ?? []} onChange={(courseIds) => setTopic({ ...topic, courseIds })} />
          <label><input type="checkbox" checked={topic.published ?? false} onChange={(e) => setTopic({ ...topic, published: e.target.checked })} /> Published</label>
          <button className={btn} onClick={() => run(() => save('topics', topic))}>Save topic</button>
          <h2>Nodes</h2>
          {list('nodes', nodes, setNode)}
          <button className={btn} onClick={() => setNode(blank())}>New node</button>
        </>
      ) : (
        <>
          <h1 className="h-page">Roadmap lessons</h1>
          <p className="muted">A topic shows to students once it is published and has a course.</p>
          {list('topics', topics, open)}
          <button className={btn} onClick={() => run(async () => { await save('topics', { title: 'New topic' }); await loadTopics(); })}>New topic</button>
        </>
      )}
    </div>
  );
}
