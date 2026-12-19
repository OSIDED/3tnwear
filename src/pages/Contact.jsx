import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MessageCircle } from 'lucide-react';
import { contactSchema } from '../lib/validators.js';
import { submitPublicForm } from '../lib/forms.js';
import { useSettings, usePage } from '../hooks/useData.js';
import PageHead from '../components/ui/PageHead.jsx';
import Turnstile from '../components/ui/Turnstile.jsx';
import SectionRenderer from '../components/sections/Sections.jsx';

export default function Contact() {
  const { data: settings } = useSettings();
  const { data: page } = usePage('contact');
  const contact = settings?.contact ?? {};
  const social = settings?.social ?? {};
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(contactSchema) });
  const [status, setStatus] = useState('');
  const [token, setToken] = useState(null);

  const onSubmit = async (v) => {
    const r = await submitPublicForm('contact', v, token);
    setStatus(r.ok ? 'Thank you. We will reply shortly.' : r.error);
    if (r.ok) reset();
  };
  const wa = contact.whatsapp ? `https://wa.me/${String(contact.whatsapp).replace(/\D/g, '')}` : null;
  const mapQ = encodeURIComponent(contact.address || 'Kumasi, Ghana');

  return (
    <>
      <PageHead title={page?.seo_title || 'Contact'} description={page?.seo_description} />
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2">
        <div>
          <p className="eyebrow text-brand-blue">Get in touch</p>
          <h1 className="section-title mt-3">Contact <span className="text-brand-blue">Us</span></h1>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
            <div><input {...register('name')} className="field" placeholder="Your name" aria-label="Name" />{errors.name && <p className="mt-1 text-xs text-red-600">Enter your name</p>}</div>
            <div><input {...register('email')} type="email" className="field" placeholder="Email" aria-label="Email" />{errors.email && <p className="mt-1 text-xs text-red-600">Enter a valid email</p>}</div>
            <div><textarea {...register('message')} rows={5} className="field" placeholder="Message" aria-label="Message" />{errors.message && <p className="mt-1 text-xs text-red-600">Please write at least 10 characters</p>}</div>
            <Turnstile onToken={setToken} />
            <button className="btn-primary" disabled={isSubmitting}>Send message</button>
            {status && <p role="status" className="text-sm text-brand-blue">{status}</p>}
          </form>
          <div className="mt-8 flex flex-wrap gap-3">
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold"><MessageCircle size={16} /> WhatsApp</a>}
            {Object.entries(social).filter(([, u]) => u).map(([k, u]) => <a key={k} href={u} target="_blank" rel="noopener noreferrer" className="btn-outline text-navy-800 capitalize">{k}</a>)}
          </div>
          {contact.email && <p className="mt-6 text-sm text-navy-800/70">{contact.email}</p>}
        </div>
        <div className="overflow-hidden rounded-card">
          <iframe title="Map" className="h-80 w-full lg:h-full lg:min-h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${mapQ}&output=embed`} />
        </div>
      </section>
      {page && <SectionRenderer sections={page.sections} />}
    </>
  );
}
