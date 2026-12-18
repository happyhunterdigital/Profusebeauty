import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileText,
  Heading2,
  Image as ImageIcon,
  Link2,
  MousePointerClick,
  Pencil,
  Plus,
  Quote,
  Search,
  Trash2,
  Type,
} from 'lucide-react';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import {
  type CmsPage,
  type PageBlock,
  type PageBlockType,
  slugify,
  uid,
} from '../../lib/cms/types';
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
  Table,
  Textarea,
} from './ui';

const BLOCK_LABELS: Record<PageBlockType, string> = {
  heading: 'Heading',
  paragraph: 'Paragraph',
  image: 'Image',
  cta: 'Call to action',
  video: 'Video embed',
  html: 'Custom HTML',
  divider: 'Divider',
  testimonials: 'Testimonials',
};

const BLOCK_ICONS: Record<PageBlockType, React.ComponentType<{ className?: string }>> = {
  heading: Heading2,
  paragraph: Type,
  image: ImageIcon,
  cta: MousePointerClick,
  video: Link2,
  html: Quote,
  divider: Type,
  testimonials: Quote,
};

function newBlock(type: PageBlockType): PageBlock {
  const base: PageBlock = { id: uid('block'), type };
  if (type === 'heading') base.text = 'A new heading';
  if (type === 'paragraph') base.text = 'Write your story here.';
  if (type === 'cta') {
    base.text = 'Ready when you are.';
    base.buttonLabel = 'Shop now';
    base.href = '/';
  }
  if (type === 'image') base.imageUrl = '';
  if (type === 'html') base.html = '<p>Custom HTML</p>';
  return base;
}

const emptyPage = (): Partial<CmsPage> => ({
  title: '',
  slug: '',
  status: 'draft',
  excerpt: '',
  blocks: [],
  seoTitle: '',
  seoDescription: '',
});

