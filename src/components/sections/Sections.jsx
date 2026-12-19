import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProducts, useCollections } from '../../hooks/useData.js';
import ProductCard, { ProductGridSkeleton } from '../shop/ProductCard.jsx';
import WaveDivider from '../ui/WaveDivider.jsx';
import Newsletter from '../ui/Newsletter.jsx';
import Rich from '../ui/Rich.jsx';

// Every section reads its copy, images and links from page_sections.content (editable in admin).
// `tone` is 'light' (transparent, lets the living background show) or 'dark' (solid navy).

function Shell({ tone, eyebrow, title, accent, children, id, narrow }) {
  const dark = tone === 'dark';
  return (
    <section id={id} className={dark ? 'bg-navy-800 text-white' : 'text-navy-800'}>
      <div className={`mx-auto px-5 py-20 sm:px-8 sm:py-28 ${narrow ? 'max-w-3xl' : 'max-w-7xl'}`}>
        {eyebrow && <p className={`eyebrow ${dark ? 'text-brand-gold' : 'text-brand-blue'}`}>{eyebrow}</p>}
        {title && (
          <h2 className="section-title mt-3">
            {title} {accent && <span className={dark ? 'text-brand-gold' : 'text-brand-blue'}>{accent}</span>}
          </h2>
        )}
        {children}
      </div>
    </section>
  );
}

const Btn = ({ b, className = 'btn-primary' }) => (b?.label ? <Link to={b.href || '/'} className={className}>{b.label}</Link> : null);

function Hero({ c }) {
  return (
    <section className="relative">
      <div className="flex min-h-[calc(100vh-6rem)] items-center justify-center px-5 text-center">
        <div>
          <p className="eyebrow text-brand-blue">{c.eyebrow}</p>
          <h1 className="mt-4 font-display text-7xl font-extrabold tracking-[0.12em] sm:text-9xl">{c.title}</h1>
          <p className="mx-auto mt-5 max-w-md text-base text-navy-800/70">{c.tagline}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Btn b={c.primary} />
            <Btn b={c.secondary} className="btn-outline" />
          </div>
        </div>
      </div>
      <WaveDivider color="var(--navy-800)" className="absolute inset-x-0 bottom-0" />
    </section>
  );
}

function FeaturedCollection({ c, tone }) {
  const { data: cols = [] } = useCollections();
  const { data: products = [], isLoading } = useProducts();
  const col = cols.find((x) => x.slug === c.collection) ?? cols[0];
  const items = col ? products.filter((p) => p.collection_products?.some((cp) => cp.collection_id === col.id)).slice(0, 4) : products.slice(0, 4);
  return (
    <Shell tone={tone} eyebrow={c.eyebrow} title={c.title}>
      {col?.description && <p className="mt-4 max-w-lg text-sm opacity-70">{col.description}</p>}
      <div className="mt-12">
        {isLoading ? <ProductGridSkeleton n={4} /> : (
          <div className="grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-4">
            {items.map((p) => <ProductCard key={p.id} product={p} dark={tone === 'dark'} />)}
          </div>
        )}
      </div>
      {col && <Link to={`/collections/${col.slug}`} className={`mt-10 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest ${tone === 'dark' ? 'text-brand-gold' : 'text-brand-blue'}`}>View collection <ArrowRight size={14} /></Link>}
    </Shell>
  );
}

function ProductRow({ c, tone }) {
  const { data: products = [], isLoading } = useProducts();
  let items = products;
  if (c.filter === 'new') items = products.filter((p) => p.badges?.includes('NEW'));
  if (c.filter === 'featured') items = products.filter((p) => p.featured);
  if (!items.length) items = products;
  return (
    <Shell tone={tone} eyebrow={c.eyebrow} title={c.title}>
      <div className="mt-12">
        {isLoading ? <ProductGridSkeleton n={4} /> : (
          <div className="grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-4">
            {items.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} dark={tone === 'dark'} />)}
          </div>
        )}
      </div>
    </Shell>
  );
}

