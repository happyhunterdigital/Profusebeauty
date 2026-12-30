import React, { useMemo, useState } from 'react';
import { BadgeCheck, Ban, BadgeDollarSign, Pencil, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import { AFFILIATE_TIER_RULES, type Affiliate, type AffiliateSale } from '../../types';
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
} from './ui';

const emptyAffiliate = (): Partial<Affiliate> => ({
  name: '',
  email: '',
  code: '',
  tier: 'entry',
  status: 'pending',
  bankName: '',
  bankAccountHolder: '',
  bankAccountNumber: '',
  bankBranchCode: '',
});

export default function AffiliatesManager() {
  const { items: affiliates, loading, error } = useCollection<Affiliate>('affiliates');
  const { items: sales } = useCollection<AffiliateSale & { id: string }>('affiliate_sales');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Affiliate> | null>(null);
  const [saving, setSaving] = useState(false);

  const salesByAffiliate = useMemo(() => {
    const map = new Map<string, { count: number; commission: number; pending: number }>();
    sales.forEach((sale) => {
      const entry = map.get(sale.affiliateId) || { count: 0, commission: 0, pending: 0 };
      entry.count += 1;
      entry.commission += Number(sale.commissionAmount) || 0;
      if (sale.status === 'approved' || sale.status === 'pending') entry.pending += Number(sale.commissionAmount) || 0;
      map.set(sale.affiliateId, entry);
    });
    return map;
  }, [sales]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return affiliates;
    return affiliates.filter((affiliate) =>
      [affiliate.name, affiliate.email, affiliate.code, affiliate.status, affiliate.tier].some((value) =>
        (value || '').toLowerCase().includes(term),
      ),
    );
  }, [affiliates, search]);

  const totalOwed = [...salesByAffiliate.values()].reduce((sum, entry) => sum + entry.pending, 0);

  const save = async () => {
    if (!editing?.name?.trim() || !editing?.email?.trim()) {
      alert('Name and email are required.');
      return;
    }
    setSaving(true);
    try {
      const data = { ...editing, code: (editing.code || slugCode(editing.name || '')).toUpperCase() };
      if (editing.id) await saveDocument('affiliates', editing.id, data as Record<string, unknown>);
      else await createDocument('affiliates', { ...data, createdAt: new Date().toISOString() } as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the affiliate.');
    } finally {
      setSaving(false);
    }
  };

  const markCommissionsPaid = async (affiliate: Affiliate) => {
    const pendingSales = sales.filter(
      (sale) => sale.affiliateId === affiliate.id && (sale.status === 'approved' || sale.status === 'pending'),
    );
    if (!pendingSales.length) {
      alert('No pending commissions for this affiliate.');
      return;
    }
    if (!window.confirm(`Mark ${pendingSales.length} commission(s) as paid?`)) return;
    await Promise.all(
      pendingSales
        .filter((sale) => Boolean(sale.id))
        .map((sale) => saveDocument('affiliate_sales', sale.id as string, { status: 'paid' })),
    );
  };

  if (loading) return <Spinner label="Loading affiliates…" />;

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Affiliates"
        subtitle="Approve partners, track their sales, and settle commissions with a clean audit trail."
        action={<Btn onClick={() => setEditing(emptyAffiliate())}><Plus className="h-4 w-4" /> Add affiliate</Btn>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Stat label="Affiliates" value={affiliates.length} />
        <Stat label="Approved" value={affiliates.filter((a) => a.status === 'approved').length} />
        <Stat label="Commission owed" value={formatZAR(totalOwed)} icon={<Wallet className="h-4 w-4" />} />
        <Stat label="Recorded sales" value={sales.length} />
      </div>

      {error ? (
        <Card><EmptyState title="Affiliates could not be loaded" message={error} /></Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search affiliates…" className="pl-9" />
            </div>
            <span className="text-xs text-zinc-500">{filtered.length} affiliates</span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<BadgeDollarSign className="h-10 w-10" />}
              title="No affiliates yet"
              message="Invite your first creator or customer partner."
              action={<Btn onClick={() => setEditing(emptyAffiliate())}><Plus className="h-4 w-4" /> Add affiliate</Btn>}
            />
          ) : (
            <Table head={['Affiliate', 'Code', 'Tier', 'Sales', 'Commission', 'Status', '']}>
              {filtered.map((affiliate) => {
                const stats = salesByAffiliate.get(affiliate.id) || { count: 0, commission: 0, pending: 0 };
                const tier = AFFILIATE_TIER_RULES.find((rule) => rule.tier === affiliate.tier);
                return (
                  <tr key={affiliate.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{affiliate.name}</div>
                      <div className="text-xs text-zinc-500">{affiliate.email}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">?ref={affiliate.code}</td>
                    <td className="px-4 py-3"><Badge tone="gold">{tier?.label || affiliate.tier}</Badge></td>
                    <td className="px-4 py-3 text-xs text-zinc-500">{stats.count}</td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-semibold">{formatZAR(stats.commission)}</div>
                      {stats.pending > 0 && <div className="text-[10px] text-amber-600">{formatZAR(stats.pending)} pending</div>}
                    </td>
                    <td className="px-4 py-3"><StatusPill status={affiliate.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <IconBtn
                        tone="gold"
                        title={affiliate.status === 'approved' ? 'Suspend' : 'Approve'}
                        onClick={() => saveDocument('affiliates', affiliate.id, { status: affiliate.status === 'approved' ? 'suspended' : 'approved' })}
                      >
                        {affiliate.status === 'approved' ? <Ban className="h-4 w-4" /> : <BadgeCheck className="h-4 w-4" />}
                      </IconBtn>
                      <IconBtn title="Mark commissions paid" onClick={() => markCommissionsPaid(affiliate)}>
                        <Wallet className="h-4 w-4" />
                      </IconBtn>
                      <IconBtn title="Edit" onClick={() => setEditing(affiliate)}><Pencil className="h-4 w-4" /></IconBtn>
                      <IconBtn title="Delete" tone="danger" onClick={async () => {
                        if (window.confirm(`Delete ${affiliate.name}?`)) await removeDocument('affiliates', affiliate.id);
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </IconBtn>
                    </td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit affiliate' : 'Add affiliate'}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save affiliate'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Name">
                <Input value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              </Field>
              <Field label="Email">
                <Input type="email" value={editing.email || ''} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Referral code">
                <Input value={editing.code || ''} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} placeholder="SARAH10" />
              </Field>
              <Field label="Tier">
                <Select value={editing.tier || 'entry'} onChange={(e) => setEditing({ ...editing, tier: e.target.value as Affiliate['tier'] })}>
                  {AFFILIATE_TIER_RULES.map((rule) => <option key={rule.tier} value={rule.tier}>{rule.label}</option>)}
                </Select>
              </Field>
              <Field label="Status">
                <Select value={editing.status || 'pending'} onChange={(e) => setEditing({ ...editing, status: e.target.value as Affiliate['status'] })}>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">Suspended</option>
                </Select>
              </Field>
              <Field label="Phone">
                <Input value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
              </Field>
            </div>

            <div className="rounded-md border border-zinc-200 p-4">
              <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Payout details</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Bank">
                  <Input value={editing.bankName || ''} onChange={(e) => setEditing({ ...editing, bankName: e.target.value })} />
                </Field>
                <Field label="Account holder">
                  <Input value={editing.bankAccountHolder || ''} onChange={(e) => setEditing({ ...editing, bankAccountHolder: e.target.value })} />
                </Field>
                <Field label="Account number">
                  <Input value={editing.bankAccountNumber || ''} onChange={(e) => setEditing({ ...editing, bankAccountNumber: e.target.value })} />
                </Field>
                <Field label="Branch code">
                  <Input value={editing.bankBranchCode || ''} onChange={(e) => setEditing({ ...editing, bankBranchCode: e.target.value })} />
                </Field>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function slugCode(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() || 'AFFILIATE';
}
