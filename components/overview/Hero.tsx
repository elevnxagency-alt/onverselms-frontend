'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { Dashboard, DisplayStatus } from '@/types/api';
import { inr, pct, statusLabel } from '@/lib/format';
import { CountUp, reducedMotion } from './hooks';

const ORDER: DisplayStatus[] = ['PAID', 'PENDING', 'ON_HOLD', 'DROPPED'];

export default function Hero({ d }: { d: Dashboard }) {
  const band = useRef<HTMLElement>(null);
  const k = d.kpis;

  // Depth: the blurred fields behind the glass drift a little slower than the page. Transform only.
  useEffect(() => {
    const el = band.current;
    if (!el || reducedMotion()) return;
    let raf = 0;
    const move = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty('--sy', String(Math.min(window.scrollY, 700))));
    };
    window.addEventListener('scroll', move, { passive: true });
    return () => { window.removeEventListener('scroll', move); cancelAnimationFrame(raf); };
  }, []);

  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const rate = Math.min(Math.max(k.collectionRate, 0), 1);

  return (
    <section ref={band} className="ov-band">
      <i className="ov-field a" aria-hidden="true" />
      <div className="ov-in">
        <header className="ov-head in" style={{ '--i': 1 } as React.CSSProperties}>
          <div>
            <h1>Fee collection</h1>
            <p>Where every rupee of the current batch stands, by plan and by closer, as of {today}.</p>
          </div>
          <a className="btn btn-primary" href="#queue">Open follow-up queue</a>
        </header>

        <div className="ov-glass in" role="group" aria-label="Headline numbers">
          <div className="ov-lead">
            <div>
              <span className="ov-k">Total cash collected</span>
              <div className="ov-fig num" aria-label={inr(k.collected)}>
                <span className="cur">₹</span>
                <CountUp to={k.collected} delay={650} format={(n) => new Intl.NumberFormat('en-IN').format(Math.round(n))} />
              </div>
              <span className="ov-cap">Booking and installments, after refunds</span>
            </div>
            <div className="ov-rate">
              <span className="ov-k">Collection rate</span>
              <b className="num"><CountUp to={rate * 100} delay={800} ms={1000} format={(n) => n.toFixed(1)} /><small>%</small></b>
              <span className="ov-cap">Realization percentage</span>
            </div>
          </div>

          <div className="ov-track" role="img" aria-label={`${pct(k.collectionRate)} of the contracted fee has been collected`}>
            <i className="ov-track-fill" style={{ '--v': rate } as React.CSSProperties} />
            <em className="ov-track-mark" style={{ '--v': rate } as React.CSSProperties} />
          </div>
          <div className="ov-track-ends"><span>{inr(k.collected)} collected</span><span>{inr(k.contracted)} contracted</span></div>

          <dl className="ov-kpis">
            <div>
              <dt className="ov-k">Total students</dt>
              <dd className="ov-val num">{k.students}</dd>
              <dd className="ov-cap">{k.students} enrolled{k.quit ? ` (${k.quit} quit)` : ''}</dd>
              <dd className="ov-mix">
                <span className="ov-mixbar" role="img" aria-label={ORDER.map((s) => `${d.counts[s]} ${statusLabel(s).toLowerCase()}`).join(', ')}>
                  {ORDER.filter((s) => d.counts[s] > 0).map((s) => (
                    <Link key={s} href={`/fees?status=${s}`} className={`s-${s}`} style={{ flexGrow: d.counts[s] }} title={`${statusLabel(s)}: ${d.counts[s]}`} aria-label={`${statusLabel(s)}: ${d.counts[s]}`} />
                  ))}
                </span>
                <span className="ov-mixkey">
                  {ORDER.filter((s) => d.counts[s] > 0).map((s) => <span key={s}><i className={`s-${s}`} />{d.counts[s]} {statusLabel(s).toLowerCase()}</span>)}
                </span>
              </dd>
            </div>
            <div>
              <dt className="ov-k">Total contracted fee</dt>
              <dd className="ov-val num">{inr(k.contracted)}</dd>
              <dd className="ov-cap">Gross fee commitment</dd>
            </div>
            <div>
              <dt className="ov-k">Total balance pending</dt>
              <dd className="ov-val num">{inr(k.pending)}</dd>
              <dd className="ov-cap">{k.pendingAccounts} accounts pending</dd>
            </div>
            <div>
              <dt className="ov-k">Total advance bookings</dt>
              <dd className="ov-val num">{inr(k.bookingsTotal)}</dd>
              <dd className="ov-cap">{k.bookingsCount} bookings received</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