function EditorialBanner({ c, tone }) {
  const dark = tone === 'dark';
  return (
    <section className={dark ? 'bg-navy-800 text-white' : ''}>
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 md:grid-cols-2 md:py-28">
        <div className={c.imageRight ? 'md:order-2' : ''}>
          {c.image && <img src={c.image} alt={c.imageAlt || ''} width="900" height="1100" loading="lazy" className="aspect-[4/5] w-full rounded-card object-cover" />}
        </div>
        <div>
          <p className={`eyebrow ${dark ? 'text-brand-gold' : 'text-brand-blue'}`}>{c.eyebrow}</p>
          <h2 className="section-title mt-3">{c.title}</h2>
          {c.body && <p className="mt-5 max-w-md leading-relaxed opacity-75">{c.body}</p>}
          <div className="mt-8"><Btn b={c.button} className={dark ? 'btn-gold' : 'btn-primary'} /></div>
        </div>
      </div>
    </section>
  );
}

function TextBlock({ c, tone }) {
  return (
    <Shell tone={tone} eyebrow={c.eyebrow} title={c.title} narrow>
      {c.body && <p className="mt-6 whitespace-pre-line leading-relaxed opacity-80">{c.body}</p>}
      <div className="mt-8"><Btn b={c.button} className={tone === 'dark' ? 'btn-gold' : 'btn-primary'} /></div>
    </Shell>
  );
}

function RichText({ c, tone }) {
  return (
    <Shell tone={tone} eyebrow={c.eyebrow} title={c.title} narrow>
      <Rich html={c.html} className="mt-6" />
    </Shell>
  );
}

function ImageGallery({ c, tone }) {
  const images = c.images ?? [];
  return (
    <Shell tone={tone} eyebrow={c.eyebrow} title={c.title}>
      <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        {images.map((img, i) => (
          <li key={i} className={i % 5 === 0 ? 'md:row-span-2' : ''}>
            <img src={img.url} alt={img.alt || ''} loading="lazy" className="h-full w-full rounded-card object-cover" />
          </li>
        ))}
      </ul>
    </Shell>
  );
}

function Lookbook({ c, tone }) {
  const images = c.images ?? [];
  return (
    <section className={tone === 'dark' ? 'bg-navy-800 text-white' : ''}>
      <div className="mx-auto max-w-7xl px-5 pt-20 sm:px-8">
        <p className={`eyebrow ${tone === 'dark' ? 'text-brand-gold' : 'text-brand-blue'}`}>{c.eyebrow}</p>
        <h2 className="section-title mt-3">{c.title}</h2>
      </div>
      <div className="mt-10 flex snap-x gap-5 overflow-x-auto px-5 pb-20 sm:px-8">
        {images.map((img, i) => (
          <img key={i} src={img.url} alt={img.alt || ''} loading="lazy" className="aspect-[3/4] h-[60vh] flex-none snap-center rounded-card object-cover" />
        ))}
      </div>
    </section>
  );
}

function Testimonial({ c, tone }) {
  return (
    <Shell tone={tone} eyebrow={c.eyebrow} narrow>
      <blockquote className="mt-6 font-display text-2xl font-semibold leading-snug sm:text-4xl">“{c.quote}”</blockquote>
      <p className="mt-6 text-sm opacity-70">{c.author}</p>
    </Shell>
  );
}

function NewsletterSection({ c, tone }) {
  return (
    <Shell tone={tone} eyebrow={c.eyebrow} title={c.title} narrow>
      <p className="mt-4 opacity-70">{c.body}</p>
      <Newsletter dark={tone === 'dark'} />
    </Shell>
  );
}

const REGISTRY = {
  hero: Hero,
  featured_collection: FeaturedCollection,
  product_row: ProductRow,
  editorial_banner: EditorialBanner,
  text_block: TextBlock,
  rich_text: RichText,
  image_gallery: ImageGallery,
  lookbook: Lookbook,
  testimonial: Testimonial,
  newsletter: NewsletterSection,
};

export const SECTION_TYPES = Object.keys(REGISTRY);

// Renders sections in order. Tone alternates light/dark unless content.tone is set.
export default function SectionRenderer({ sections = [] }) {
  let flip = 0;
  return sections.map((s) => {
    const C = REGISTRY[s.section_type];
    if (!C) return null;
    const tone = s.content?.tone || (s.section_type === 'hero' ? 'light' : flip % 2 === 0 ? 'dark' : 'light');
    if (s.section_type !== 'hero') flip += 1;
    return <C key={s.id} c={s.content ?? {}} tone={tone} />;
  });
}