export default function PagesManager() {
  const { items: pages, loading, error } = useCollection<CmsPage>('pages', 'updatedAt', 'desc');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<CmsPage> | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return pages;
    return pages.filter((page) =>
      [page.title, page.slug, page.status].some((value) => (value || '').toLowerCase().includes(term)),
    );
  }, [pages, search]);

  const openNew = () => setEditing(emptyPage());

  const handleSave = async () => {
    if (!editing?.title?.trim()) {
      alert('Give the page a title first.');
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...editing,
        slug: editing.slug?.trim() || slugify(editing.title),
        blocks: editing.blocks || [],
      };
      if (editing.id) await saveDocument('pages', editing.id, data as Record<string, unknown>);
      else await createDocument('pages', data as Record<string, unknown>);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the page.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (page: CmsPage) => {
    if (!window.confirm(`Delete “${page.title}”?`)) return;
    await removeDocument('pages', page.id);
  };

  const updateBlock = (blockId: string, patch: Partial<PageBlock>) => {
    setEditing((current) =>
      current
        ? {
            ...current,
            blocks: (current.blocks || []).map((block) => (block.id === blockId ? { ...block, ...patch } : block)),
          }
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

  const removeBlock = (blockId: string) => {
    setEditing((current) =>
      current ? { ...current, blocks: (current.blocks || []).filter((block) => block.id !== blockId) } : current,
    );
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Pages"
        subtitle="Create marketing pages, policy pages and landing pages. They render on the storefront at /{slug}."
        action={<Btn onClick={openNew}><Plus className="h-4 w-4" /> Add page</Btn>}
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card><EmptyState title="Pages could not be loaded" message={error} /></Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search pages…" className="pl-9" />
            </div>
            <span className="text-xs text-zinc-500">{filtered.length} pages</span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-10 w-10" />}
              title="No pages yet"
              message="Add a page to publish a new storefront route."
              action={<Btn onClick={openNew}><Plus className="h-4 w-4" /> Add page</Btn>}
            />
          ) : (
            <Table head={['Page', 'Slug', 'Blocks', 'Status', '']}>
              {filtered.map((page) => (
                <tr key={page.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{page.title}</div>
                    {page.excerpt && <div className="max-w-sm truncate text-xs text-zinc-500">{page.excerpt}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">/{page.slug}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{page.blocks?.length || 0}</td>
                  <td className="px-4 py-3"><StatusPill status={page.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {page.status === 'published' && (
                      <IconBtn title="View" onClick={() => window.open(`/${page.slug}`, '_blank')}>
                        <ExternalLink className="h-4 w-4" />
                      </IconBtn>
                    )}
                    <IconBtn tone="gold" title="Edit" onClick={() => setEditing(page)}>
                      <Pencil className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn tone="danger" title="Delete" onClick={() => handleDelete(page)}>
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit page' : 'New page'}
        subtitle="Compose with blocks; the storefront renders them in order."
        size="xl"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save page'}</Btn>
          </>
        }
      >
        {editing && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Page title">
                  <Input
                    value={editing.title || ''}
                    onChange={(e) =>
                      setEditing((current) =>
                        current
                          ? {
                              ...current,
                              title: e.target.value,
                              slug: current.slug ? current.slug : slugify(e.target.value),
                            }
                          : current,
                      )
                    }
                    placeholder="About Profuse"
                  />
                </Field>
                <Field label="Slug" hint="Public URL path">
                  <Input
                    value={editing.slug || ''}
                    onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                    placeholder="about"
                  />
                </Field>
              </div>
              <Field label="Excerpt">
                <Textarea
                  rows={2}
                  value={editing.excerpt || ''}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  placeholder="Short summary used in listings and social previews."
                />
              </Field>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Content blocks</span>
                  <Badge>{editing.blocks?.length || 0} blocks</Badge>
                </div>

                <div className="space-y-3">
                  {(editing.blocks || []).map((block, index) => {
                    const Icon = BLOCK_ICONS[block.type];
                    return (
                      <div key={block.id} className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="flex items-center gap-2 text-xs font-semibold text-zinc-700">
                            <Icon className="h-3.5 w-3.5 text-[#D4AF37]" /> {BLOCK_LABELS[block.type]}
                          </span>
                          <div className="flex">
                            <IconBtn title="Move up" onClick={() => moveBlock(index, -1)}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                            <IconBtn title="Move down" onClick={() => moveBlock(index, 1)}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                            <IconBtn title="Remove" tone="danger" onClick={() => removeBlock(block.id)}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
                          </div>
                        </div>

                        {(block.type === 'heading' || block.type === 'paragraph' || block.type === 'cta') && (
                          <Textarea
                            rows={block.type === 'paragraph' ? 4 : 2}
                            value={block.text || ''}
                            onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                            placeholder="Block text"
                          />
                        )}
                        {block.type === 'image' && (
                          <div className="space-y-2">
                            <Input
                              value={block.imageUrl || ''}
                              onChange={(e) => updateBlock(block.id, { imageUrl: e.target.value })}
                              placeholder="Image URL (from Media Library)"
                            />
                            <Input
                              value={block.caption || ''}
                              onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                              placeholder="Caption (optional)"
                            />
                          </div>
                        )}
                        {block.type === 'cta' && (
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <Input
                              value={block.buttonLabel || ''}
                              onChange={(e) => updateBlock(block.id, { buttonLabel: e.target.value })}
                              placeholder="Button label"
                            />
                            <Input
                              value={block.href || ''}
                              onChange={(e) => updateBlock(block.id, { href: e.target.value })}
                              placeholder="/shop"
                            />
                          </div>
                        )}
                        {block.type === 'video' && (
                          <Input
                            value={block.href || ''}
                            onChange={(e) => updateBlock(block.id, { href: e.target.value })}
                            placeholder="YouTube / Vimeo embed URL"
                          />
                        )}
                        {block.type === 'html' && (
                          <Textarea
                            rows={5}
                            className="font-mono text-xs"
                            value={block.html || ''}
                            onChange={(e) => updateBlock(block.id, { html: e.target.value })}
                            placeholder="<p>Raw HTML</p>"
                          />
                        )}
                        {block.type === 'divider' && <p className="text-xs text-zinc-400">A thin editorial rule.</p>}
                        {block.type === 'testimonials' && <p className="text-xs text-zinc-400">Embeds the published testimonials carousel.</p>}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {(Object.keys(BLOCK_LABELS) as PageBlockType[]).map((type) => {
                    const Icon = BLOCK_ICONS[type];
                    return (
                      <button
                        key={type}
                        onClick={() =>
                          setEditing((current) =>
                            current ? { ...current, blocks: [...(current.blocks || []), newBlock(type)] } : current,
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded border border-dashed border-zinc-300 px-2.5 py-1.5 text-[11px] font-medium text-zinc-600 hover:border-[#D4AF37] hover:text-[#8a6d0b]"
                      >
                        <Icon className="h-3 w-3" /> {BLOCK_LABELS[type]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <Field label="Status">
                <Select
                  value={editing.status || 'draft'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as CmsPage['status'] })}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
              <Field label="Hero image URL">
                <Input
                  value={editing.heroImage || ''}
                  onChange={(e) => setEditing({ ...editing, heroImage: e.target.value })}
                  placeholder="https://…"
                />
              </Field>
              <Field label="SEO title">
                <Input value={editing.seoTitle || ''} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} />
              </Field>
              <Field label="SEO description">
                <Textarea rows={3} value={editing.seoDescription || ''} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} />
              </Field>

              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
                <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Live preview</div>
                <div className="max-h-72 space-y-3 overflow-y-auto rounded bg-white p-3">
                  {editing.heroImage && <img src={editing.heroImage} alt="" className="h-24 w-full rounded object-cover" />}
                  {(editing.blocks || []).map((block) => {
                    if (block.type === 'heading') return <h3 key={block.id} className="font-serif text-lg">{block.text}</h3>;
                    if (block.type === 'paragraph') return <p key={block.id} className="text-xs leading-relaxed text-zinc-600">{block.text}</p>;
                    if (block.type === 'image') return block.imageUrl ? <img key={block.id} src={block.imageUrl} alt="" className="w-full rounded" /> : null;
                    if (block.type === 'cta')
                      return (
                        <div key={block.id} className="space-y-1">
                          <p className="text-xs text-zinc-600">{block.text}</p>
                          <span className="inline-block rounded bg-[#D4AF37] px-3 py-1 text-[10px] font-bold text-black">
                            {block.buttonLabel || 'Shop now'}
                          </span>
                        </div>
                      );
                    if (block.type === 'divider') return <hr key={block.id} className="border-zinc-200" />;
                    if (block.type === 'html')
                      return <div key={block.id} className="text-xs text-zinc-500" dangerouslySetInnerHTML={{ __html: block.html || '' }} />;
                    return null;
                  })}
                  {!editing.blocks?.length && <p className="text-xs text-zinc-400">Add blocks to see them here.</p>}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
