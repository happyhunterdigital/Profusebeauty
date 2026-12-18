import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Globe,
  MessageSquareQuote,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import type { CmsTestimonial, GoogleReview } from '../../lib/cms/types';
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
  Tabs,
  Textarea,
} from './ui';

const emptyTestimonial = (): Partial<CmsTestimonial> => ({
  author: '',
  role: '',
  rating: 5,
  quote: '',
  source: 'customer',
  status: 'draft',
  featured: false,
  likes: 0,
});

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex text-[#D4AF37]">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} className="h-3 w-3" fill={value <= rating ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}

export default function TestimonialsManager() {
  const [tab, setTab] = useState('testimonials');
  const { items: testimonials, loading } = useCollection<CmsTestimonial>('testimonials', 'createdAt', 'desc');
  const { items: reviews, loading: reviewsLoading } = useCollection<GoogleReview>('google_reviews', 'syncedAt', 'desc');

  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<CmsTestimonial> | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return testimonials;
    return testimonials.filter((entry) =>
      [entry.author, entry.quote, entry.source, entry.status].some((value) =>
        (value || '').toLowerCase().includes(term),
      ),
    );
  }, [testimonials, search]);

  const average = testimonials.length
    ? testimonials.reduce((sum, entry) => sum + (entry.rating || 0), 0) / testimonials.length
    : 0;
  const totalLikes = testimonials.reduce((sum, entry) => sum + (entry.likes || 0), 0);
  const published = testimonials.filter((entry) => entry.status === 'published').length;

  const saveTestimonial = async () => {
    if (!editing?.author?.trim() || !editing?.quote?.trim()) {
      alert('Author and quote are required.');
      return;
    }
    setSaving(true);
    try {
      const data = { ...editing, rating: Number(editing.rating) || 5, likes: Number(editing.likes) || 0 };
      if (editing.id) await saveDocument('testimonials', editing.id, data as Record<string, unknown>);
      else await createDocument('testimonials', data as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the testimonial.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (entry: CmsTestimonial) => {
    await saveDocument('testimonials', entry.id, {
      status: entry.status === 'published' ? 'draft' : 'published',
    });
  };

  const syncGoogle = async () => {
    setSyncing(true);
    setSyncMessage('');
    try {
      const callable = httpsCallable(functions, 'syncGoogleReviews');
      const result = await callable({});
      const data = result.data as { imported?: number };
      setSyncMessage(`Synced ${data.imported ?? 0} Google reviews.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed.';
      setSyncMessage(`Could not sync: ${message.replace('Firebase: ', '')}`);
    } finally {
      setSyncing(false);
    }
  };

  const importReviews = async () => {
    try {
      const parsed = JSON.parse(importText);
      const list: any[] = Array.isArray(parsed) ? parsed : parsed.reviews || [];
      if (!list.length) throw new Error('No reviews in that JSON.');
      for (const review of list) {
        await createDocument('google_reviews', {
          authorName: review.authorName || review.author_name || 'Google reviewer',
          rating: Number(review.rating) || 5,
          text: review.text || '',
          relativeTime: review.relativeTime || review.relative_time_description || '',
          profilePhotoUrl: review.profilePhotoUrl || review.profile_photo_url || '',
          syncedAt: new Date().toISOString(),
        });
      }
      setImportOpen(false);
      setImportText('');
      setSyncMessage(`Imported ${list.length} Google reviews.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Invalid JSON.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Testimonials & reviews"
        subtitle="Moderate customer love, feature the best quotes, and keep Google Business reviews in the same place."
        action={
          <Btn onClick={() => setEditing(emptyTestimonial())}>
            <Plus className="h-4 w-4" /> Add testimonial
          </Btn>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Stat label="Testimonials" value={testimonials.length} />
        <Stat label="Published" value={published} hint="visible on storefront" />
        <Stat label="Average rating" value={average ? average.toFixed(1) : '—'} icon={<Star className="h-4 w-4" />} />
        <Stat label="Total likes" value={totalLikes} icon={<ThumbsUp className="h-4 w-4" />} />
      </div>

      <Tabs
        tabs={[
          { id: 'testimonials', label: 'Testimonials', count: testimonials.length },
          { id: 'google', label: 'Google reviews', count: reviews.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'testimonials' && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search testimonials…" className="pl-9" />
            </div>
            <span className="text-xs text-zinc-500">{filtered.length} entries</span>
          </div>

          {loading ? (
            <Spinner />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<MessageSquareQuote className="h-10 w-10" />}
              title="No testimonials yet"
              message="Add the first customer quote."
              action={<Btn onClick={() => setEditing(emptyTestimonial())}><Plus className="h-4 w-4" /> Add testimonial</Btn>}
            />
          ) : (
            <div className="divide-y divide-zinc-100">
              {filtered.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-[#D4AF37]">
                    {entry.author.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{entry.author}</span>
                      {entry.role && <span className="text-xs text-zinc-500">{entry.role}</span>}
                      <Stars rating={entry.rating} />
                      <StatusPill status={entry.status} />
                      <Badge tone="gold">{entry.source}</Badge>
                      {entry.featured && <Badge tone="blue">featured</Badge>}
                    </div>
                    <p className="mt-1 line-clamp-3 max-w-3xl text-sm text-zinc-600">“{entry.quote}”</p>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3 w-3" /> {entry.likes || 0} likes</span>
                      {entry.createdAt && <span>{new Date(entry.createdAt).toLocaleDateString('en-ZA')}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <IconBtn
                      title={entry.status === 'published' ? 'Unpublish' : 'Publish'}
                      tone="gold"
                      onClick={() => togglePublished(entry)}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn title="Edit" onClick={() => setEditing(entry)}><Pencil className="h-4 w-4" /></IconBtn>
                    <IconBtn title="Delete" tone="danger" onClick={async () => {
                      if (window.confirm('Delete this testimonial?')) await removeDocument('testimonials', entry.id);
                    }}>
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'google' && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold"><Globe className="h-4 w-4 text-[#D4AF37]" /> Google Business Profile reviews</h3>
              <p className="text-xs text-zinc-500">Pulls reviews from the connected Google Business Profile via a Cloud Function.</p>
            </div>
            <div className="flex gap-2">
              <Btn variant="outline" onClick={() => setImportOpen(true)}>Import JSON</Btn>
              <Btn onClick={syncGoogle} disabled={syncing}>
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'Syncing…' : 'Sync now'}
              </Btn>
            </div>
          </div>
          {syncMessage && <div className="border-b border-zinc-100 bg-[#D4AF37]/5 px-4 py-2 text-xs text-zinc-600">{syncMessage}</div>}
          {reviewsLoading ? (
            <Spinner />
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={<Globe className="h-10 w-10" />}
              title="No Google reviews cached"
              message="Connect a Google Business Profile ID in Settings, then sync. You can also paste a JSON export."
            />
          ) : (
            <div className="divide-y divide-zinc-100">
              {reviews.map((review) => (
                <div key={review.id} className="flex items-start gap-3 px-4 py-4">
                  {review.profilePhotoUrl ? (
                    <img src={review.profilePhotoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-500">
                      {review.authorName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{review.authorName}</span>
                      <Stars rating={review.rating} />
                      {review.relativeTime && <span className="text-[11px] text-zinc-400">{review.relativeTime}</span>}
                    </div>
                    <p className="mt-1 text-sm text-zinc-600">{review.text}</p>
                  </div>
                  <IconBtn title="Remove" tone="danger" onClick={() => removeDocument('google_reviews', review.id)}>
                    <Trash2 className="h-4 w-4" />
                  </IconBtn>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit testimonial' : 'Add testimonial'}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={saveTestimonial} disabled={saving}>{saving ? 'Saving…' : 'Save testimonial'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Author">
                <Input value={editing.author || ''} onChange={(e) => setEditing({ ...editing, author: e.target.value })} />
              </Field>
              <Field label="Role / context">
                <Input value={editing.role || ''} onChange={(e) => setEditing({ ...editing, role: e.target.value })} placeholder="Verified buyer" />
              </Field>
            </div>
            <Field label="Quote">
              <Textarea rows={4} value={editing.quote || ''} onChange={(e) => setEditing({ ...editing, quote: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Rating">
                <Select value={editing.rating || 5} onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} star</option>)}
                </Select>
              </Field>
              <Field label="Source">
                <Select value={editing.source || 'customer'} onChange={(e) => setEditing({ ...editing, source: e.target.value as CmsTestimonial['source'] })}>
                  <option value="customer">Customer</option>
                  <option value="google">Google</option>
                  <option value="workshop">Workshop</option>
                  <option value="imported">Imported</option>
                </Select>
              </Field>
              <Field label="Status">
                <Select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as CmsTestimonial['status'] })}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
              <Field label="Likes">
                <Input type="number" min={0} value={editing.likes ?? 0} onChange={(e) => setEditing({ ...editing, likes: Number(e.target.value) })} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={Boolean(editing.featured)} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} className="accent-[#D4AF37]" />
                Feature on homepage
              </label>
              <Field label="Avatar URL" className="flex-1">
                <Input value={editing.avatarUrl || ''} onChange={(e) => setEditing({ ...editing, avatarUrl: e.target.value })} placeholder="https://…" />
              </Field>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Google reviews"
        subtitle="Paste the JSON returned by the Google Places API or your export."
        footer={
          <>
            <Btn variant="ghost" onClick={() => setImportOpen(false)}>Cancel</Btn>
            <Btn onClick={importReviews} disabled={!importText.trim()}>Import</Btn>
          </>
        }
      >
        <Textarea
          rows={12}
          className="font-mono text-xs"
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder={`[{"authorName":"Thandi M.","rating":5,"text":"Love the foundation!"}]`}
        />
      </Modal>
    </div>
  );
}
