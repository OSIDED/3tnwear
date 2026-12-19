import { useParams } from 'react-router-dom';
import { usePage } from '../hooks/useData.js';
import PageHead from '../components/ui/PageHead.jsx';
import SectionRenderer from '../components/sections/Sections.jsx';
import NotFound from './NotFound.jsx';

// Renders any page stored in the database (home, about, faq, lookbook, shipping, privacy, terms...).
export default function CmsPage({ slug: fixed }) {
  const params = useParams();
  const slug = fixed || params.slug;
  const { data: page, isLoading, isFetched } = usePage(slug);

  if (isLoading) return <div className="mx-auto max-w-7xl px-5 py-32"><div className="skeleton h-40" /></div>;
  if (isFetched && !page) return <NotFound />;

  return (
    <>
      <PageHead title={page.seo_title || (slug === 'home' ? '' : page.title)} description={page.seo_description} image={page.seo_image} />
      <SectionRenderer sections={page.sections} />
    </>
  );
}
