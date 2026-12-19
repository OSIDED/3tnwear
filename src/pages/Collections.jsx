import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCollections } from '../hooks/useData.js';
import PageHead from '../components/ui/PageHead.jsx';
import Shop from './Shop.jsx';
import NotFound from './NotFound.jsx';

export function Collections() {
  const { data: cols = [], isLoading } = useCollections();
  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
      <PageHead title="Collections" />
      <p className="eyebrow text-brand-blue">Seasons and themes</p>
      <h1 className="section-title mt-3">Our <span className="text-brand-blue">Collections</span></h1>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {isLoading && <div className="skeleton aspect-[4/3]" />}
        {cols.map((c) => (
          <Link key={c.id} to={`/collections/${c.slug}`} className="group relative block overflow-hidden rounded-card bg-navy-800">
            <div className="aspect-[4/3]">{c.cover_image && <img src={c.cover_image} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105" />}</div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-900/90 p-7 text-white">
              <h2 className="text-2xl font-extrabold uppercase">{c.name}</h2>
              <p className="mt-1 flex items-center gap-2 text-xs uppercase tracking-widest text-brand-gold">Explore <ArrowRight size={14} /></p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CollectionDetail() {
  const { slug } = useParams();
  const { data: cols = [], isLoading } = useCollections();
  const col = cols.find((c) => c.slug === slug);
  if (isLoading) return <div className="mx-auto max-w-7xl px-5 py-20"><div className="skeleton h-40" /></div>;
  if (!col) return <NotFound />;
  return (
    <>
      {col.cover_image && <div className="mx-auto mt-6 max-w-7xl px-5 sm:px-8"><img src={col.cover_image} alt="" className="h-64 w-full rounded-card object-cover sm:h-96" /></div>}
      <Shop collection={col} />
    </>
  );
}
