import React, { useMemo, useState } from 'react';
import {
  BadgePercent,
  Copy,
  Globe,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useCollection, useDocument, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import { DEFAULT_SETTINGS, type CmsSettings, type Coupon } from '../../lib/cms/types';
import { formatZAR } from '../../lib/cms/pricing';
import {
  Badge,
  Btn,
  Card,
  EmptyState,
  Field,
  IconBtn,
  Input,
  Modal,
  SectionTitle,
  Select,
  Spinner,
  Stat,
  StatusPill,
  Table,
  Tabs,
  Textarea,
  Toggle,
} from './ui';

const emptyCoupon = (): Partial<Coupon> => ({
  code: '',
  type: 'percent',
  value: 10,
  status: 'active',
  usageLimit: 0,
  used: 0,
  minSpend: 0,
  description: '',
});

export default function MarketingModule() {
  const [tab, setTab] = useState('overview');
  const { items: coupons } = useCollection<Coupon>('coupons', 'createdAt', 'desc');
  const { items: orders } = useCollection<{ id: string; total?: number; amount?: number; couponCode?: string; status?: string }>('orders');
  const { item: settings } = useDocument<CmsSettings>('cms_settings', 'store');

  const activeCoupons = coupons.filter((coupon) => coupon.status === 'active');
  const redeemed = coupons.reduce((sum, coupon) => sum + (coupon.used || 0), 0);
  const discountedRevenue = orders
    .filter((order) => order.couponCode)
    .reduce((sum, order) => sum + Number(order.total ?? order.amount ?? 0), 0);

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Marketing"
        subtitle="Coupons, Google Shopping and Business Profile in one command centre."
      />
      <Tabs
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'coupons', label: 'Coupons', count: coupons.length },
          { id: 'google', label: 'Google' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Stat label="Active coupons" value={activeCoupons.length} icon={<BadgePercent className="h-4 w-4" />} />
            <Stat label="Redemptions" value={redeemed} />
            <Stat label="Orders with coupon" value={orders.filter((order) => order.couponCode).length} />
            <Stat label="Discounted revenue" value={formatZAR(discountedRevenue)} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><Megaphone className="h-4 w-4 text-[#D4AF37]" /> Active campaigns</h3>
              <ul className="mt-3 space-y-2 text-sm text-zinc-600">
                <li className="flex items-center justify-between border-b border-zinc-100 pb-2">
                  <span>BOGO offers</span><Badge tone="green">running</Badge>
                </li>
                <li className="flex items-center justify-between border-b border-zinc-100 pb-2">
                  <span>Combo bundles</span><Badge tone="gold">always on</Badge>
                </li>
                <li className="flex items-center justify-between">
                  <span>Affiliate program</span><Badge tone="blue">active</Badge>
                </li>
              </ul>
            </Card>
            <Card className="p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><Globe className="h-4 w-4 text-[#D4AF37]" /> Google surface</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                Products are published to Google Shopping through the Merchant feed. Business Profile reviews sync into the
                testimonials module.
              </p>
              <div className="mt-3 flex gap-2">
                <Btn variant="outline" onClick={() => setTab('google')}>Open Google settings</Btn>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'coupons' && <CouponsPanel coupons={coupons} />}
      {tab === 'google' && <GooglePanel settings={settings} />}
    </div>
  );
}

function CouponsPanel({ coupons }: { coupons: Coupon[] }) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Coupon> | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return coupons;
    return coupons.filter((coupon) =>
      [coupon.code, coupon.type, coupon.description, coupon.status].some((value) =>
        (value || '').toLowerCase().includes(term),
      ),
    );
  }, [coupons, search]);

  const save = async () => {
    if (!editing?.code?.trim()) {
      alert('A coupon needs a code.');
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...editing,
        code: editing.code.trim().toUpperCase(),
        value: Number(editing.value) || 0,
        used: Number(editing.used) || 0,
        usageLimit: Number(editing.usageLimit) || 0,
        minSpend: Number(editing.minSpend) || 0,
      };
      if (editing.id) await saveDocument('coupons', editing.id, data as Record<string, unknown>);
      else await createDocument('coupons', data as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the coupon.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search coupons…" className="pl-9" />
        </div>
        <Btn onClick={() => setEditing(emptyCoupon())}><Plus className="h-4 w-4" /> Create coupon</Btn>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BadgePercent className="h-10 w-10" />}
          title="No coupons"
          message="Create a percentage, fixed amount, BOGO or free-shipping code."
          action={<Btn onClick={() => setEditing(emptyCoupon())}><Plus className="h-4 w-4" /> Create coupon</Btn>}
        />
      ) : (
        <Table head={['Code', 'Type', 'Value', 'Used', 'Min spend', 'Status', '']}>
          {filtered.map((coupon) => (
            <tr key={coupon.id} className="hover:bg-zinc-50">
              <td className="px-4 py-3 font-mono text-xs font-bold">{coupon.code}</td>
              <td className="px-4 py-3 capitalize">{coupon.type.replace('-', ' ')}</td>
              <td className="px-4 py-3">{coupon.type === 'percent' ? `${coupon.value}%` : coupon.type === 'fixed' ? formatZAR(coupon.value) : 'Bundle'}</td>
              <td className="px-4 py-3 text-xs text-zinc-500">
                {coupon.used || 0}{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
              </td>
              <td className="px-4 py-3 text-xs text-zinc-500">{coupon.minSpend ? formatZAR(coupon.minSpend) : '—'}</td>
              <td className="px-4 py-3"><StatusPill status={coupon.status} /></td>
              <td className="px-4 py-3 text-right">
                <IconBtn tone="gold" title="Edit" onClick={() => setEditing(coupon)}><Pencil className="h-4 w-4" /></IconBtn>
                <IconBtn title="Delete" tone="danger" onClick={async () => {
                  if (window.confirm(`Delete coupon ${coupon.code}?`)) await removeDocument('coupons', coupon.id);
                }}>
                  <Trash2 className="h-4 w-4" />
                </IconBtn>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit coupon' : 'Create coupon'}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save coupon'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Code">
                <Input value={editing.code || ''} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} placeholder="PROFUSE10" />
              </Field>
              <Field label="Status">
                <Select value={editing.status || 'active'} onChange={(e) => setEditing({ ...editing, status: e.target.value as Coupon['status'] })}>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="disabled">Disabled</option>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Type">
                <Select value={editing.type || 'percent'} onChange={(e) => setEditing({ ...editing, type: e.target.value as Coupon['type'] })}>
                  <option value="percent">Percent</option>
                  <option value="fixed">Fixed amount</option>
                  <option value="bogo">BOGO</option>
                  <option value="free-shipping">Free shipping</option>
                </Select>
              </Field>
              <Field label={editing.type === 'percent' ? 'Percent off' : 'Amount (R)'}>
                <Input type="number" min={0} value={editing.value ?? 0} onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })} />
              </Field>
              <Field label="Min spend (R)">
                <Input type="number" min={0} value={editing.minSpend ?? 0} onChange={(e) => setEditing({ ...editing, minSpend: Number(e.target.value) })} />
              </Field>
              <Field label="Usage limit" hint="0 = unlimited">
                <Input type="number" min={0} value={editing.usageLimit ?? 0} onChange={(e) => setEditing({ ...editing, usageLimit: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Expiry date">
              <Input type="date" value={editing.expiresAt || ''} onChange={(e) => setEditing({ ...editing, expiresAt: e.target.value })} />
            </Field>
            <Field label="Internal note">
              <Textarea rows={2} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </Field>
            <p className="text-xs text-zinc-500">
              Codes are read by the storefront discount engine. Keep the code uppercase and unique.
            </p>
          </div>
        )}
      </Modal>
    </Card>
  );
}

