import React, { useMemo, useState } from 'react';
import { GripVertical, Pencil, Plus, Search, Trash2, Users, PackageSearch } from 'lucide-react';
import { Reorder } from 'framer-motion';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import { formatZAR } from '../../lib/cms/pricing';
import type { Product } from '../../types';
import ProductEditor from '../editors/ProductEditor';
import {
  Btn,
  Card,
  EmptyState,
  IconBtn,
  Input,
  Modal,
  SectionTitle,
  Select,
  Spinner,
  Stat,
  StatusPill,
  Table,
} from './ui';

interface OrderLike {
  id: string;
  total?: number;
  amount?: number;
  customerEmail?: string;
  customerName?: string;
  status?: string;
  createdAt?: string;
  date?: string;
  items?: { name?: string; qty?: number; price?: number }[];
}

function orderTotal(order: OrderLike): number {
  const value = Number(order.total ?? order.amount ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function orderDateValue(order: OrderLike): number {
  const raw = order.createdAt || order.date;
  const date = raw ? new Date(raw).getTime() : 0;
  return Number.isFinite(date) ? date : 0;
}

export default function CatalogModule({ view }: { view: 'products' | 'orders' | 'customers' }) {
  if (view === 'products') return <ProductsPanel />;
  if (view === 'orders') return <OrdersPanel />;
  return <CustomersPanel />;
}

// ─── Products ────────────────────────────────────────────────────────────────

function ProductsPanel() {
  const { items: products, loading, error } = useCollection<Product>('products', 'sortOrder', 'asc');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);
  const [list, setList] = useState<Product[] | null>(null);

  const rows = list ?? products;
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((product) =>
      [product.name, product.category, product.slug].some((value) => (value || '').toLowerCase().includes(term)),
    );
  }, [rows, search]);

  const persistOrder = async (next: Product[]) => {
    setList(next);
    await Promise.all(next.map((product, index) => saveDocument('products', product.id, { sortOrder: index })));
  };

  const handleSave = async (data: Partial<Product>) => {
    setSaving(true);
    try {
      if (data.id) {
        await saveDocument('products', data.id, data as Record<string, unknown>);
      } else {
        await createDocument('products', { ...data, sortOrder: rows.length, status: data.status || 'published' });
      }
      setEditorOpen(false);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the product. Check your admin permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    try {
      await removeDocument('products', product.id);
    } catch {
      alert('Could not delete the product.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Products"
        subtitle="Drag to reorder the shop grid. Edit pricing, shades, media and SEO in one place."
        action={
          <Btn
            onClick={() => {
              setEditing({ name: '', category: '', price: 0, desc: '', swatches: [], image: '' });
              setEditorOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add product
          </Btn>
        }
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card>
          <EmptyState title="Products could not be loaded" message={error} />
        </Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products…"
                className="pl-9"
              />
            </div>
            <span className="text-xs text-zinc-500">{filtered.length} of {rows.length}</span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-10 w-10" />}
              title="No products found"
              message="Add your first product or adjust the search."
            />
          ) : (
            <Reorder.Group axis="y" values={filtered} onReorder={persistOrder} className="divide-y divide-zinc-100">
              {filtered.map((product) => (
                <Reorder.Item
                  key={product.id}
                  value={product}
                  className="flex cursor-grab items-center gap-3 bg-white px-4 py-3 hover:bg-zinc-50 active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4 shrink-0 text-zinc-300" />
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-zinc-200 bg-zinc-100">
                    {product.image ? (
                      <img src={product.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[9px] text-zinc-400">No image</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-zinc-900">{product.name}</div>
                    <div className="truncate text-xs text-zinc-500">
                      {product.category} · {formatZAR(product.price)} · {product.swatches?.length || 0} shades
                    </div>
                  </div>
                  <div className="hidden items-center gap-2 sm:flex">
                    {product.inStock === false ? <StatusPill status="disabled" /> : <StatusPill status={product.status || 'published'} />}
                  </div>
                  <div className="flex shrink-0">
                    <IconBtn
                      title="Edit"
                      tone="gold"
                      onClick={() => {
                        setEditing(product);
                        setEditorOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn title="Delete" tone="danger" onClick={() => handleDelete(product)}>
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )}
        </Card>
      )}

      {editorOpen && editing && (
        <ProductEditor
          product={editing}
          saving={saving}
          onClose={() => {
            setEditorOpen(false);
            setEditing(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

// ─── Orders ──────────────────────────────────────────────────────────────────

const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

function OrdersPanel() {
  const { items: orders, loading, error } = useCollection<OrderLike>('orders', 'createdAt', 'desc');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<OrderLike | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => orderDateValue(b) - orderDateValue(a))
      .filter((order) => {
        const matchesStatus =
          statusFilter === 'all' || (order.status || 'processing').toLowerCase() === statusFilter;
        const matchesTerm =
          !term ||
          [order.customerEmail, order.customerName, order.id].some((value) =>
            (value || '').toLowerCase().includes(term),
          );
        return matchesStatus && matchesTerm;
      });
  }, [orders, search, statusFilter]);

  const revenue = orders.reduce((sum, order) => sum + orderTotal(order), 0);

  const updateStatus = async (order: OrderLike, status: string) => {
    await saveDocument('orders', order.id, { status });
    if (selected?.id === order.id) setSelected({ ...order, status });
  };

  if (loading) return <Spinner label="Loading orders…" />;

  return (
    <div className="space-y-6">
      <SectionTitle title="Orders" subtitle="Fulfilment queue synced from PayFast checkouts." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Orders" value={orders.length} />
        <Stat label="Revenue" value={formatZAR(revenue)} />
        <Stat
          label="Awaiting fulfilment"
          value={orders.filter((o) => ['processing', 'paid', ''].includes((o.status || 'processing').toLowerCase())).length}
        />
      </div>

      {error ? (
        <Card><EmptyState title="Orders could not be loaded" message={error} /></Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center gap-3 border-b border-zinc-100 px-4 py-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer or order…" className="pl-9" />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-auto">
              <option value="all">All statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status.toLowerCase()}>{status}</option>
              ))}
            </Select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No orders match" message="Try a different search or status filter." />
          ) : (
            <Table head={['Order', 'Customer', 'Date', 'Total', 'Status', '']}>
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">#{order.id.slice(0, 8)}</td>
                  <td className="px-4 py-3 font-medium">{order.customerEmail || order.customerName || 'Guest'}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {orderDateValue(order) ? new Date(orderDateValue(order)).toLocaleDateString('en-ZA') : '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatZAR(orderTotal(order))}</td>
                  <td className="px-4 py-3">
                    <Select
                      value={order.status || 'Processing'}
                      onChange={(e) => updateStatus(order, e.target.value)}
                      className="w-auto py-1 text-xs"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </Select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Btn variant="ghost" onClick={() => setSelected(order)}>Details</Btn>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Order #${selected.id.slice(0, 8)}` : 'Order'}
        subtitle={selected?.customerEmail}
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-zinc-500">Total</div>
                <div className="text-lg font-semibold">{formatZAR(orderTotal(selected))}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-zinc-500">Placed</div>
                <div className="font-medium">
                  {orderDateValue(selected) ? new Date(orderDateValue(selected)).toLocaleString('en-ZA') : '—'}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 text-[10px] uppercase tracking-widest text-zinc-500">Items</div>
              {selected.items?.length ? (
                <div className="divide-y divide-zinc-100 rounded border border-zinc-200">
                  {selected.items.map((item, index) => (
                    <div key={index} className="flex items-center justify-between px-3 py-2 text-sm">
                      <span>{item.name || 'Item'} × {item.qty || 1}</span>
                      <span className="font-medium">{formatZAR(Number(item.price || 0) * Number(item.qty || 1))}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">Line items were not stored on this order document.</p>
              )}
            </div>

            <div>
              <div className="mb-2 text-[10px] uppercase tracking-widest text-zinc-500">Update status</div>
              <div className="flex flex-wrap gap-2">
                {ORDER_STATUSES.map((status) => (
                  <Btn
                    key={status}
                    variant={(selected.status || 'Processing') === status ? 'dark' : 'outline'}
                    onClick={() => updateStatus(selected, status)}
                  >
                    {status}
                  </Btn>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── Customers ───────────────────────────────────────────────────────────────

function CustomersPanel() {
  const { items: orders, loading, error } = useCollection<OrderLike>('orders');
  const [search, setSearch] = useState('');

  const customers = useMemo(() => {
    const map = new Map<string, { email: string; name?: string; orders: number; spent: number; last: number }>();
    orders.forEach((order) => {
      const email = (order.customerEmail || 'guest@checkout').toLowerCase();
      const entry = map.get(email) || { email, name: order.customerName, orders: 0, spent: 0, last: 0 };
      entry.orders += 1;
      entry.spent += orderTotal(order);
      entry.last = Math.max(entry.last, orderDateValue(order));
      if (order.customerName) entry.name = order.customerName;
      map.set(email, entry);
    });
    return [...map.values()]
      .filter((customer) =>
        !search.trim() ||
        `${customer.email} ${customer.name || ''}`.toLowerCase().includes(search.trim().toLowerCase()),
      )
      .sort((a, b) => b.spent - a.spent);
  }, [orders, search]);

  if (loading) return <Spinner label="Loading customers…" />;

  return (
    <div className="space-y-6">
      <SectionTitle title="Customers" subtitle="Derived from order history: lifetime spend, order count and recency." />
      {error ? (
        <Card><EmptyState title="Customers could not be loaded" message={error} /></Card>
      ) : (
        <Card>
          <div className="border-b border-zinc-100 px-4 py-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customers…" className="pl-9" />
            </div>
          </div>
          {customers.length === 0 ? (
            <EmptyState icon={<Users className="h-10 w-10" />} title="No customers yet" message="Customers appear as soon as orders are recorded." />
          ) : (
            <Table head={['Customer', 'Orders', 'Lifetime value', 'Last order']}>
              {customers.map((customer) => (
                <tr key={customer.email} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{customer.name || customer.email}</div>
                    {customer.name && <div className="text-xs text-zinc-500">{customer.email}</div>}
                  </td>
                  <td className="px-4 py-3">{customer.orders}</td>
                  <td className="px-4 py-3 font-semibold">{formatZAR(customer.spent)}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {customer.last ? new Date(customer.last).toLocaleDateString('en-ZA') : '—'}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}
    </div>
  );
}
