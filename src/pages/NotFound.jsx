import { Link } from 'react-router-dom';
import PageHead from '../components/ui/PageHead.jsx';

export default function NotFound() {
  return (
    <section className="px-5 py-32 text-center">
      <PageHead title="Page not found" />
      <p className="eyebrow text-brand-blue">404</p>
      <h1 className="section-title mt-3">Page <span className="text-brand-blue">not found</span></h1>
      <Link to="/" className="btn-primary mt-10">Back home</Link>
    </section>
  );
}
