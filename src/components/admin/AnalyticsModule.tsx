import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Download,
  Layers,
  Percent,
  ReceiptText,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useCollection, useDocument, saveDocument } from '../../lib/cms/hooks';
import type { CmsSettings, Coupon, ProductVariation } from '../../lib/cms/types';
import { formatZAR } from '../../lib/cms/pricing';
import {
  Badge,
  Btn,
  Card,
  Field,
  Input,
  SectionTitle,
  Spinner,
  Stat,
  StatusPill,
  Table,
  Tabs,
  Toggle,
} from './ui';

interface OrderLike {
  id: string;
  total?: number;
  amount?: number;
  status?: string;
  createdAt?: string;
  date?: string;
  customerEmail?: string;
  couponCode?: string;
  shipping?: number;
  tax?: number;
  items?: { name?: string; productId?: string; category?: string; qty?: number; price?: number; variation?: string }[];
}

interface ProductLike {
  id: string;
  name: string;
  category: string;
  price: number;
  inStock?: boolean;
  tones?: { name: string; hex: string }[];
}

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'products', label: 'Products' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'orders', label: 'Orders' },
  { id: 'variations', label: 'Variations' },
  { id: 'category', label: 'Category' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'taxes', label: 'Taxes' },
  { id: 'stock', label: 'Stock' },
  { id: 'settings', label: 'Settings' },
];