function GooglePanel({ settings }: { settings: CmsSettings | null }) {
  const [form, setForm] = useState<Partial<CmsSettings>>({});
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const merged = { ...DEFAULT_SETTINGS, ...(settings || {}), ...form };

  const feedUrl = 'https://us-central1-profusebeauty-682fb.cloudfunctions.net/googleMerchantFeed';

  const save = async () => {
    setSaving(true);
    try {
      await saveDocument('cms_settings', 'store', form as Record<string, unknown>);
      setForm({});
    } catch (err) {
      console.error(err);
      alert('Could not save Google settings.');
    } finally {
      setSaving(false);
    }
  };

  const copyFeed = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Copy the feed URL', feedUrl);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card className="p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><ShoppingBag className="h-4 w-4 text-[#D4AF37]" /> Google Merchant Center</h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          The Merchant feed publishes your product catalogue to Google Shopping.
        </p>
        <div className="mt-4 space-y-4">
          <Field label="Merchant ID">
            <Input
              value={merged.googleMerchantId || ''}
              onChange={(e) => setForm({ ...form, googleMerchantId: e.target.value })}
              placeholder="123456789"
            />
          </Field>
          <Field label="Product feed URL" hint="Submit this URL in Merchant Center → Products → Feeds.">
            <div className="flex gap-2">
              <Input readOnly value={feedUrl} />
              <Btn variant="outline" onClick={copyFeed}>{copied ? 'Copied' : <Copy className="h-4 w-4" />}</Btn>
            </div>
          </Field>
          <Toggle
            label="Merchant feed enabled"
            description="Products with a valid name, price and image are included."
            checked={Boolean(merged.merchantFeedEnabled)}
            onChange={(next) => setForm({ ...form, merchantFeedEnabled: next })}
          />
          <Toggle
            label="Automatic Google reviews sync"
            description="Pull Business Profile reviews into the testimonials module."
            checked={Boolean(merged.reviewsSyncEnabled)}
            onChange={(next) => setForm({ ...form, reviewsSyncEnabled: next })}
          />
          <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Merchant settings'}</Btn>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Globe className="h-4 w-4 text-[#D4AF37]" /> Google Business Profile</h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Connect the profile that powers Maps and Search reviews. Reviews are cached in Firestore and moderated under
          Testimonials → Google reviews.
        </p>
        <div className="mt-4 space-y-4">
          <Field label="Google Place ID" hint="Find it with the Place ID Finder in Google Maps Platform.">
            <Input
              value={merged.googleBusinessProfileId || ''}
              onChange={(e) => setForm({ ...form, googleBusinessProfileId: e.target.value })}
              placeholder="ChIJ…"
            />
          </Field>
          <Field label="Google site verification token">
            <Input
              value={merged.googleSiteVerification || ''}
              onChange={(e) => setForm({ ...form, googleSiteVerification: e.target.value })}
            />
          </Field>
          <div className="rounded border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600">
            <div className="flex items-center justify-between">
              <span>Reviews sync</span>
              <Badge tone={merged.reviewsSyncEnabled ? 'green' : 'amber'}>{merged.reviewsSyncEnabled ? 'enabled' : 'disabled'}</Badge>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span>Merchant feed</span>
              <Badge tone={merged.merchantFeedEnabled ? 'green' : 'amber'}>{merged.merchantFeedEnabled ? 'enabled' : 'disabled'}</Badge>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span>Business Profile ID</span>
              <span className="font-mono">{merged.googleBusinessProfileId || 'not set'}</span>
            </div>
          </div>
          <Btn variant="outline" onClick={() => window.open('https://business.google.com/', '_blank')}>
            <RefreshCw className="h-4 w-4" /> Open Google Business Profile
          </Btn>
        </div>
      </Card>
    </div>
  );
}
