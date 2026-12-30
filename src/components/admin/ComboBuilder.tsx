import React, { useMemo, useState } from 'react';
import {
  Calculator,
  GripVertical,
  Layers,
  Minus,
  Plus,
  Search,
  Trash2,
  Pencil,
  X,
} from 'lucide-react';
import { Reorder } from 'framer-motion';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import { type ComboItem, type ComboOffer, slugify, uid } from '../../lib/cms/types';
import { formatZAR, priceCombo } from '../../lib/cms/pricing';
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
  Textarea,
} from './ui';

interface ProductLike {
  id: string;
  name: string;
  price: number;
  category: string;
  image?: string;
  tones?: { name: string; hex: string }[];
}

const emptyCombo = (): Partial<ComboOffer> => ({
  name: '',
  slug: '',
  status: 'draft',
  items: [],
  pricingMode: 'auto',
  discountPercent: 10,
  badge: 'Combo',
  description: '',
});

export default function ComboBuilder() {
  const { items: combos, loading, error } = useCollection<ComboOffer>('combo_offers', 'createdAt', 'desc');
  const { items: products } = useCollection<ProductLike>('products', 'sortOrder', 'asc');
  const { items: variations } = useCollection<{ id: string; productId: string; name: string; price: number; stock?: number; image?: string }>('product_variations');
  const [editing, setEditing] = useState<Partial<ComboOffer> | null>(null);
  const [saving, setSaving] = useState(false);

  const variationsByProduct = useMemo(() => {
    const map = new Map<string, typeof variations>();
    variations.forEach((variation) => {
      const list = map.get(variation.productId) || [];
      list.push(variation);
      map.set(variation.productId, list);
    });
    return map;
  }, [variations]);

  const pricing = editing
    ? priceCombo(editing.items || [], editing.pricingMode || 'auto', {
        fixedPrice: editing.fixedPrice,
        discountPercent: editing.discountPercent,
      })
    : null;

  const save = async () => {
    if (!editing?.name?.trim()) {
      alert('Name the combo.');
      return;
    }
    if (!editing.items?.length) {
      alert('Add at least one product to the combo.');
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...editing,
        slug: editing.slug?.trim() || slugify(editing.name),
        items: editing.items,
      };
      if (editing.id) await saveDocument('combo_offers', editing.id, data as Record<string, unknown>);
      else await createDocument('combo_offers', data as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the combo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Combo offers"
        subtitle="Bundle products (including specific variations), reorder them, and let the engine calculate regular and sale price."
        action={<Btn onClick={() => setEditing(emptyCombo())}><Plus className="h-4 w-4" /> New combo</Btn>}
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card><EmptyState title="Combos could not be loaded" message={error} /></Card>
      ) : combos.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Layers className="h-10 w-10" />}
            title="No combos yet"
            message="Create a curated set like “The Glow Kit” and let pricing calculate itself."
            action={<Btn onClick={() => setEditing(emptyCombo())}><Plus className="h-4 w-4" /> New combo</Btn>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {combos.map((combo) => {
            const priced = priceCombo(combo.items || [], combo.pricingMode, {
              fixedPrice: combo.fixedPrice,
              discountPercent: combo.discountPercent,
            });
            return (
              <Card key={combo.id} className="flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">{combo.name}</h3>
                      <p className="text-[10px] uppercase tracking-wider text-zinc-400">{combo.items?.length || 0} products · {priced.itemCount} units</p>
                    </div>
                    <StatusPill status={combo.status} />
                  </div>
                  <div className="mt-3 flex -space-x-2">
                    {(combo.items || []).slice(0, 5).map((item) => (
                      <div key={item.id} className="h-9 w-9 overflow-hidden rounded-full border-2 border-white bg-zinc-100">
                        {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-zinc-900">{formatZAR(priced.salePrice)}</span>
                    {priced.savings > 0 && <span className="text-xs text-zinc-400 line-through">{formatZAR(priced.regularPrice)}</span>}
                    {priced.savings > 0 && <Badge tone="green">−{priced.savingsPercent.toFixed(0)}%</Badge>}
                  </div>
                </div>
                <div className="mt-3 flex justify-end border-t border-zinc-100 pt-2">
                  <IconBtn tone="gold" title="Edit" onClick={() => setEditing(combo)}><Pencil className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Delete" tone="danger" onClick={async () => {
                    if (window.confirm(`Delete ${combo.name}?`)) await removeDocument('combo_offers', combo.id);
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </IconBtn>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit combo' : 'New combo'}
        size="xl"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save combo'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Combo name">
                  <Input
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value, slug: editing.slug || slugify(e.target.value) })}
                    placeholder="The Glow Kit"
                  />
                </Field>
                <Field label="Slug">
                  <Input value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Badge">
                  <Input value={editing.badge || ''} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} placeholder="Save 20%" />
                </Field>
                <Field label="Status">
                  <Select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as ComboOffer['status'] })}>
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                  </Select>
                </Field>
              </div>
              <Field label="Description">
                <Textarea rows={2} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
              </Field>

              <div className="rounded-md border border-zinc-200">
                <div className="border-b border-zinc-100 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Bundle contents · drag to arrange
                </div>
                {(editing.items || []).length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-zinc-400">Search products below to add them.</div>
                ) : (
                  <Reorder.Group
                    axis="y"
                    values={editing.items || []}
                    onReorder={(items: ComboItem[]) => setEditing({ ...editing, items })}
                    className="divide-y divide-zinc-100"
                  >
                    {(editing.items || []).map((item) => (
                      <Reorder.Item key={item.id} value={item} className="flex cursor-grab items-center gap-2 bg-white px-3 py-2 active:cursor-grabbing">
                        <GripVertical className="h-4 w-4 shrink-0 text-zinc-300" />
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded bg-zinc-100">
                          {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold">{item.name}</div>
                          <div className="text-[10px] text-zinc-400">{formatZAR(item.price)} each</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-100"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                items: (editing.items || []).map((entry) =>
                                  entry.id === item.id ? { ...entry, qty: Math.max(1, entry.qty - 1) } : entry,
                                ),
                              })
                            }
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">{item.qty}</span>
                          <button
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-100"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                items: (editing.items || []).map((entry) =>
                                  entry.id === item.id ? { ...entry, qty: entry.qty + 1 } : entry,
                                ),
                              })
                            }
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <IconBtn
                          tone="danger"
                          title="Remove"
                          onClick={() => setEditing({ ...editing, items: (editing.items || []).filter((entry) => entry.id !== item.id) })}
                        >
                          <X className="h-3.5 w-3.5" />
                        </IconBtn>
                      </Reorder.Item>
                    ))}
                  </Reorder.Group>
                )}
              </div>

              <ProductPicker
                products={products}
                variations={variationsByProduct}
                onAdd={(item) =>
                  setEditing({
                    ...editing,
                    items: [...(editing.items || []), { ...item, id: uid('combo-item') }],
                  })
                }
              />
            </div>

            <div className="space-y-4">
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700">
                  <Calculator className="h-4 w-4 text-[#D4AF37]" /> Price calculation
                </div>
                <div className="mt-3 space-y-2">
                  <Field label="Pricing mode">
                    <Select value={editing.pricingMode || 'auto'} onChange={(e) => setEditing({ ...editing, pricingMode: e.target.value as ComboOffer['pricingMode'] })}>
                      <option value="auto">Auto (discount %)</option>
                      <option value="fixed">Fixed bundle price</option>
                    </Select>
                  </Field>
                  {editing.pricingMode === 'fixed' ? (
                    <Field label="Bundle price (R)">
                      <Input type="number" min={0} value={editing.fixedPrice ?? 0} onChange={(e) => setEditing({ ...editing, fixedPrice: Number(e.target.value) })} />
                    </Field>
                  ) : (
                    <Field label="Discount %">
                      <Input type="number" min={0} max={100} value={editing.discountPercent ?? 10} onChange={(e) => setEditing({ ...editing, discountPercent: Number(e.target.value) })} />
                    </Field>
                  )}
                </div>

                {pricing && (
                  <div className="mt-3 space-y-1 border-t border-zinc-200 pt-3 text-xs">
                    <div className="flex justify-between text-zinc-500"><span>Regular price</span><span>{formatZAR(pricing.regularPrice)}</span></div>
                    <div className="flex justify-between text-zinc-500"><span>Units</span><span>{pricing.itemCount}</span></div>
                    <div className="flex justify-between font-semibold text-emerald-700"><span>You save</span><span>−{formatZAR(pricing.savings)}</span></div>
                    <div className="flex justify-between text-base font-semibold"><span>Sale price</span><span>{formatZAR(pricing.salePrice)}</span></div>
                    <div className="text-right text-[10px] text-zinc-400">({pricing.savingsPercent.toFixed(0)}% off)</div>
                  </div>
                )}
              </div>

              <div className="rounded-md border border-zinc-200 p-4 text-xs leading-relaxed text-zinc-500">
                <strong className="text-zinc-700">How variable products work</strong>
                <p className="mt-1">
                  When a product has shades or variations, pick the exact variation from the picker. The combo stores the
                  variation ID so the storefront adds the right SKU.
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function ProductPicker({
  products,
  variations,
  onAdd,
}: {
  products: ProductLike[];
  variations: Map<string, { id: string; productId: string; name: string; price: number; image?: string }[]>;
  onAdd: (item: Omit<ComboItem, 'id'>) => void;
}) {
  const [term, setTerm] = useState('');

  const results = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return [];
    return products
      .filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(needle))
      .slice(0, 6);
  }, [products, term]);

  const addProduct = (product: ProductLike) => {
    const productVariations = variations.get(product.id) || [];
    const toneVariations = product.tones || [];
    if (productVariations.length > 0 || toneVariations.length > 0) {
      // Variable product: pick the first variation by default, user can remove and re-add.
      const firstTone = toneVariations[0];
      const firstVariation = productVariations[0];
      onAdd({
        productId: product.id,
        variationId: firstVariation?.id || (firstTone ? `tone:${firstTone.name}` : undefined),
        name: `${product.name}${firstTone ? ` · ${firstTone.name}` : firstVariation ? ` · ${firstVariation.name}` : ''}`,
        price: firstVariation?.price ?? product.price,
        image: firstVariation?.image || product.image,
        qty: 1,
      });
    } else {
      onAdd({ productId: product.id, name: product.name, price: product.price, image: product.image, qty: 1 });
    }
    setTerm('');
  };

  const addVariation = (product: ProductLike, variation: { id: string; name: string; price: number; image?: string }) => {
    onAdd({
      productId: product.id,
      variationId: variation.id,
      name: `${product.name} · ${variation.name}`,
      price: variation.price,
      image: variation.image || product.image,
      qty: 1,
    });
    setTerm('');
  };

  return (
    <div>
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">AJAX product search</div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
        <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Type a product name or category…" className="pl-9" />
      </div>
      {term.trim() && (
        <div className="mt-1 max-h-64 overflow-y-auto rounded-md border border-zinc-200 bg-white shadow-sm">
          {results.length === 0 ? (
            <div className="px-3 py-4 text-xs text-zinc-400">No products match “{term}”.</div>
          ) : (
            results.map((product) => (
              <div key={product.id} className="border-b border-zinc-100 px-3 py-2 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="h-8 w-8 shrink-0 overflow-hidden rounded bg-zinc-100">
                      {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{product.name}</div>
                      <div className="text-[10px] text-zinc-400">{product.category} · {formatZAR(product.price)}</div>
                    </div>
                  </div>
                  <button onClick={() => addProduct(product)} className="shrink-0 rounded bg-zinc-900 px-2 py-1 text-[10px] font-bold text-[#D4AF37]">
                    Add
                  </button>
                </div>
                {(variations.get(product.id) || []).length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1 pl-10">
                    {(variations.get(product.id) || []).map((variation) => (
                      <button
                        key={variation.id}
                        onClick={() => addVariation(product, variation)}
                        className="rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] text-zinc-600 hover:border-[#D4AF37]"
                      >
                        {variation.name} · {formatZAR(variation.price)}
                      </button>
                    ))}
                  </div>
                )}
                {(product.tones || []).length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1 pl-10">
                    {(product.tones || []).map((tone) => (
                      <button
                        key={tone.name}
                        onClick={() => addVariation(product, { id: `tone:${tone.name}`, name: tone.name, price: product.price })}
                        className="flex items-center gap-1 rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] text-zinc-600 hover:border-[#D4AF37]"
                      >
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tone.hex }} /> {tone.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
