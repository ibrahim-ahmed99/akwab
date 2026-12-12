import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toArabicDigits, formatPrice } from '../../utils/arabic.js';
import { productPath } from '../../utils/routes.js';
import SmartLink from '../../components/SmartLink.jsx';
import { useLang } from '../../context/LanguageContext.jsx';
import { useContent } from '../../context/ContentContext.jsx';

/** Seconds left until `endsAt` (ISO string from the API), ticking every second. */
function useCountdown(endsAt) {
  const end = endsAt ? Date.parse(endsAt) : NaN;
  const calc = () => (Number.isNaN(end) ? 0 : Math.max(0, Math.floor((end - Date.now()) / 1000)));
  const [left, setLeft] = useState(calc);

  useEffect(() => {
    if (Number.isNaN(end)) return undefined;
    setLeft(calc());
    const id = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);

  const d = Math.floor(left / 86400);
  const h = Math.floor((left % 86400) / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;

  return { running: !Number.isNaN(end) && left > 0, d, h, m, s };
}

export default function Sale() {
  const { lang } = useLang();
  const { c } = useContent();
  const time = useCountdown(c('sale.endsAt', null));
  const products = c('sale.products', []).slice(0, 4);

  const fmt = (n) => lang === 'ar' ? toArabicDigits(n) : String(n).padStart(2, '0');

  const units = [
    { n: time.d, l: c('sale.days') },
    { n: time.h, l: c('sale.hours') },
    { n: time.m, l: c('sale.minutes') },
    { n: time.s, l: c('sale.seconds') },
  ];

  const discountNum = c('sale.discountNum');
  const hasAside = products.length > 0 || discountNum;

  return (
    <div className="akwab-container" style={{ margin: 'clamp(40px,5vw,60px) auto' }}>
      <section
        className="reveal relative overflow-hidden rounded-[clamp(22px,3vw,36px)] text-white"
        style={{ background: 'linear-gradient(135deg, #7a1f4d 0%, #E0478A 50%, #b83873 100%)', padding: 'clamp(40px,5vw,64px)' }}
      >
        <div className="pointer-events-none absolute -top-[50px] -left-[50px] w-[250px] h-[250px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(200,168,75,.25), transparent 70%)' }} />
        <div className="pointer-events-none absolute -bottom-[80px] -right-[80px] w-[300px] h-[300px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,.1), transparent 70%)' }} />

        <div className={`relative z-[1] grid gap-12 items-center ${hasAside ? 'md:grid-cols-2' : ''}`}>
          <div>
            {c('sale.badge') && (
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-sm font-semibold mb-5"
                style={{ background: 'rgba(255,255,255,.18)', backdropFilter: 'blur(10px)' }}>
                {c('sale.badge')}
              </div>
            )}
            <h2 className="text-[clamp(32px,4vw,52px)] text-white mb-4">
              {c('sale.title')}<br />
              <span className="text-brand-gold italic">{c('sale.ends')}</span>
            </h2>
            <p className="opacity-[.92] text-[17px] mb-7 max-w-[440px]">
              {c('sale.desc')}
            </p>

            {time.running && (
              <div className="flex gap-3 flex-wrap mb-8">
                {units.map((u, i) => (
                  <div key={i} className="flex flex-col items-center rounded-[18px] px-5 py-4 min-w-[88px] text-center border"
                    style={{ background: 'rgba(255,255,255,.14)', backdropFilter: 'blur(12px)', borderColor: 'rgba(255,255,255,.22)' }}>
                    <span className="font-amiri font-bold text-[clamp(28px,3.5vw,40px)] leading-none text-brand-gold">
                      {fmt(u.n)}
                    </span>
                    <span className="text-[11px] opacity-85 mt-1.5 tracking-[.05em]">{u.l}</span>
                  </div>
                ))}
              </div>
            )}

            <SmartLink to={c('sale.link', '/shop?filter=sale')} className="btn btn-gold">
              {c('sale.browseOffers')}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-[18px] h-[18px]">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
            </SmartLink>
          </div>

          {hasAside && (
            <div className="relative">
              {discountNum && (
                <div
                  className="spin-fwd absolute -top-[30px] -left-[20px] z-[3] w-[130px] h-[130px] rounded-full flex flex-col items-center justify-center"
                  style={{ background: '#C8A84B', color: '#3a2f10', boxShadow: '0 14px 30px rgba(0,0,0,.25)', border: '3px dashed rgba(255,255,255,.5)' }}
                >
                  <span className="spin-back font-amiri text-[44px] font-bold leading-none">{discountNum}</span>
                  <span className="spin-back text-[11px] font-bold tracking-[.12em] mt-1">{c('sale.discountLbl')}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3.5">
                {products.map((p) => (
                  <Link
                    key={p.id}
                    to={productPath(p)}
                    className="flex gap-3 items-center rounded-[18px] p-4 transition-all duration-[250ms] hover:-translate-y-[3px] border"
                    style={{ background: 'rgba(255,255,255,.12)', backdropFilter: 'blur(14px)', borderColor: 'rgba(255,255,255,.2)' }}
                  >
                    <div className={`w-14 h-14 rounded-[14px] overflow-hidden flex-shrink-0 bg-white/90 p-bg-${p.bg || 1}`}>
                      {p.img && <img src={p.img} alt={p.name} className="w-full h-full object-cover" loading="lazy" />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-white font-cairo text-sm font-semibold mb-1 line-clamp-1">{p.name}</h4>
                      <span className="text-brand-gold font-bold font-amiri text-[18px]">{formatPrice(p.price, lang)}</span>
                      {p.old_price > p.price && (
                        <span className="line-through opacity-70 text-xs mr-1.5">{formatPrice(p.old_price, lang)}</span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
