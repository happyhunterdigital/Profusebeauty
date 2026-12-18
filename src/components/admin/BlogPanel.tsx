import React, { useMemo, useState } from 'react';
import { FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import type { BlogPost } from '../../types';
import BlogEditor from '../editors/BlogEditor';
import {
  Btn,
  Card,
  EmptyState,
  IconBtn,
  Input,
  SectionTitle,
  Spinner,
  StatusPill,
  Table,
} from './ui';

export default function BlogPanel() {
  const { items: posts, loading, error } = useCollection<BlogPost>('blog_posts', 'date', 'desc');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<BlogPost> | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return posts;
    return posts.filter((post) =>
      [post.title, post.slug, post.author, post.category].some((value) =>
        (value || '').toLowerCase().includes(term),
      ),
    );
  }, [posts, search]);

  const handleSave = async (data: Partial<BlogPost>) => {
    setSaving(true);
    try {
      if (data.id) await saveDocument('blog_posts', data.id, data as Record<string, unknown>);
      else await createDocument('blog_posts', { ...data, date: data.date || new Date().toISOString().slice(0, 10) });
      setEditorOpen(false);
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert('Could not save the post.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    if (!window.confirm(`Delete “${post.title}”?`)) return;
    await removeDocument('blog_posts', post.id);
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Blog"
        subtitle="Editorial posts rendered by the public journal at /blog."
        action={
          <Btn
            onClick={() => {
              setEditing({
                title: '',
                slug: '',
                content: '',
                coverImage: '',
                author: 'Admin',
                date: new Date().toISOString().slice(0, 10),
              });
              setEditorOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New post
          </Btn>
        }
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <Card><EmptyState title="Blog posts could not be loaded" message={error} /></Card>
      ) : (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search posts…" className="pl-9" />
            </div>
            <span className="text-xs text-zinc-500">{filtered.length} posts</span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={<FileText className="h-10 w-10" />} title="No posts yet" message="Write your first journal entry." />
          ) : (
            <Table head={['Title', 'Author', 'Date', 'Status', '']}>
              {filtered.map((post) => (
                <tr key={post.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{post.title}</div>
                    <div className="font-mono text-[10px] text-zinc-400">/blog/{post.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{post.author}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{post.date}</td>
                  <td className="px-4 py-3"><StatusPill status={post.status || 'published'} /></td>
                  <td className="px-4 py-3 text-right">
                    <IconBtn tone="gold" title="Edit" onClick={() => { setEditing(post); setEditorOpen(true); }}>
                      <Pencil className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn tone="danger" title="Delete" onClick={() => handleDelete(post)}>
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      {editorOpen && editing && (
        <BlogEditor
          post={editing}
          saving={saving}
          onClose={() => { setEditorOpen(false); setEditing(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
