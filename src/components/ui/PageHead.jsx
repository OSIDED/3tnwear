import { Helmet } from 'react-helmet-async';

// Per-page SEO. Step 5 feeds title/description/image from the database.
export default function PageHead({ title, description, image }) {
  const full = title ? `${title} | 3TN` : '3TN';
  return (
    <Helmet>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      <meta property="og:title" content={full} />
      {description && <meta property="og:description" content={description} />}
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>
  );
}
