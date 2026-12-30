import React, { useMemo, useState } from 'react';
import { Calculator, Pause, Pencil, Play, Plus, TicketPercent, Trash2 } from 'lucide-react';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import type { BogoRule } from '../../lib/cms/types';
import { applyBogoRules, formatZAR } from '../../lib/cms/pricing';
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
  StatusPill,
} from './ui';

const emptyRule = (): Partial<BogoRule> => ({
  name: 'Buy 1 get 1 free',
  status: 'active',
  buyQty: 1,
  getQty: 1,
  reward: 'free',
  rewardPercent: 50,
  scope: 'same-product',
  productIds: [],
  maxRewards: 0,
});

export default function BogoManager() {
  const { items: rules, loading, error } = useCollection<BogoRule>('bogo_rules', 'createdAt', 'desc');
  const { items: products } = useCollection<{ id: string; name: string; price: number; category: string }>('products', 'sortOrder', 'asc');
  const [editing, setEditing] = useState<Partial<BogoRule> | null>(null);
  const [saving, setSaving] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(products.map((product) => product.category).filter(Boolean))),
    [products],
  );

  const preview = useMemo(() => {
    if (!editing) return null;
    const rule = { ...emptyRule(), ...editing, id: editing.id || 'preview' } as BogoRule;
    const pool = products.filter((product) =>
      rule.scope === 'selected'
        ? rule.productIds.includes(product.id)
        : rule.scope === 'category'
          ? product.category === rule.category
          : true,
    );
    const sample = (pool.length ? pool : [{ id: 'sample', name: 'Sample product', price: 250, category: 'Face' }]).slice(0, 3);
    // Simulate a group-sized basket, twice over.
    const lines = sample.map((product) => ({
      productId: product.id,
      price: product.price || 250,
      qty: Math.max(1, rule.buyQty + rule.getQty),
      category: product.category,
    }));
    return { ...applyBogoRules(lines, [rule]), basket: lines.reduce((sum, line) => sum + line.price * line.qty, 0) };
  }, [editing, products]);

  const save = async () => {
    if (!editing?.name?.trim()) {
      alert('Name the promotion.');
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...editing,
        buyQty: Number(editing.buyQty) || 1,
        getQty: Number(editing.getQty) || 1,
        maxRewards: Number(editing.maxRewards) || 0,
      };
      if (editing.id) await saveDocument('bogo_rules', editing.id, data as Record<string, unknown>);
      else await createDocument('bogo_rules', data as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the BOGO rule.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="BOGO offers"
        subtitle="Buy one get one free, buy two get 50% off, or any buy/get combination scoped to products or categories."
        action={<Btn onClick={() => setEditing(emptyRule())}><Plus className="h-4 w-4" /> New offer</Btn>}
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card><EmptyState title="BOGO rules could not be loaded" message={error} /></Card>
      ) : rules.length === 0 ? (
        <Card>
          <EmptyState
            icon={<TicketPercent className="h-10 w-10" />}
            title="No BOGO offers"
            message="Create your first buy-one-get-one promotion."
            action={<Btn onClick={() => setEditing(emptyRule())}><Plus className="h-4 w-4" /> New offer</Btn>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rules.map((rule) => (
            <Card key={rule.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">{rule.name}</h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      Buy {rule.buyQty} · get {rule.getQty} {rule.reward === 'free' ? 'free' : `${rule.rewardPercent || 50}% off`}
                    </p>
                  </div>
                  <StatusPill status={rule.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="gold">{rule.scope.replace('-', ' ')}</Badge>
                  {rule.category && <Badge>{rule.category}</Badge>}
                  {rule.productIds?.length > 0 && <Badge>{rule.productIds.length} products</Badge>}
                  {rule.maxRewards ? <Badge>max {rule.maxRewards}</Badge> : null}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                <span className="text-[11px] text-zinc-400">
                  {rule.startsAt || rule.endsAt ? `${rule.startsAt || '…'} → ${rule.endsAt || '…'}` : 'No date limit'}
                </span>
                <div className="flex">
                  <IconBtn
                    title={rule.status === 'active' ? 'Pause' : 'Activate'}
                    tone="gold"
                    onClick={() => saveDocument('bogo_rules', rule.id, { status: rule.status === 'active' ? 'paused' : 'active' })}
                  >
                    {rule.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </IconBtn>
                  <IconBtn title="Edit" onClick={() => setEditing(rule)}><Pencil className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Delete" tone="danger" onClick={async () => {
                    if (window.confirm('Delete this BOGO rule?')) await removeDocument('bogo_rules', rule.id);
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </IconBtn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit BOGO offer' : 'New BOGO offer'}
        size="lg"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save offer'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <Field label="Offer name">
                <Input value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Buy qty">
                  <Input type="number" min={1} value={editing.buyQty ?? 1} onChange={(e) => setEditing({ ...editing, buyQty: Number(e.target.value) })} />
                </Field>
                <Field label="Get qty">
                  <Input type="number" min={1} value={editing.getQty ?? 1} onChange={(e) => setEditing({ ...editing, getQty: Number(e.target.value) })} />
                </Field>
                <Field label="Max rewards" hint="0 = none">
                  <Input type="number" min={0} value={editing.maxRewards ?? 0} onChange={(e) => setEditing({ ...editing, maxRewards: Number(e.target.value) })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Reward">
                  <Select value={editing.reward || 'free'} onChange={(e) => setEditing({ ...editing, reward: e.target.value as BogoRule['reward'] })}>
                    <option value="free">Free item</option>
                    <option value="percent">Percent off next</option>
                  </Select>
                </Field>
                {editing.reward === 'percent' && (
                  <Field label="Reward %">
                    <Input type="number" min={0} max={100} value={editing.rewardPercent ?? 50} onChange={(e) => setEditing({ ...editing, rewardPercent: Number(e.target.value) })} />
                  </Field>
                )}
              </div>
              <Field label="Status">
                <Select value={editing.status || 'active'} onChange={(e) => setEditing({ ...editing, status: e.target.value as BogoRule['status'] })}>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Starts">
                  <Input type="date" value={(editing.startsAt || '').slice(0, 10)} onChange={(e) => setEditing({ ...editing, startsAt: e.target.value })} />
                </Field>
                <Field label="Ends">
                  <Input type="date" value={(editing.endsAt || '').slice(0, 10)} onChange={(e) => setEditing({ ...editing, endsAt: e.target.value })} />
                </Field>
              </div>
            </div>

            <div className="space-y-4">
              <Field label="Applies to">
                <Select value={editing.scope || 'same-product'} onChange={(e) => setEditing({ ...editing, scope: e.target.value as BogoRule['scope'] })}>
                  <option value="same-product">Same product</option>
                  <option value="any-product">Any product</option>
                  <option value="category">Category</option>
                  <option value="selected">Selected products</option>
                </Select>
              </Field>

              {editing.scope === 'category' && (
                <Field label="Category">
                  <Select value={editing.category || ''} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                    <option value="">Choose…</option>
                    {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </Select>
                </Field>
              )}

              {editing.scope === 'selected' && (
                <div>
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Products</div>
                  <div className="max-h-56 space-y-1 overflow-y-auto rounded border border-zinc-200 p-2">
                    {products.map((product) => {
                      const checked = (editing.productIds || []).includes(product.id);
                      return (
                        <label key={product.id} className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-zinc-50">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                productIds: e.target.checked
                                  ? [...(editing.productIds || []), product.id]
                                  : (editing.productIds || []).filter((id) => id !== product.id),
                              })
                            }
                            className="accent-[#D4AF37]"
                          />
                          <span className="flex-1 truncate">{product.name}</span>
                          <span className="text-zinc-400">{formatZAR(product.price)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-md border border-[#D4AF37]/30 bg-[#D4AF37]/5 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700">
                  <Calculator className="h-4 w-4 text-[#D4AF37]" /> Savings preview
                </div>
                {preview && (
                  <div className="mt-2 space-y-1 text-xs text-zinc-600">
                    <div className="flex justify-between"><span>Sample basket</span><span>{formatZAR(preview.basket)}</span></div>
                    <div className="flex justify-between"><span>Rewarded units</span><span>{preview.rewardUnits}</span></div>
                    <div className="flex justify-between font-semibold text-emerald-700"><span>Discount</span><span>−{formatZAR(preview.discount)}</span></div>
                    <div className="flex justify-between border-t border-zinc-200 pt-1 font-semibold"><span>Customer pays</span><span>{formatZAR(Math.max(0, preview.basket - preview.discount))}</span></div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
