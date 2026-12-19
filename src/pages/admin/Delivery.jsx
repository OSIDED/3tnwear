import CrudPage, { Yes } from '../../components/admin/CrudPage.jsx';

export default function Delivery() {
  return (
    <CrudPage
      title="Delivery zones" table="delivery_zones" order="region" asc
      hint="Fees are looked up by region (and town, if a town row exists). Set 'free over' for a free-delivery threshold. Mark a row as Pickup for collection points."
      columns={[
        { key: 'region', label: 'Region' }, { key: 'town', label: 'Town' },
        { key: 'fee', label: 'Fee (GHS)' }, { key: 'free_over', label: 'Free over' },
        { key: 'is_pickup', label: 'Pickup', render: Yes }, { key: 'active', label: 'Active', render: Yes },
      ]}
      fields={[
        { key: 'region', label: 'Region / pickup name', required: true },
        { key: 'town', label: 'Town (optional)' },
        { key: 'fee', label: 'Fee (GHS)', type: 'number', required: true },
        { key: 'free_over', label: 'Free delivery over (GHS)', type: 'number' },
        { key: 'is_pickup', label: 'This is a pickup location', type: 'checkbox' },
        { key: 'pickup_address', label: 'Pickup address' },
        { key: 'active', label: 'Active', type: 'checkbox' },
      ]}
      defaults={{ fee: 0, active: true, is_pickup: false }}
    />
  );
}
