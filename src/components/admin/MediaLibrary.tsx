import React, { useMemo, useRef, useState } from 'react';
import { Copy, FolderOpen, Image as ImageIcon, Link2, Pencil, Search, Trash2, Upload, Check } from 'lucide-react';
import { deleteObject, getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { storage } from '../../lib/firebase';
import { useCollection, createDocument, saveDocument, removeDocument } from '../../lib/cms/hooks';
import type { MediaAsset } from '../../lib/cms/types';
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
} from './ui';

function formatBytes(size?: number): string {
  if (!size) return '—';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaLibrary() {
  const { items: assets, loading, error } = useCollection<MediaAsset>('media', 'createdAt', 'desc');
  const fileInput = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MediaAsset | null>(null);
  const [urlModal, setUrlModal] = useState(false);
  const [newUrl, setNewUrl] = useState({ name: '', url: '', folder: 'general' });

  const folders = useMemo(
    () => ['all', ...Array.from(new Set(assets.map((asset) => asset.folder).filter(Boolean) as string[]))],
    [assets],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return assets.filter((asset) => {
      const matchesFolder = folder === 'all' || asset.folder === folder;
      const matchesTerm =
        !term || [asset.name, asset.alt, asset.folder].some((value) => (value || '').toLowerCase().includes(term));
      return matchesFolder && matchesTerm;
    });
  }, [assets, search, folder]);

  const uploadFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const path = `media/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const objectRef = storageRef(storage, path);
        await uploadBytes(objectRef, file, { contentType: file.type });
        const url = await getDownloadURL(objectRef);
        await createDocument('media', {
          name: file.name,
          url,
          storagePath: path,
          contentType: file.type,
          size: file.size,
          folder: 'uploads',
          alt: '',
        });
      }
    } catch (err) {
      console.error(err);
      alert('Upload failed. Check Firebase Storage rules and your admin permissions.');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const copyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      window.prompt('Copy this URL', asset.url);
    }
  };

  const handleDelete = async (asset: MediaAsset) => {
    if (!window.confirm(`Delete “${asset.name}”?`)) return;
    try {
      if (asset.storagePath) {
        try {
          await deleteObject(storageRef(storage, asset.storagePath));
        } catch (err) {
          console.warn('Storage object already removed', err);
        }
      }
      await removeDocument('media', asset.id);
    } catch {
      alert('Could not delete this asset.');
    }
  };

  const addUrlAsset = async () => {
    if (!newUrl.url.trim()) return;
    await createDocument('media', {
      name: newUrl.name.trim() || newUrl.url.split('/').pop() || 'External asset',
      url: newUrl.url.trim(),
      folder: newUrl.folder.trim() || 'general',
      alt: '',
    });
    setUrlModal(false);
    setNewUrl({ name: '', url: '', folder: 'general' });
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Media library"
        subtitle="Every image used by pages, products, popups and emails lives here. Upload once, reuse anywhere."
        action={
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => setUrlModal(true)}>
              <Link2 className="h-4 w-4" /> Add from URL
            </Btn>
            <Btn onClick={() => fileInput.current?.click()} disabled={uploading}>
              <Upload className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload media'}
            </Btn>
            <input
              ref={fileInput}
              type="file"
              accept="image/*,video/mp4,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => uploadFiles(e.target.files)}
            />
          </div>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-zinc-100 px-4 py-3">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search media…" className="pl-9" />
          </div>
          <Select value={folder} onChange={(e) => setFolder(e.target.value)} className="w-auto">
            {folders.map((entry) => (
              <option key={entry} value={entry}>{entry === 'all' ? 'All folders' : entry}</option>
            ))}
          </Select>
          <span className="ml-auto text-xs text-zinc-500">{filtered.length} assets</span>
        </div>

        {loading ? (
          <Spinner />
        ) : error ? (
          <EmptyState title="Media could not be loaded" message={error} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ImageIcon className="h-10 w-10" />}
            title="No media yet"
            message="Upload an image, video or PDF to start the library."
            action={<Btn onClick={() => fileInput.current?.click()}><Upload className="h-4 w-4" /> Upload media</Btn>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filtered.map((asset) => (
              <div key={asset.id} className="group overflow-hidden rounded-md border border-zinc-200 bg-white">
                <div className="relative aspect-square bg-zinc-100">
                  {(asset.contentType || '').startsWith('video') ? (
                    <video src={asset.url} className="h-full w-full object-cover" muted />
                  ) : (
                    <img src={asset.url} alt={asset.alt || asset.name} className="h-full w-full object-cover" loading="lazy" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <button onClick={() => copyUrl(asset)} title="Copy URL" className="rounded bg-white/90 p-1.5 text-zinc-800 hover:bg-white">
                      {copiedId === asset.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    <button onClick={() => setEditing(asset)} title="Edit" className="rounded bg-white/90 p-1.5 text-zinc-800 hover:bg-white">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => handleDelete(asset)} title="Delete" className="rounded bg-white/90 p-1.5 text-red-600 hover:bg-white">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="truncate text-[11px] font-medium text-zinc-800">{asset.name}</div>
                  <div className="mt-1 flex items-center justify-between text-[9px] text-zinc-400">
                    <span>{formatBytes(asset.size)}</span>
                    {asset.folder && <Badge>{asset.folder}</Badge>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit media"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn
              onClick={async () => {
                if (!editing) return;
                await saveDocument('media', editing.id, {
                  name: editing.name,
                  alt: editing.alt || '',
                  folder: editing.folder || 'uploads',
                } as unknown as Record<string, unknown>);
                setEditing(null);
              }}
            >
              Save changes
            </Btn>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded border border-zinc-200 bg-zinc-100">
              <img src={editing.url} alt="" className="mx-auto max-h-56 object-contain" />
            </div>
            <Field label="File name">
              <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </Field>
            <Field label="Alt text" hint="Describe the image for accessibility and SEO.">
              <Input value={editing.alt || ''} onChange={(e) => setEditing({ ...editing, alt: e.target.value })} />
            </Field>
            <Field label="Folder">
              <Input value={editing.folder || ''} onChange={(e) => setEditing({ ...editing, folder: e.target.value })} />
            </Field>
            <Field label="Public URL">
              <div className="flex gap-2">
                <Input readOnly value={editing.url} />
                <Btn variant="outline" onClick={() => copyUrl(editing)}><Copy className="h-4 w-4" /></Btn>
              </div>
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={urlModal}
        onClose={() => setUrlModal(false)}
        title="Add media from URL"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setUrlModal(false)}>Cancel</Btn>
            <Btn onClick={addUrlAsset} disabled={!newUrl.url.trim()}>Add asset</Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Image URL">
            <Input value={newUrl.url} onChange={(e) => setNewUrl({ ...newUrl, url: e.target.value })} placeholder="https://…" />
          </Field>
          <Field label="Name">
            <Input value={newUrl.name} onChange={(e) => setNewUrl({ ...newUrl, name: e.target.value })} placeholder="Hero image" />
          </Field>
          <Field label="Folder">
            <Input value={newUrl.folder} onChange={(e) => setNewUrl({ ...newUrl, folder: e.target.value })} />
          </Field>
          {newUrl.url && (
            <div className="overflow-hidden rounded border border-zinc-200 bg-zinc-100">
              <img src={newUrl.url} alt="" className="mx-auto max-h-48 object-contain" />
            </div>
          )}
        </div>
      </Modal>

      <div className="flex items-center gap-2 text-xs text-zinc-500">
        <FolderOpen className="h-4 w-4" /> Files upload to Firebase Storage under <code>media/</code> and are indexed in Firestore.
      </div>
    </div>
  );
}
