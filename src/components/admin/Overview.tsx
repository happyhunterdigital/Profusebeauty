import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  BadgeDollarSign,
  CircleAlert,
  Gift,
  Images,
  Layers,
  MessageSquareQuote,
  Package,
  ShoppingCart,
  Star,
  Users,
} from 'lucide-react';
import { useCollection } from '../../lib/cms/hooks';
import { formatZAR } from '../../lib/cms/pricing';
import { Card, SectionTitle, Stat, StatusPill, Table, Spinner, Badge, Btn } from './ui';

interface OrderLike {
  id: string;
  total?: number;
  amount?: number;
  customerEmail?: string;
  status?: string;
  createdAt?: string;
  date?: string;
}

function orderTotal(order: OrderLike): number {
  const value = Number(order.total ?? order.amount ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function orderDate(order: OrderLike): Date | null {
  const raw = order.createdAt || order.date;
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export default function OverviewPanel({ onNavigate }: { onNavigate?: (id: string) => void }) {
  const { items: orders, loading: ordersLoading } = useCollection<OrderLike>('orders');
  const { items: products, loading: productsLoading } = useCollection<{ id: string; name?: string; price?: number; inStock?: boolean; status?: string }>('products');
  const { items: testimonials, loading: testimonialsLoading } = useCollection<{ id: string; rating?: number; status?: string }>('testimonials');
  const { items: affiliates } = useCollection<{ id: string; status?: string; owing?: number }>('affiliates');
  const { items: giveaways } = useCollection<{ id: string; status?: string; entries?: number }>('giveaways');
  const { items: media } = useCollection<{ id: string; url?: string }>('media');

  const stats = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + orderTotal(order), 0);
    const paidOrders = orders.filter((order) => (order.status || '').toLowerCase() !== 'cancelled');
    const averageOrder = paidOrders.length ? revenue / paidOrders.length : 0;
    const published = products.filter((product) => (product.status ?? 'published') === 'published');
    const outOfStock = products.filter((product) => product.inStock === false);
    const ratings = testimonials.filter((t) => (t.rating || 0) > 0);
    const averageRating = ratings.length
      ? ratings.reduce((sum, t) => sum + (t.rating || 0), 0) / ratings.length
      : 0;
    const liveGiveaways = giveaways.filter((g) => g.status === 'live');
    const pendingAffiliates = affiliates.filter((a) => a.status === 'pending');

    return {
      revenue,
      orders: orders.length,
      averageOrder,
      products: products.length,
      published: published.length,
      outOfStock,
      averageRating,
      testimonials: testimonials.length,
      pendingTestimonials: testimonials.filter((t) => (t.status || 'draft') !== 'published').length,
      media: media.length,
      liveGiveaways,
      pendingAffiliates,
    };
  }, [orders, products, testimonials, affiliates, giveaways, media]);

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => (orderDate(b)?.getTime() || 0) - (orderDate(a)?.getTime() || 0))
        .slice(0, 6),
    [orders],
  );

  const daily = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (13 - index));
      return { label: date.toLocaleDateString('en-ZA', { day: '2-digit' }), key: date.toDateString(), value: 0 };
    });
    const index = new Map(days.map((day) => [day.key, day]));
    orders.forEach((order) => {
      const date = orderDate(order);
      if (!date) return;
      date.setHours(0, 0, 0, 0);
      const bucket = index.get(date.toDateString());
      if (bucket) bucket.value += orderTotal(order);
    });
    return days;
  }, [orders]);

  const maxDaily = Math.max(1, ...daily.map((day) => day.value));
  const loading = ordersLoading || productsLoading || testimonialsLoading;

  if (loading) return <Spinner label="Reading store data…" />;

  return (
    <div className="space-y-8">
      <SectionTitle
        title="Store at a glance"
        subtitle="Live figures from Firestore across catalog, orders, content and growth."
        action={
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => onNavigate?.('analytics')}>
              <ArrowUpRight className="h-4 w-4" /> Full analytics
            </Btn>
            <Btn onClick={() => onNavigate?.('products')}>
              <Package className="h-4 w-4" /> Manage catalogue
            </Btn>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Gross revenue" value={formatZAR(stats.revenue)} hint="all recorded orders" icon={<BadgeDollarSign className="h-4 w-4" />} />
        <Stat label="Orders" value={stats.orders} hint={`avg ${formatZAR(stats.averageOrder)}`} icon={<ShoppingCart className="h-4 w-4" />} />
        <Stat label="Products" value={stats.products} hint={`${stats.published} published`} icon={<Package className="h-4 w-4" />} />
        <Stat
          label="Rating"
          value={stats.averageRating ? stats.averageRating.toFixed(1) : '—'}
          hint={`${stats.testimonials} testimonials`}
          icon={<Star className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold">Revenue · last 14 days</h3>
              <p className="text-xs text-zinc-500">Sum of order totals per day</p>
            </div>
            <Badge tone="gold">{formatZAR(daily.reduce((s, d) => s + d.value, 0))}</Badge>
          </div>
          <div className="flex h-48 items-end gap-1.5 px-5 py-5">
            {daily.map((day) => (
              <div key={day.key} className="group flex flex-1 flex-col items-center justify-end gap-1">
                <div className="invisible text-[9px] font-semibold text-zinc-600 group-hover:visible">
                  {day.value ? formatZAR(day.value) : ''}
                </div>
                <div
                  className="w-full rounded-t bg-gradient-to-t from-[#D4AF37] to-[#f0dc9a] transition-all group-hover:opacity-80"
                  style={{ height: `${Math.max(3, (day.value / maxDaily) * 100)}%` }}
                  title={`${day.label}: ${formatZAR(day.value)}`}
                />
                <span className="text-[9px] text-zinc-400">{day.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="border-b border-zinc-100 px-5 py-4">
            <h3 className="text-sm font-semibold">Needs attention</h3>
            <p className="text-xs text-zinc-500">Operational queues waiting on you</p>
          </div>
          <div className="divide-y divide-zinc-100">
            <AttentionRow
              icon={<CircleAlert className="h-4 w-4" />}
              label="Out of stock products"
              count={stats.outOfStock.length}
              onClick={() => onNavigate?.('products')}
            />
            <AttentionRow
              icon={<MessageSquareQuote className="h-4 w-4" />}
              label="Testimonials awaiting approval"
              count={stats.pendingTestimonials}
              onClick={() => onNavigate?.('testimonials')}
            />
            <AttentionRow
              icon={<Users className="h-4 w-4" />}
              label="Affiliate applications"
              count={stats.pendingAffiliates.length}
              onClick={() => onNavigate?.('affiliates')}
            />
            <AttentionRow
              icon={<Gift className="h-4 w-4" />}
              label="Live giveaways"
              count={stats.liveGiveaways.length}
              onClick={() => onNavigate?.('giveaways')}
            />
            <AttentionRow
              icon={<Images className="h-4 w-4" />}
              label="Media assets"
              count={stats.media}
              onClick={() => onNavigate?.('media')}
            />
            <AttentionRow
              icon={<Layers className="h-4 w-4" />}
              label="Combo offers"
              count={undefined}
              onClick={() => onNavigate?.('combos')}
            />
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold">Recent orders</h3>
            <p className="text-xs text-zinc-500">Latest transactions captured by checkout</p>
          </div>
          <Btn variant="ghost" onClick={() => onNavigate?.('orders')}>
            View all
          </Btn>
        </div>
        {recentOrders.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-zinc-500">
            No orders yet. Orders created by the PayFast checkout will appear here.
          </div>
        ) : (
          <Table head={['Customer', 'Date', 'Total', 'Status']}>
            {recentOrders.map((order) => {
              const date = orderDate(order);
              return (
                <tr key={order.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium">{order.customerEmail || 'Guest checkout'}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {date ? date.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatZAR(orderTotal(order))}</td>
                  <td className="px-4 py-3"><StatusPill status={order.status || 'processing'} /></td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </div>
  );
}

function AttentionRow({
  icon,
  label,
  count,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-between px-5 py-3 text-left hover:bg-zinc-50"
    >
      <span className="flex items-center gap-2.5 text-xs font-medium text-zinc-700">
        <span className="text-[#D4AF37]">{icon}</span>
        {label}
      </span>
      <span className="flex items-center gap-2">
        {typeof count === 'number' && (
          <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600">{count}</span>
        )}
        <ArrowUpRight className="h-3.5 w-3.5 text-zinc-300" />
      </span>
    </button>
  );
}
