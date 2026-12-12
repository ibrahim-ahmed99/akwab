import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../../context/LanguageContext.jsx';
import { useContent } from '../../context/ContentContext.jsx';
import { buildHomeAssetUrl } from '../../services/config.js';
import SmartLink from '../../components/SmartLink.jsx';
import { badgeText as productBadgeText } from '../../components/ProductCard.jsx';
import { formatPrice } from '../../utils/arabic.js';
import { productPath } from '../../utils/routes.js';

/** Where each of the (up to four) floating cards sits, and its float animation. */
const FLOAT_SLOTS = [
  { cls: 'float-1', style: { top: 0, right: 0 } },
  { cls: 'float-2', style: { top: '40px', left: '-10px' } },
  { cls: 'float-3', style: { bottom: '20px', right: '60px' } },
  { cls: 'float-4', style: { bottom: '60px', left: '20px' } },
];

export default function Hero() {
  const { t } = useLang();
  const { c } = useContent();

  const badgeText = c('hero.badge');
  const badgeColor = c('badge.color', '');
  const badgeBackground = c('badge.background', '');
  const heroImages = c('hero.images', []);
  const products = c('hero.products', []).slice(0, FLOAT_SLOTS.length);

  return (
    <section className="relative py-12 md:py-20 overflow-hidden">
      <div className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 40% 30% at 85% 20%, rgba(224,71,138,.08), transparent 60%), radial-gradient(ellipse 35% 35% at 15% 85%, rgba(137,184,216,.12), transparent 60%)',
        }}
      />

      {Array.isArray(heroImages) && heroImages.length > 0 && (
        <div className="akwab-container relative mb-8 md:mb-10">
          <HeroImagesSlider images={heroImages} />
        </div>
      )}

      <div className={`akwab-container grid gap-12 md:gap-16 items-center relative ${products.length ? 'md:grid-cols-[1.1fr_1fr]' : ''}`}>
        <div className="reveal">
          {badgeText && <HeroBadge text={badgeText} color={badgeColor} background={badgeBackground} />}
          <h1 className="text-[clamp(36px,5.5vw,68px)] font-bold leading-[1.15] my-5">
            {c('hero.line1')}
            <br />
            <span className="text-brand-pink italic relative inline-block">{c('hero.line2')}</span>{' '}
            {c('hero.line3')}
          </h1>
          <p className="text-[clamp(16px,1.4vw,19px)] text-brand-ink-soft max-w-[540px] mb-8">
            {c('hero.desc')}
          </p>
          <div className="flex flex-wrap gap-3">
            <SmartLink to={c('hero.link', '/shop')} className="btn btn-primary">
              {c('hero.shopNow')}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-[18px] h-[18px]">
                <path d="M19 12H5M11 18l-6-6 6-6" />
              </svg>
            </SmartLink>
          </div>
        </div>

        {products.length > 0 && (
          <div className="relative h-[560px] reveal">
            <span className="absolute text-[28px] opacity-60 pointer-events-none select-none" style={{ top: '10%', left: '48%' }}>🌸</span>
            <span className="absolute text-[28px] opacity-60 pointer-events-none select-none" style={{ bottom: '12%', right: '10%' }}>🍃</span>

            {products.map((product, i) => (
              <FloatCard key={product.id} product={product} {...FLOAT_SLOTS[i]} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function FloatCard({ cls, style, product }) {
  const { t, lang } = useLang();
  const tag = productBadgeText(product.badge, t, lang);

  return (
    <Link
      to={productPath(product)}
      className={`absolute block bg-white rounded-brand p-[22px] shadow-brand-lg w-[220px] border border-brand-line transition-shadow hover:shadow-brand-md ${cls}`}
      style={style}
    >
      {tag && (
        <span className={`absolute top-3.5 right-3.5 z-[3] px-2.5 py-1 text-[11px] font-bold rounded-full text-white ${product.badge.kind === 'sale' ? 'bg-brand-gold' : 'bg-brand-pink'}`}>
          {tag}
        </span>
      )}
      <div className={`relative h-[130px] rounded-brand-sm overflow-hidden mb-3.5 p-bg-${product.bg || 1}`}>
        {product.img && <img src={product.img} alt={product.name} className="w-full h-full object-cover" />}
      </div>
      <h4 className="font-amiri text-[18px] mb-1.5 line-clamp-1">{product.name}</h4>
      <div className="text-brand-pink font-bold text-[16px]">{formatPrice(product.price, lang)}</div>
    </Link>
  );
}

function HeroBadge({ text, color, background }) {
  const bgUrl = buildHomeAssetUrl(background);

  return (
    <span
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 mb-4 rounded-full text-[13px] font-bold border ${
        bgUrl ? 'text-white border-transparent bg-cover bg-center' : 'text-brand-pink border-brand-pink-soft bg-brand-pink-softer'
      }`}
      style={
        bgUrl
          ? { backgroundImage: `linear-gradient(rgba(0,0,0,.35), rgba(0,0,0,.35)), url(${bgUrl})`, color: color || undefined }
          : { color: color || undefined }
      }
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ background: color || 'currentColor' }}
      />
      {text}
    </span>
  );
}

function HeroImagesSlider({ images }) {
  const [active, setActive] = useState(0);
  const urls = images.map(buildHomeAssetUrl).filter(Boolean);

  useEffect(() => {
    if (urls.length < 2) return undefined;
    const id = setInterval(() => setActive((i) => (i + 1) % urls.length), 4000);
    return () => clearInterval(id);
  }, [urls.length]);

  if (urls.length === 0) return null;

  return (
    <div className="relative h-[200px] md:h-[260px] rounded-brand overflow-hidden shadow-brand-md">
      {urls.map((url, i) => (
        <img
          key={url + i}
          src={url}
          alt=""
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          style={{ opacity: i === active ? 1 : 0 }}
        />
      ))}

      {urls.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-[1]">
          {urls.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1}`}
              onClick={() => setActive(i)}
              className={`w-1.5 h-1.5 rounded-full transition-all ${i === active ? 'w-4 bg-white' : 'bg-white/60'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
