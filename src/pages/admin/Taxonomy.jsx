import CrudPage, { Yes } from '../../components/admin/CrudPage.jsx';
import { slugify } from '../../components/admin/CrudPage.jsx';
import { useAdminList } from '../../hooks/useAdmin.js';
import { adminCreate, adminDelete } from '../../lib/adminApi.js';
import { useState } from 'react';

const fields = [
  { key: 'name', label: 'Name', required: true },
  { key: 'slug', label: 'Slug (auto from name if empty)' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'cover_image', label: 'Cover image', type: 'image', bucket: 'site-media' },
  { key: 'sort_order', label: 'Order (lower first)', type: 'number' },
  { key: 'published', label: 'Published', type: 'checkbox' },
];
const cols = [
  { key: 'name', label: 'Name' }, { key: 'slug', label: 'Slug' },
  { key: 'sort_order', label: 'Order' }, { key: 'published', label: 'Live', render: Yes },
];
const fix = (p) => ({ ...p, slug: p.slug || slugify(p.name), sort_order: p.sort_order ?? 0 });

// Which products are in a collection (many-to-many).
function CollectionProducts() {
  const { data: cols2 = [] } = useAdminList('collections', { order: 'sort_order', asc: true });
  const { data: products = [] } = useAdminList('products', { order: 'name', asc: true });
  const { data: links = [] } = useAdminList('collection_products');
  const [sel, setSel] = useState('');
  const id = sel || cols2[0]?.id;
  const inCol = new Set(links.filter((l) => l.collection_id === id).map((l) => l.product_id));
  const toggle = async (p) => {
    if (inCol.has(p.id)) await adminDelete('collection_products', links.find((l) => l.collection_id === id && l.product_id === p.id).id, { silent: true });
    else await adminCreate('collection_products', { collection_id: id, product_id: p.id }, { silent: true });
  };
  if (!cols2.length) return null;
  return (
    <section className="mt-12 rounded-card bg-white p-6">
      <h2 className="font-extrabold uppercase">Products in collection</h2>
      <select className="field mt-3 max-w-xs" value={id} onChange={(e) => setSel(e.target.value)}>{cols2.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {products.map((p) => <li key={p.id}><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inCol.has(p.id)} onChange={() => toggle(p)} /> {p.name}</label></li>)}
      </ul>
    </section>
  );
}

export default function Taxonomy() {
  return (
    <div className="space-y-14">
      <CrudPage title="Categories" table="categories" columns={cols} fields={fields} defaults={{ published: true, sort_order: 0 }} order="sort_order" asc transform={fix} />
      <CrudPage title="Collections" table="collections" columns={cols} fields={fields} defaults={{ published: true, sort_order: 0 }} order="sort_order" asc transform={fix} />
      <CollectionProducts />
    </div>
  );
}
