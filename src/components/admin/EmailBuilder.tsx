import React, { useMemo, useState } from 'react';
import {
  AlignCenter,
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Mail,
  Minus,
  MousePointerClick,
  Pencil,
  Plus,
  Send,
  ShoppingBag,
  Space,
  Trash2,
  Type,
} from 'lucide-react';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import { type EmailBlock, type EmailBlockType, type EmailCampaign, uid, POPUP_THEMES } from '../../lib/cms/types';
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

const BLOCKS: { type: EmailBlockType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: 'header', label: 'Header', icon: Mail },
  { type: 'text', label: 'Text', icon: Type },
  { type: 'image', label: 'Image', icon: ImageIcon },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'product', label: 'Product', icon: ShoppingBag },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'spacer', label: 'Spacer', icon: Space },
  { type: 'footer', label: 'Footer', icon: AlignCenter },
];

function newEmailBlock(type: EmailBlockType): EmailBlock {
  const block: EmailBlock = { id: uid('email'), type };
  if (type === 'header') block.text = 'PROFUSE BEAUTY';
  if (type === 'text') block.text = 'Write your email copy here. Keep it warm, short and useful.';
  if (type === 'button') {
    block.buttonLabel = 'Shop the collection';
    block.href = 'https://profusebeauty.co.za/shop';
  }
  if (type === 'image') block.imageUrl = '';
  if (type === 'product') {
    block.text = 'HD Liquid Foundation';
    block.buttonLabel = 'R 349';
    block.href = '/shop';
  }
  if (type === 'footer') block.text = 'Profuse Beauty · Pretoria, South Africa · info@profusebeauty.co.za';
  return block;
}

export function renderEmailHtml(campaign: Partial<EmailCampaign>): string {
  const blocks = (campaign.blocks || [])
    .map((block) => {
      switch (block.type) {
        case 'header':
          return `<tr><td style="padding:24px;text-align:center;font-size:20px;letter-spacing:4px;color:#D4AF37;background:#0A0A0A;">${block.text || ''}</td></tr>`;
        case 'text':
          return `<tr><td style="padding:18px 28px;font-family:Georgia,serif;font-size:15px;line-height:1.7;color:#333;">${(block.text || '').replace(/\n/g, '<br/>')}</td></tr>`;
        case 'image':
          return block.imageUrl
            ? `<tr><td style="padding:12px 28px;"><img src="${block.imageUrl}" alt="" style="width:100%;display:block;"/></td></tr>`
            : '';
        case 'button':
          return `<tr><td style="padding:18px 28px;text-align:center;"><a href="${block.href || '#'}" style="display:inline-block;background:#D4AF37;color:#000;padding:12px 26px;text-decoration:none;font-weight:bold;font-size:13px;">${block.buttonLabel || 'Shop now'}</a></td></tr>`;
        case 'product':
          return `<tr><td style="padding:18px 28px;border-top:1px solid #eee;border-bottom:1px solid #eee;"><div style="font-size:14px;font-weight:bold;color:#111;">${block.text || 'Product'}</div><div style="font-size:13px;color:#777;margin-top:4px;">${block.buttonLabel || ''}</div><a href="${block.href || '#'}" style="color:#8a6d0b;font-size:12px;">View product →</a></td></tr>`;
        case 'divider':
          return `<tr><td style="padding:8px 28px;"><hr style="border:none;border-top:1px solid #eee;"/></td></tr>`;
        case 'spacer':
          return `<tr><td style="height:24px;"></td></tr>`;
        case 'footer':
          return `<tr><td style="padding:22px 28px;text-align:center;font-size:11px;color:#999;background:#faf7ef;">${block.text || ''}</td></tr>`;
        default:
          return '';
      }
    })
    .join('\n');
  return `<!doctype html><html><body style="margin:0;background:#f5f2ea;"><table role="presentation" width="100%" style="max-width:600px;margin:24px auto;background:#fff;border-collapse:collapse;">${blocks}</table></body></html>`;
}

const emptyCampaign = (): Partial<EmailCampaign> => ({
  name: 'Untitled campaign',
  subject: '',
  preheader: '',
  audience: 'All subscribers',
  status: 'draft',
  blocks: [{ id: uid('email'), type: 'header', text: 'PROFUSE BEAUTY' }],
});

