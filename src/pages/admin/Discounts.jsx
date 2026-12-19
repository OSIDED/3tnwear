import CrudPage, { Yes } from '../../components/admin/CrudPage.jsx';

export default function Discounts() {
  return (
    <CrudPage
      title="Promo codes" table="promo_codes" hint="Validated on the server at checkout. Customers can never see this list."
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'discount_type', label: 'Type' },
        { key: 'discount_value', label: 'Value' },
        { key: 'min_order', label: 'Min order' },
        { key: 'used_count', label: 'Used', render: (v, r) => `${v}${r.usage_limit ? ` / ${r.usage_limit}` : ''}` },
        { key: 'active', label: 'Active', render: Yes },
      ]}
      fields={[
        { key: 'code', label: 'Code (UPPERCASE)', required: true },
        { key: 'discount_type', label: 'Type', type: 'select', options: ['percentage', 'fixed'] },
        { key: 'discount_value', label: 'Value (% or GHS)', type: 'number', required: true },
        { key: 'min_order', label: 'Minimum order (GHS)', type: 'number' },
        { key: 'usage_limit', label: 'Usage limit (empty = unlimited)', type: 'number' },
        { key: 'starts_at', label: 'Starts', type: 'datetime' },
        { key: 'ends_at', label: 'Ends', type: 'datetime' },
        { key: 'active', label: 'Active', type: 'checkbox' },
      ]}
      defaults={{ discount_type: 'percentage', min_order: 0, active: true }}
      transform={(p) => ({ ...p, code: String(p.code || '').toUpperCase().trim(), min_order: p.min_order ?? 0 })}
    />
  );
}