function total(order: OrderLike): number {
  const value = Number(order.total ?? order.amount ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function dateOf(order: OrderLike): Date | null {
  const raw = order.createdAt || order.date;
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export default function AnalyticsModule() {
  const [tab, setTab] = useState('overview');
  const { items: orders, loading } = useCollection<OrderLike>('orders');
  const { items: products } = useCollection<ProductLike>('products');
  const { items: variations } = useCollection<ProductVariation>('product_variations');
  const { items: coupons } = useCollection<Coupon>('coupons');
  const { item: settings } = useDocument<CmsSettings>('cms_settings', 'store');

  const metrics = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + total(order), 0);
    const averageOrder = orders.length ? revenue / orders.length : 0;
    const lineItems = orders.flatMap((order) =>
      (order.items || []).map((item) => ({
        ...item,
        orderId: order.id,
        orderDate: dateOf(order),
        status: order.status,
      })),
    );
    const units = lineItems.reduce((sum, item) => sum + Number(item.qty || 1), 0);

    const productRevenue = new Map<string, { name: string; units: number; revenue: number }>();
    lineItems.forEach((item) => {
      const key = item.productId || item.name || 'unknown';
      const entry = productRevenue.get(key) || { name: item.name || 'Unknown', units: 0, revenue: 0 };
      entry.units += Number(item.qty || 1);
      entry.revenue += Number(item.price || 0) * Number(item.qty || 1);
      productRevenue.set(key, entry);
    });

    const categoryRevenue = new Map<string, number>();
    lineItems.forEach((item) => {
      const category = item.category || 'Uncategorised';
      categoryRevenue.set(category, (categoryRevenue.get(category) || 0) + Number(item.price || 0) * Number(item.qty || 1));
    });

    const statusCounts = new Map<string, number>();
    orders.forEach((order) => {
      const status = (order.status || 'processing').toLowerCase();
      statusCounts.set(status, (statusCounts.get(status) || 0) + 1);
    });

    const monthly = new Map<string, { revenue: number; orders: number }>();
    orders.forEach((order) => {
      const date = dateOf(order);
      const key = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}` : 'undated';
      const entry = monthly.get(key) || { revenue: 0, orders: 0 };
      entry.revenue += total(order);
      entry.orders += 1;
      monthly.set(key, entry);
    });

    const last30 = Array.from({ length: 30 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (29 - index));
      return { key: date.toDateString(), label: date.getDate().toString(), value: 0 };
    });
    const index = new Map(last30.map((day) => [day.key, day]));
    orders.forEach((order) => {
      const date = dateOf(order);
      if (!date) return;
      date.setHours(0, 0, 0, 0);
      const bucket = index.get(date.toDateString());
      if (bucket) bucket.value += total(order);
    });

    return {
      revenue,
      averageOrder,
      units,
      lineItems,
      topProducts: [...productRevenue.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      categoryRevenue: [...categoryRevenue.entries()].sort((a, b) => b[1] - a[1]),
      statusCounts: [...statusCounts.entries()].sort((a, b) => b[1] - a[1]),
      monthly: [...monthly.entries()].sort((a, b) => a[0].localeCompare(b[0])),
      last30,
    };
  }, [orders]);

  const vatRate = settings?.vatPercent ?? 15;
  const vatIncluded = metrics.revenue - metrics.revenue / (1 + vatRate / 100);
  const max30 = Math.max(1, ...metrics.last30.map((day) => day.value));

  const exportCsv = (rows: Record<string, unknown>[], filename: string) => {
    if (!rows.length) {
      alert('Nothing to export yet.');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((row) => headers.map((header) => JSON.stringify(row[header] ?? '')).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Spinner label="Crunching analytics…" />;

  return (
    <div className="space-y-6">
      <SectionTitle title="Analytics" subtitle="Revenue, products, taxes and stock in one reporting surface." />
      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Revenue" value={formatZAR(metrics.revenue)} icon={<Wallet className="h-4 w-4" />} />
            <Stat label="Orders" value={orders.length} icon={<ShoppingCart className="h-4 w-4" />} />
            <Stat label="Average order" value={formatZAR(metrics.averageOrder)} icon={<TrendingUp className="h-4 w-4" />} />
            <Stat label="Units sold" value={metrics.units} icon={<Boxes className="h-4 w-4" />} />
          </div>
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Revenue · last 30 days</h3>
              <Badge tone="gold">{formatZAR(metrics.last30.reduce((s, d) => s + d.value, 0))}</Badge>
            </div>
            <div className="flex h-44 items-end gap-1">
              {metrics.last30.map((day) => (
                <div key={day.key} className="group flex flex-1 flex-col items-center justify-end" title={`${day.label}: ${formatZAR(day.value)}`}>
                  <div
                    className="w-full rounded-t bg-[#D4AF37]/80 group-hover:bg-[#D4AF37]"
                    style={{ height: `${Math.max(2, (day.value / max30) * 100)}%` }}
                  />
                  {Number(day.label) % 5 === 0 && <span className="mt-1 text-[9px] text-zinc-400">{day.label}</span>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'products' && (
        <Card>
          <PanelHead title="Product performance" subtitle="Ranked by revenue from order line items." onExport={() => exportCsv(metrics.topProducts as unknown as Record<string, unknown>[], 'product-performance.csv')} />
          {metrics.topProducts.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-zinc-500">No line-item data yet. Product performance fills in as orders include items.</div>
          ) : (
            <Table head={['Product', 'Units', 'Revenue', 'Share']}>
              {metrics.topProducts.map((product) => (
                <tr key={product.name}>
                  <td className="px-4 py-3 font-medium">{product.name}</td>
                  <td className="px-4 py-3">{product.units}</td>
                  <td className="px-4 py-3 font-semibold">{formatZAR(product.revenue)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 rounded bg-zinc-100">
                        <div className="h-full rounded bg-[#D4AF37]" style={{ width: `${metrics.revenue ? (product.revenue / metrics.revenue) * 100 : 0}%` }} />
                      </div>
                      <span className="text-xs text-zinc-500">{metrics.revenue ? ((product.revenue / metrics.revenue) * 100).toFixed(1) : 0}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      {tab === 'revenue' && (
        <Card>
          <PanelHead title="Revenue by month" subtitle={`Gross, orders and average order value. VAT estimated at ${vatRate}% inclusive.`} onExport={() => exportCsv(metrics.monthly as unknown as Record<string, unknown>[], 'revenue-monthly.csv')} />
          <Table head={['Month', 'Orders', 'Revenue', 'Average order', 'VAT (est.)']}>
            {metrics.monthly.map(([month, entry]) => (
              <tr key={month}>
                <td className="px-4 py-3 font-medium">{month}</td>
                <td className="px-4 py-3">{entry.orders}</td>
                <td className="px-4 py-3 font-semibold">{formatZAR(entry.revenue)}</td>
                <td className="px-4 py-3">{formatZAR(entry.orders ? entry.revenue / entry.orders : 0)}</td>
                <td className="px-4 py-3 text-zinc-500">{formatZAR(entry.revenue - entry.revenue / (1 + vatRate / 100))}</td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {tab === 'orders' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.statusCounts.map(([status, count]) => (
              <Stat key={status} label={status} value={count} />
            ))}
            {metrics.statusCounts.length === 0 && <Stat label="No orders" value="0" />}
          </div>
          <Card>
            <PanelHead title="Recent orders" subtitle="Latest 15 transactions." />
            <Table head={['Order', 'Customer', 'Total', 'Status']}>
              {orders.slice(0, 15).map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">#{order.id.slice(0, 8)}</td>
                  <td className="px-4 py-3">{order.customerEmail || 'Guest'}</td>
                  <td className="px-4 py-3 font-semibold">{formatZAR(total(order))}</td>
                  <td className="px-4 py-3"><StatusPill status={order.status || 'processing'} /></td>
                </tr>
              ))}
            </Table>
          </Card>
        </div>
      )}

      {tab === 'variations' && (
        <Card>
          <PanelHead title="Variations" subtitle="SKU-level stock and pricing across the catalogue." />
          <Table head={['Product', 'Variation', 'SKU', 'Price', 'Stock']}>
            {variations.map((variation) => (
              <tr key={variation.id}>
                <td className="px-4 py-3 font-medium">{variation.productName || variation.productId}</td>
                <td className="px-4 py-3">{variation.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-500">{variation.sku || '—'}</td>
                <td className="px-4 py-3">{formatZAR(variation.price)}</td>
                <td className="px-4 py-3">
                  <Badge tone={variation.stock > 5 ? 'green' : variation.stock > 0 ? 'amber' : 'red'}>{variation.stock} in stock</Badge>
                </td>
              </tr>
            ))}
            {variations.length === 0 && products.flatMap((product) => product.tones || []).map((tone) => (
              <tr key={tone.name}>
                <td className="px-4 py-3 font-medium">Shade variation</td>
                <td className="px-4 py-3 flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: tone.hex }} />{tone.name}</td>
                <td className="px-4 py-3 text-zinc-400">—</td>
                <td className="px-4 py-3 text-zinc-400">from product</td>
                <td className="px-4 py-3"><Badge>tracked on product</Badge></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {tab === 'category' && (
        <Card>
          <PanelHead title="Revenue by category" subtitle="Where the money comes from." />
          <div className="space-y-3 p-5">
            {metrics.categoryRevenue.map(([category, value]) => (
              <div key={category}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium">{category}</span>
                  <span className="text-zinc-500">{formatZAR(value)}</span>
                </div>
                <div className="h-2 rounded bg-zinc-100">
                  <div
                    className="h-full rounded bg-[#D4AF37]"
                    style={{ width: `${metrics.categoryRevenue[0]?.[1] ? (value / metrics.categoryRevenue[0][1]) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
            {metrics.categoryRevenue.length === 0 && (
              <p className="py-6 text-center text-sm text-zinc-500">
                Category revenue needs order line items with a category. It will populate automatically.
              </p>
            )}
          </div>
        </Card>
      )}

      {tab === 'coupons' && (
        <Card>
          <PanelHead title="Coupons" subtitle="Redemption and value of every discount code." />
          <Table head={['Code', 'Type', 'Value', 'Used', 'Limit', 'Status']}>
            {coupons.map((coupon) => (
              <tr key={coupon.id}>
                <td className="px-4 py-3 font-mono text-xs font-bold">{coupon.code}</td>
                <td className="px-4 py-3 capitalize">{coupon.type}</td>
                <td className="px-4 py-3">{coupon.type === 'percent' ? `${coupon.value}%` : formatZAR(coupon.value)}</td>
                <td className="px-4 py-3">{coupon.used || 0}</td>
                <td className="px-4 py-3 text-zinc-500">{coupon.usageLimit || '∞'}</td>
                <td className="px-4 py-3"><StatusPill status={coupon.status} /></td>
              </tr>
            ))}
          </Table>
          {coupons.length === 0 && <div className="px-5 py-10 text-center text-sm text-zinc-500">No coupons yet. Create them under Marketing → Coupons.</div>}
        </Card>
      )}

      {tab === 'taxes' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Percent className="h-4 w-4 text-[#D4AF37]" /> VAT</h3>
            <p className="mt-1 text-xs text-zinc-500">Prices are treated as VAT-inclusive. Rate is shared with the storefront.</p>
            <div className="mt-4 space-y-4">
              <Field label="VAT rate (%)">
                <Input
                  type="number"
                  defaultValue={vatRate}
                  onBlur={(e) => saveDocument('cms_settings', 'store', { vatPercent: Number(e.target.value) })}
                />
              </Field>
              <div className="rounded border border-zinc-200 bg-zinc-50 p-3 text-sm">
                <div className="flex justify-between"><span className="text-zinc-500">Gross revenue</span><span className="font-medium">{formatZAR(metrics.revenue)}</span></div>
                <div className="mt-1 flex justify-between"><span className="text-zinc-500">VAT portion (est.)</span><span className="font-medium">{formatZAR(vatIncluded)}</span></div>
                <div className="mt-1 flex justify-between border-t border-zinc-200 pt-1"><span className="text-zinc-500">Net revenue</span><span className="font-semibold">{formatZAR(metrics.revenue - vatIncluded)}</span></div>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><ReceiptText className="h-4 w-4 text-[#D4AF37]" /> Tax notes</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-zinc-600">
              <li>Profuse Beauty is a South African VAT-registered vendor.</li>
              <li>VAT is inclusive in displayed product prices.</li>
              <li>Export orders may be zero-rated; adjust per order before filing.</li>
              <li>Consult your accountant before submitting returns to SARS.</li>
            </ul>
          </Card>
        </div>
      )}

      {tab === 'stock' && (
        <Card>
          <PanelHead title="Stock health" subtitle="Out-of-stock products and low-stock variations." />
          <Table head={['Item', 'Type', 'Price', 'Stock state']}>
            {products
              .filter((product) => product.inStock === false)
              .map((product) => (
                <tr key={product.id}>
                  <td className="px-4 py-3 font-medium">{product.name}</td>
                  <td className="px-4 py-3"><Badge>Product</Badge></td>
                  <td className="px-4 py-3">{formatZAR(product.price)}</td>
                  <td className="px-4 py-3"><Badge tone="red">Out of stock</Badge></td>
                </tr>
              ))}
            {variations
              .filter((variation) => (variation.stock ?? 0) <= 5)
              .map((variation) => (
                <tr key={variation.id}>
                  <td className="px-4 py-3 font-medium">{variation.productName || variation.productId} · {variation.name}</td>
                  <td className="px-4 py-3"><Badge>Variation</Badge></td>
                  <td className="px-4 py-3">{formatZAR(variation.price)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={(variation.stock ?? 0) === 0 ? 'red' : 'amber'}>{variation.stock ?? 0} left</Badge>
                  </td>
                </tr>
              ))}
          </Table>
        </Card>
      )}

      {tab === 'settings' && <AnalyticsSettings settings={settings} onExportOrders={() => exportCsv(orders as unknown as Record<string, unknown>[], 'orders.csv')} />}
    </div>
  );
}

function PanelHead({
  title,
  subtitle,
  onExport,
}: {
  title: string;
  subtitle?: string;
  onExport?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
      </div>
      {onExport && (
        <Btn variant="outline" onClick={onExport}><Download className="h-4 w-4" /> Export CSV</Btn>
      )}
    </div>
  );
}

function AnalyticsSettings({ settings, onExportOrders }: { settings: CmsSettings | null; onExportOrders: () => void }) {
  const [local, setLocal] = useState<Partial<CmsSettings>>({});
  const merged = { ...settings, ...local };

  return (
    <Card className="max-w-2xl p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><BarChart3 className="h-4 w-4 text-[#D4AF37]" /> Analytics settings</h3>
      <div className="mt-4 divide-y divide-zinc-100">
        <Toggle
          label="Collect first-party analytics"
          description="Track page views and conversions without third-party cookies."
          checked={Boolean(merged.analyticsEnabled)}
          onChange={(next) => {
            setLocal({ ...local, analyticsEnabled: next });
            saveDocument('cms_settings', 'store', { analyticsEnabled: next });
          }}
        />
        <div className="flex items-center justify-between py-3">
          <div>
            <div className="text-sm font-semibold text-zinc-800">Export raw orders</div>
            <div className="text-xs text-zinc-500">Download every order document as CSV.</div>
          </div>
          <Btn variant="outline" onClick={onExportOrders}><Download className="h-4 w-4" /> Export</Btn>
        </div>
        <div className="flex items-center justify-between py-3">
          <div>
            <div className="text-sm font-semibold text-zinc-800">Currency</div>
            <div className="text-xs text-zinc-500">All reports use the store currency.</div>
          </div>
          <Badge tone="gold">{merged.currency || 'ZAR'}</Badge>
        </div>
      </div>
    </Card>
  );
}