export default function EmailBuilder() {
  const { items: campaigns, loading } = useCollection<EmailCampaign>('email_campaigns', 'createdAt', 'desc');
  const [editing, setEditing] = useState<Partial<EmailCampaign> | null>(null);
  const [saving, setSaving] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testSent, setTestSent] = useState('');

  const html = useMemo(() => (editing ? renderEmailHtml(editing) : ''), [editing]);

  const save = async () => {
    if (!editing?.name?.trim()) {
      alert('Name the campaign.');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) await saveDocument('email_campaigns', editing.id, editing as Record<string, unknown>);
      else await createDocument('email_campaigns', editing as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the campaign.');
    } finally {
      setSaving(false);
    }
  };

  const updateBlock = (id: string, patch: Partial<EmailBlock>) => {
    setEditing((current) =>
      current
        ? { ...current, blocks: (current.blocks || []).map((block) => (block.id === id ? { ...block, ...patch } : block)) }
        : current,
    );
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    setEditing((current) => {
      if (!current) return current;
      const blocks = [...(current.blocks || [])];
      const target = index + direction;
      if (target < 0 || target >= blocks.length) return current;
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...current, blocks };
    });
  };

  const sendTest = async () => {
    if (!editing || !testEmail.trim()) return;
    try {
      await createDocument('mail', {
        to: testEmail.trim(),
        message: {
          subject: editing.subject || editing.name || 'Profuse Beauty test',
          html,
        },
      });
      setTestSent('Queued through the Trigger Email extension.');
      setTestOpen(false);
      setTestEmail('');
    } catch (err) {
      console.error(err);
      setTestSent('Could not queue the email. Check Firestore mail rules.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Email builder"
        subtitle="Compose editorial campaigns from blocks, preview the real HTML, and queue a test send."
        action={<Btn onClick={() => setEditing(emptyCampaign())}><Plus className="h-4 w-4" /> New campaign</Btn>}
      />

      {testSent && <div className="rounded-md border border-[#D4AF37]/30 bg-[#D4AF37]/5 px-4 py-2 text-xs text-zinc-600">{testSent}</div>}

      {loading ? (
        <Spinner />
      ) : campaigns.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Mail className="h-10 w-10" />}
            title="No campaigns yet"
            message="Build a welcome email or a product drop announcement."
            action={<Btn onClick={() => setEditing(emptyCampaign())}><Plus className="h-4 w-4" /> New campaign</Btn>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((campaign) => (
            <Card key={campaign.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{campaign.name}</h3>
                  <p className="truncate text-xs text-zinc-500">{campaign.subject || 'No subject yet'}</p>
                </div>
                <StatusPill status={campaign.status} />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                  {campaign.blocks?.length || 0} blocks · {campaign.audience}
                </span>
                <div className="flex">
                  <IconBtn tone="gold" title="Edit" onClick={() => setEditing(campaign)}><Pencil className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Delete" tone="danger" onClick={async () => {
                    if (window.confirm('Delete this campaign?')) await removeDocument('email_campaigns', campaign.id);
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
        title={editing?.id ? 'Edit campaign' : 'New campaign'}
        size="xl"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn variant="outline" onClick={() => setTestOpen(true)}><Send className="h-4 w-4" /> Send test</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save campaign'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Campaign name">
                  <Input value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                </Field>
                <Field label="Audience">
                  <Input value={editing.audience || ''} onChange={(e) => setEditing({ ...editing, audience: e.target.value })} />
                </Field>
              </div>
              <Field label="Subject line">
                <Input value={editing.subject || ''} onChange={(e) => setEditing({ ...editing, subject: e.target.value })} />
              </Field>
              <Field label="Preheader">
                <Input value={editing.preheader || ''} onChange={(e) => setEditing({ ...editing, preheader: e.target.value })} />
              </Field>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Blocks</span>
                  <Badge>{editing.blocks?.length || 0}</Badge>
                </div>
                <div className="space-y-2">
                  {(editing.blocks || []).map((block, index) => (
                    <div key={block.id} className="rounded border border-zinc-200 bg-zinc-50/60 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-semibold capitalize text-zinc-700">{block.type}</span>
                        <div className="flex">
                          <IconBtn title="Move up" onClick={() => moveBlock(index, -1)}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                          <IconBtn title="Move down" onClick={() => moveBlock(index, 1)}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                          <IconBtn
                            title="Remove"
                            tone="danger"
                            onClick={() =>
                              setEditing((current) =>
                                current ? { ...current, blocks: (current.blocks || []).filter((b) => b.id !== block.id) } : current,
                              )
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </IconBtn>
                        </div>
                      </div>
                      {block.type !== 'divider' && block.type !== 'spacer' && (
                        <Textarea
                          rows={block.type === 'text' ? 3 : 2}
                          value={block.text || ''}
                          onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                          placeholder="Text"
                        />
                      )}
                      {(block.type === 'image') && (
                        <Input
                          className="mt-2"
                          value={block.imageUrl || ''}
                          onChange={(e) => updateBlock(block.id, { imageUrl: e.target.value })}
                          placeholder="Image URL"
                        />
                      )}
                      {(block.type === 'button' || block.type === 'product') && (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <Input
                            value={block.buttonLabel || ''}
                            onChange={(e) => updateBlock(block.id, { buttonLabel: e.target.value })}
                            placeholder={block.type === 'button' ? 'Button label' : 'Price label'}
                          />
                          <Input
                            value={block.href || ''}
                            onChange={(e) => updateBlock(block.id, { href: e.target.value })}
                            placeholder="https://…"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {BLOCKS.map((entry) => {
                    const Icon = entry.icon;
                    return (
                      <button
                        key={entry.type}
                        onClick={() =>
                          setEditing((current) =>
                            current ? { ...current, blocks: [...(current.blocks || []), newEmailBlock(entry.type)] } : current,
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded border border-dashed border-zinc-300 px-2.5 py-1.5 text-[11px] font-medium text-zinc-600 hover:border-[#D4AF37] hover:text-[#8a6d0b]"
                      >
                        <Icon className="h-3 w-3" /> {entry.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Live preview</div>
              <div className="overflow-hidden rounded border border-zinc-200 bg-[#f5f2ea] p-2">
                <div className="max-h-[560px] overflow-y-auto">
                  <div className="mx-auto max-w-[320px] scale-[0.92] bg-white shadow-sm">
                    <div dangerouslySetInnerHTML={{ __html: html.replace(/^<!doctype html><html><body[^>]*>/, '').replace(/<\/body><\/html>$/, '') }} />
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <Field label="Status">
                  <Select value={editing.status || 'draft'} onChange={(e) => setEditing({ ...editing, status: e.target.value as EmailCampaign['status'] })}>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="sent">Sent</option>
                  </Select>
                </Field>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={testOpen}
        onClose={() => setTestOpen(false)}
        title="Send a test email"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setTestOpen(false)}>Cancel</Btn>
            <Btn onClick={sendTest} disabled={!testEmail.trim()}>Queue test</Btn>
          </>
        }
      >
        <Field label="Recipient" hint="Queued in the mail collection for the Trigger Email extension.">
          <Input type="email" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
      </Modal>
    </div>
  );
}
