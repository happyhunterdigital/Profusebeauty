import React, { useState } from 'react';
import { CreditCard, Database, Globe, Save, ShieldCheck, Store, Truck, Users } from 'lucide-react';
import { useDocument, saveDocument } from '../../lib/cms/hooks';
import { DEFAULT_SETTINGS, type CmsSettings } from '../../lib/cms/types';
import { Badge, Btn, Card, Field, Input, SectionTitle, Spinner, Toggle } from './ui';

export default function SettingsModule() {
  const { item: settings, loading } = useDocument<CmsSettings>('cms_settings', 'store');
  const [form, setForm] = useState<Partial<CmsSettings>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const merged = { ...DEFAULT_SETTINGS, ...(settings || {}), ...form };

  const set = (patch: Partial<CmsSettings>) => {
    setForm((current) => ({ ...current, ...patch }));
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    try {
      await saveDocument('cms_settings', 'store', form as Record<string, unknown>);
      setForm({});
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      console.error(err);
      alert('Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading settings…" />;

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Settings"
        subtitle="Store identity, commerce defaults, Google connections and team access."
        action={
          <Btn onClick={save} disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? 'Saving…' : saved ? 'Saved' : 'Save settings'}
          </Btn>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Store className="h-4 w-4 text-[#D4AF37]" /> Store profile</h3>
          <div className="mt-4 space-y-4">
            <Field label="Store name">
              <Input value={merged.storeName} onChange={(e) => set({ storeName: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Currency">
                <Input value={merged.currency} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} />
              </Field>
              <Field label="Support email">
                <Input value={merged.supportEmail || ''} onChange={(e) => set({ supportEmail: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Phone">
                <Input value={merged.phone || ''} onChange={(e) => set({ phone: e.target.value })} />
              </Field>
              <Field label="Location">
                <Input value={merged.address || ''} onChange={(e) => set({ address: e.target.value })} />
              </Field>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Truck className="h-4 w-4 text-[#D4AF37]" /> Commerce</h3>
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="VAT rate (%)">
                <Input type="number" value={merged.vatPercent} onChange={(e) => set({ vatPercent: Number(e.target.value) })} />
              </Field>
              <Field label="Free shipping over (R)">
                <Input type="number" value={merged.freeShippingThreshold} onChange={(e) => set({ freeShippingThreshold: Number(e.target.value) })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Affiliate commission (%)">
                <Input type="number" value={merged.affiliateCommissionRate ?? 10} onChange={(e) => set({ affiliateCommissionRate: Number(e.target.value) })} />
              </Field>
              <Field label="Affiliate cookie (days)">
                <Input type="number" value={merged.affiliateCookieDays ?? 30} onChange={(e) => set({ affiliateCookieDays: Number(e.target.value) })} />
              </Field>
            </div>
            <Toggle
              label="Storefront analytics"
              description="First-party page view and conversion tracking."
              checked={Boolean(merged.analyticsEnabled)}
              onChange={(next) => set({ analyticsEnabled: next })}
            />
            <Toggle
              label="Merchant feed"
              description="Expose the Google Shopping product feed."
              checked={Boolean(merged.merchantFeedEnabled)}
              onChange={(next) => set({ merchantFeedEnabled: next })}
            />
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Globe className="h-4 w-4 text-[#D4AF37]" /> Google integrations</h3>
          <div className="mt-4 space-y-4">
            <Field label="Merchant Center ID">
              <Input value={merged.googleMerchantId || ''} onChange={(e) => set({ googleMerchantId: e.target.value })} />
            </Field>
            <Field label="Google Place ID" hint="Used by the reviews sync (Places API).">
              <Input value={merged.googleBusinessProfileId || ''} onChange={(e) => set({ googleBusinessProfileId: e.target.value })} placeholder="ChIJ…" />
            </Field>
            <Field label="Site verification token">
              <Input value={merged.googleSiteVerification || ''} onChange={(e) => set({ googleSiteVerification: e.target.value })} />
            </Field>
            <div className="rounded border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600">
              Merchant feed: <code className="break-all">/googleMerchantFeed</code> cloud function
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-[#D4AF37]" /> Access & security</h3>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-zinc-600">
            <div className="flex items-start gap-2 rounded border border-zinc-200 bg-zinc-50 p-3">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              <div>
                <div className="font-semibold text-zinc-800">Admin access uses Firebase custom claims</div>
                Grant access with the Firebase Admin SDK:
                <pre className="mt-2 overflow-x-auto rounded bg-zinc-900 p-2 text-[10px] text-zinc-100">
{`admin.auth().setCustomUserClaims(uid, { admin: true })`}
                </pre>
                The CMS signs in with Firebase Auth and checks the <code>admin</code> claim before loading.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded border border-zinc-200 bg-zinc-50 p-3">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              <div>
                <div className="font-semibold text-zinc-800">Headless data layer</div>
                Every module writes to Firestore collections (<code>pages</code>, <code>popups</code>, <code>testimonials</code>, <code>combo_offers</code>, …). The public site reads the same data through the Firebase SDK.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded border border-zinc-200 bg-zinc-50 p-3">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              <div>
                <div className="font-semibold text-zinc-800">Payments</div>
                PayFast credentials live in Firebase Secret Manager, never in the CMS or source code.
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex items-center gap-2 text-xs text-zinc-500">
        <Badge tone="gold">Firestore</Badge>
        Settings document: <code>cms_settings/store</code>
      </div>
    </div>
  );
}
