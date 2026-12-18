import React, { useMemo, useState } from 'react';
import { Calendar, Crown, Gift, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import type { Giveaway, GiveawayEntry } from '../../lib/cms/types';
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
  Textarea,
} from './ui';

const emptyGiveaway = (): Partial<Giveaway> => ({
  title: '',
  prize: '',
  description: '',
  status: 'draft',
  entries: 0,
  startsAt: '',
  endsAt: '',
});

export default function GiveawayManager() {
  const { items: giveaways, loading, error } = useCollection<Giveaway>('giveaways', 'createdAt', 'desc');
  const { items: entries } = useCollection<GiveawayEntry>('giveaway_entries', 'createdAt', 'desc');
  const [editing, setEditing] = useState<Partial<Giveaway> | null>(null);
  const [saving, setSaving] = useState(false);
  const [viewingEntries, setViewingEntries] = useState<Giveaway | null>(null);

  const entriesByGiveaway = useMemo(() => {
    const map = new Map<string, GiveawayEntry[]>();
    entries.forEach((entry) => {
      const list = map.get(entry.giveawayId) || [];
      list.push(entry);
      map.set(entry.giveawayId, list);
    });
    return map;
  }, [entries]);

  const save = async () => {
    if (!editing?.title?.trim() || !editing?.prize?.trim()) {
      alert('A giveaway needs a title and a prize.');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) await saveDocument('giveaways', editing.id, editing as Record<string, unknown>);
      else await createDocument('giveaways', editing as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the giveaway.');
    } finally {
      setSaving(false);
    }
  };

  const drawWinner = async (giveaway: Giveaway) => {
    const pool = entriesByGiveaway.get(giveaway.id) || [];
    if (!pool.length) {
      alert('No entries yet for this giveaway.');
      return;
    }
    if (!window.confirm(`Draw a winner from ${pool.length} entries?`)) return;
    const winner = pool[Math.floor(Math.random() * pool.length)];
    await saveDocument('giveaways', giveaway.id, {
      status: 'drawn',
      winnerEmail: winner.email,
      winnerName: winner.name,
    });
    alert(`Winner: ${winner.name} (${winner.email})`);
  };

  const liveCount = giveaways.filter((giveaway) => giveaway.status === 'live').length;
  const totalEntries = entries.length;

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Giveaways"
        subtitle="Run prize draws, collect entries, and pick a winner fairly at random."
        action={<Btn onClick={() => setEditing(emptyGiveaway())}><Plus className="h-4 w-4" /> New giveaway</Btn>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Giveaways" value={giveaways.length} icon={<Gift className="h-4 w-4" />} />
        <Stat label="Live now" value={liveCount} />
        <Stat label="Total entries" value={totalEntries} icon={<Users className="h-4 w-4" />} />
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card><EmptyState title="Giveaways could not be loaded" message={error} /></Card>
      ) : giveaways.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Gift className="h-10 w-10" />}
            title="No giveaways yet"
            message="Launch a product giveaway or a follower milestone draw."
            action={<Btn onClick={() => setEditing(emptyGiveaway())}><Plus className="h-4 w-4" /> New giveaway</Btn>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {giveaways.map((giveaway) => {
            const pool = entriesByGiveaway.get(giveaway.id) || [];
            return (
              <Card key={giveaway.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold">{giveaway.title}</h3>
                    <p className="truncate text-xs text-zinc-500">Prize: {giveaway.prize}</p>
                  </div>
                  <StatusPill status={giveaway.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {pool.length || giveaway.entries || 0} entries</span>
                  {(giveaway.startsAt || giveaway.endsAt) && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {giveaway.startsAt || '…'} → {giveaway.endsAt || '…'}
                    </span>
                  )}
                </div>
                {giveaway.status === 'drawn' && giveaway.winnerName && (
                  <div className="mt-3 flex items-center gap-2 rounded border border-[#D4AF37]/30 bg-[#D4AF37]/5 px-3 py-2 text-xs">
                    <Crown className="h-4 w-4 text-[#D4AF37]" /> Winner: <strong>{giveaway.winnerName}</strong> ({giveaway.winnerEmail})
                  </div>
                )}
                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <div className="flex gap-1">
                    <Btn variant="outline" onClick={() => setViewingEntries(giveaway)}>Entries</Btn>
                    <Btn variant="gold" onClick={() => drawWinner(giveaway)} disabled={giveaway.status === 'drawn'}>Draw winner</Btn>
                  </div>
                  <div className="flex">
                    <IconBtn tone="gold" title="Edit" onClick={() => setEditing(giveaway)}><Pencil className="h-4 w-4" /></IconBtn>
                    <IconBtn title="Delete" tone="danger" onClick={async () => {
                      if (window.confirm(`Delete ${giveaway.title}?`)) await removeDocument('giveaways', giveaway.id);
                    }}>
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit giveaway' : 'New giveaway'}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save giveaway'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <Field label="Title">
              <Input value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Glow Season Giveaway" />
            </Field>
            <Field label="Prize">
              <Input value={editing.prize || ''} onChange={(e) => setEditing({ ...editing, prize: e.target.value })} placeholder="R1 000 Profuse voucher" />
            </Field>
            <Field label="Description">
              <Textarea rows={3} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Starts">
                <Input type="date" value={editing.startsAt || ''} onChange={(e) => setEditing({ ...editing, startsAt: e.target.value })} />
              </Field>
              <Field label="Ends">
                <Input type="date" value={editing.endsAt || ''} onChange={(e) => setEditing({ ...editing, endsAt: e.target.value })} />
              </Field>
            </div>
            <Field label="Status">
              <Select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as Giveaway['status'] })}>
                <option value="draft">Draft</option>
                <option value="live">Live</option>
                <option value="drawn">Drawn</option>
              </Select>
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(viewingEntries)}
        onClose={() => setViewingEntries(null)}
        title={viewingEntries ? `Entries · ${viewingEntries.title}` : 'Entries'}
        size="lg"
      >
        {viewingEntries && (
          <>
            {(entriesByGiveaway.get(viewingEntries.id) || []).length === 0 ? (
              <EmptyState title="No entries yet" message="Entries submitted from the storefront appear here." />
            ) : (
              <Table head={['Name', 'Email', 'Source', 'Entered']}>
                {(entriesByGiveaway.get(viewingEntries.id) || []).map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-2.5 font-medium">{entry.name}</td>
                    <td className="px-4 py-2.5 text-xs text-zinc-500">{entry.email}</td>
                    <td className="px-4 py-2.5"><Badge>{entry.source || 'storefront'}</Badge></td>
                    <td className="px-4 py-2.5 text-xs text-zinc-500">
                      {entry.createdAt ? new Date(entry.createdAt).toLocaleString('en-ZA') : '—'}
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
