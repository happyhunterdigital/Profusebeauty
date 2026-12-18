import React, { useState } from 'react';
import {
  AppWindow,
  Eye,
  MousePointerClick,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import { type CmsPopup, POPUP_THEMES, type PopupTheme, uid } from '../../lib/cms/types';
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
  Textarea,
} from './ui';

const emptyPopup = (): Partial<CmsPopup> => ({
  name: 'Untitled popup',
  status: 'draft',
  theme: 'midnight-gold',
  headline: 'Get 10% off your first order',
  body: 'Join the Profuse list for shade drops, pro tips and early access.',
  ctaLabel: 'Claim my discount',
  ctaUrl: '/shop',
  trigger: 'delay',
  delaySeconds: 5,
  scrollPercent: 50,
  frequency: 'once-session',
  pages: [],
  impressions: 0,
  clicks: 0,
});

export default function PopupMaker() {
  const { items: popups, loading, error } = useCollection<CmsPopup>('popups', 'createdAt', 'desc');
  const [editing, setEditing] = useState<Partial<CmsPopup> | null>(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<CmsPopup | null>(null);

  const save = async () => {
    if (!editing?.name?.trim()) {
      alert('Name your popup.');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) await saveDocument('popups', editing.id, editing as Record<string, unknown>);
      else await createDocument('popups', { ...editing, id: uid('popup') } as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the popup.');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (popup: CmsPopup, status: CmsPopup['status']) => {
    await saveDocument('popups', popup.id, { status });
  };

  const activeCount = popups.filter((popup) => popup.status === 'active').length;
  const impressions = popups.reduce((sum, popup) => sum + (popup.impressions || 0), 0);
  const clicks = popups.reduce((sum, popup) => sum + (popup.clicks || 0), 0);

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Popup maker"
        subtitle="On-brand overlays for discounts, launches and exit intent. Pick a theme, write the CTA, target pages."
        action={<Btn onClick={() => setEditing(emptyPopup())}><Plus className="h-4 w-4" /> New popup</Btn>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Active popups" value={activeCount} />
        <Stat label="Impressions" value={impressions} icon={<Eye className="h-4 w-4" />} />
        <Stat
          label="Click-through"
          value={impressions ? `${((clicks / impressions) * 100).toFixed(1)}%` : '—'}
          hint={`${clicks} clicks`}
          icon={<MousePointerClick className="h-4 w-4" />}
        />
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card><EmptyState title="Popups could not be loaded" message={error} /></Card>
      ) : popups.length === 0 ? (
        <Card>
          <EmptyState
            icon={<AppWindow className="h-10 w-10" />}
            title="No popups yet"
            message="Create a welcome offer or an exit-intent save."
            action={<Btn onClick={() => setEditing(emptyPopup())}><Plus className="h-4 w-4" /> New popup</Btn>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {popups.map((popup) => {
            const theme = POPUP_THEMES[popup.theme] || POPUP_THEMES.minimal;
            return (
              <Card key={popup.id} className="overflow-hidden">
                <div className={`flex min-h-[120px] flex-col justify-center gap-1 border-b border-zinc-100 p-5 ${theme.wrapper}`}>
                  <div className={`text-lg ${theme.headline}`}>{popup.headline || 'Your headline'}</div>
                  <div className={`text-xs ${theme.body}`}>{popup.body || 'Your supporting copy.'}</div>
                  <span className={`mt-2 w-fit rounded px-3 py-1 text-[11px] font-bold ${theme.button}`}>
                    {popup.ctaLabel || 'Shop now'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{popup.name}</span>
                      <StatusPill status={popup.status} />
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] uppercase tracking-wider text-zinc-400">
                      <span>{popup.trigger}</span>
                      <span>·</span>
                      <span>{popup.frequency}</span>
                      <span>·</span>
                      <span>{popup.pages?.length ? popup.pages.join(', ') : 'all pages'}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0">
                    <IconBtn title="Preview" onClick={() => setPreview(popup)}><Eye className="h-4 w-4" /></IconBtn>
                    <IconBtn
                      title={popup.status === 'active' ? 'Pause' : 'Activate'}
                      tone="gold"
                      onClick={() => setStatus(popup, popup.status === 'active' ? 'paused' : 'active')}
                    >
                      {popup.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </IconBtn>
                    <IconBtn title="Edit" onClick={() => setEditing(popup)}><Pencil className="h-4 w-4" /></IconBtn>
                    <IconBtn title="Delete" tone="danger" onClick={async () => {
                      if (window.confirm('Delete this popup?')) await removeDocument('popups', popup.id);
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
        title={editing?.id ? 'Edit popup' : 'New popup'}
        size="xl"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save popup'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <Field label="Internal name">
                <Input value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
              </Field>
              <Field label="Theme">
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(POPUP_THEMES) as PopupTheme[]).map((theme) => (
                    <button
                      key={theme}
                      onClick={() => setEditing({ ...editing, theme })}
                      className={`rounded border p-2 text-left text-xs ${editing.theme === theme ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]' : 'border-zinc-200'}`}
                    >
                      <span className={`mb-1 block h-6 rounded ${POPUP_THEMES[theme].wrapper}`} />
                      {POPUP_THEMES[theme].label}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Headline">
                <Input value={editing.headline || ''} onChange={(e) => setEditing({ ...editing, headline: e.target.value })} />
              </Field>
              <Field label="Body">
                <Textarea rows={3} value={editing.body || ''} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="CTA label">
                  <Input value={editing.ctaLabel || ''} onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })} />
                </Field>
                <Field label="CTA URL">
                  <Input value={editing.ctaUrl || ''} onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })} />
                </Field>
              </div>
              <Field label="Image URL (optional)">
                <Input value={editing.imageUrl || ''} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} />
              </Field>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Status">
                  <Select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as CmsPopup['status'] })}>
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                  </Select>
                </Field>
                <Field label="Trigger">
                  <Select value={editing.trigger || 'delay'} onChange={(e) => setEditing({ ...editing, trigger: e.target.value as CmsPopup['trigger'] })}>
                    <option value="on-load">On page load</option>
                    <option value="delay">After delay</option>
                    <option value="scroll">On scroll</option>
                    <option value="exit-intent">Exit intent</option>
                  </Select>
                </Field>
              </div>
              {editing.trigger === 'delay' && (
                <Field label="Delay (seconds)">
                  <Input type="number" min={0} value={editing.delaySeconds ?? 5} onChange={(e) => setEditing({ ...editing, delaySeconds: Number(e.target.value) })} />
                </Field>
              )}
              {editing.trigger === 'scroll' && (
                <Field label="Scroll depth (%)">
                  <Input type="number" min={1} max={100} value={editing.scrollPercent ?? 50} onChange={(e) => setEditing({ ...editing, scrollPercent: Number(e.target.value) })} />
                </Field>
              )}
              <Field label="Frequency">
                <Select value={editing.frequency || 'once-session'} onChange={(e) => setEditing({ ...editing, frequency: e.target.value as CmsPopup['frequency'] })}>
                  <option value="once-session">Once per session</option>
                  <option value="once-day">Once per day</option>
                  <option value="always">Every page view</option>
                </Select>
              </Field>
              <Field label="Target pages" hint="Comma-separated paths. Leave empty for every page.">
                <Input
                  value={(editing.pages || []).join(', ')}
                  onChange={(e) => setEditing({ ...editing, pages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                  placeholder="/, /shop, /christmas"
                />
              </Field>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Preview</span>
                  <Badge tone="gold">{POPUP_THEMES[editing.theme || 'minimal'].label}</Badge>
                </div>
                <div className="rounded-lg bg-zinc-900/90 p-4">
                  <div className={`relative mx-auto max-w-sm rounded-lg p-5 ${POPUP_THEMES[editing.theme || 'minimal'].wrapper}`}>
                    <span className="absolute right-3 top-2 text-xs opacity-50"><X className="h-3.5 w-3.5" /></span>
                    {editing.imageUrl && <img src={editing.imageUrl} alt="" className="mb-3 h-24 w-full rounded object-cover" />}
                    <h4 className={`text-lg leading-snug ${POPUP_THEMES[editing.theme || 'minimal'].headline}`}>{editing.headline || 'Your headline'}</h4>
                    <p className={`mt-1 text-xs ${POPUP_THEMES[editing.theme || 'minimal'].body}`}>{editing.body || 'Supporting copy goes here.'}</p>
                    <span className={`mt-3 inline-block rounded px-3 py-1.5 text-[11px] font-bold ${POPUP_THEMES[editing.theme || 'minimal'].button}`}>
                      {editing.ctaLabel || 'Shop now'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title="Popup preview" size="sm">
        {preview && (
          <div className={`rounded-lg p-6 ${POPUP_THEMES[preview.theme]?.wrapper || ''}`}>
            {preview.imageUrl && <img src={preview.imageUrl} alt="" className="mb-3 h-32 w-full rounded object-cover" />}
            <h4 className={`text-xl ${POPUP_THEMES[preview.theme]?.headline || ''}`}>{preview.headline}</h4>
            <p className={`mt-2 text-sm ${POPUP_THEMES[preview.theme]?.body || ''}`}>{preview.body}</p>
            <span className={`mt-4 inline-block rounded px-4 py-2 text-xs font-bold ${POPUP_THEMES[preview.theme]?.button || ''}`}>
              {preview.ctaLabel}
            </span>
          </div>
        )}
      </Modal>
    </div>
  );
}
