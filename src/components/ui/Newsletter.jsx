import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { newsletterSchema } from '../../lib/validators.js';
import { submitPublicForm } from '../../lib/forms.js';

export default function Newsletter({ dark = true }) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(newsletterSchema) });
  const [msg, setMsg] = useState('');

  const onSubmit = async (v) => {
    const r = await submitPublicForm('newsletter', v);
    setMsg(r.ok ? 'Thank you. You are on the list.' : r.error);
    if (r.ok) reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row" noValidate>
      <div className="flex-1">
        <input {...register('email')} type="email" placeholder="Your email" aria-label="Email" className={`field !rounded-pill ${dark ? '!bg-navy-700 !border-white/10 !text-white' : ''}`} />
        {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
      </div>
      <button className="btn-gold" disabled={isSubmitting}>Subscribe</button>
      {msg && <p role="status" className="basis-full text-sm text-brand-gold sm:text-center">{msg}</p>}
    </form>
  );
}
