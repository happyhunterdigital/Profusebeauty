import React, { useEffect, useMemo } from 'react';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { useCollection } from '../../lib/cms/hooks';
import type { CmsPage, PageBlock } from '../../lib/cms/types';
import Testimonials from '../Testimonials';

function embedUrl(url?: string): string | null {
  if (!url) return null;
  const youtube = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return url;
}

function Block({ block }: { block: PageBlock }) {
  switch (block.type) {
    case 'heading':
      return <h2 className="font-serif text-3xl font-light leading-tight text-white sm:text-4xl">{block.text}</h2>;
    case 'paragraph':
      return <p className="text-[15px] leading-[1.9] tracking-wide text-zinc-300">{block.text}</p>;
    case 'image':
      return block.imageUrl ? (
        <figure className="space-y-2">
          <img src={block.imageUrl} alt={block.caption || ''} className="w-full rounded-sm object-cover" />
          {block.caption && <figcaption className="text-[11px] uppercase tracking-widest text-zinc-500">{block.caption}</figcaption>}
        </figure>
      ) : null;
    case 'cta':
      return (
        <div className="flex flex-col items-start gap-3 border-l border-[#D4AF37]/50 pl-5">
          {block.text && <p className="text-sm text-zinc-300">{block.text}</p>}
          <a
            href={block.href || '/'}
            className="inline-flex items-center gap-2 rounded-sm bg-[#D4AF37] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-black hover:bg-[#e2c45c]"
          >
            {block.buttonLabel || 'Shop now'} <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      );
    case 'video': {
      const src = embedUrl(block.href);
      return src ? (
        <div className="aspect-video overflow-hidden rounded-sm border border-white/10 bg-black">
          <iframe src={src} title="Embedded video" allowFullScreen className="h-full w-full" />
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-zinc-500"><Play className="h-4 w-4" /> No video URL set.</div>
      );
    }
    case 'html':
      return <div className="prose-invert text-sm leading-relaxed text-zinc-300" dangerouslySetInnerHTML={{ __html: block.html || '' }} />;
    case 'divider':
      return <hr className="border-white/10" />;
    case 'testimonials':
      return <Testimonials isDarkMode />;
    default:
      return null;
  }
}

export default function DynamicPage({ slug }: { slug: string }) {
  const { items: pages, loading } = useCollection<CmsPage>('pages', undefined, 'desc', [
    { field: 'slug', op: '==', value: slug },
    { field: 'status', op: '==', value: 'published' },
  ]);

  const page = useMemo(
    () => pages.find((entry) => entry.slug === slug && entry.status === 'published') || null,
    [pages, slug],
  );

  useEffect(() => {
    if (!page) return;
    document.title = page.seoTitle || `${page.title} | Profuse Beauty`;
    const description = page.seoDescription || page.excerpt;
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }
    return () => {
      document.title = 'Profuse Beauty | HD Makeup for South African Skin';
    };
  }, [page]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0F] text-sm text-zinc-500">
        Loading…
      </div>
    );
  }

  if (!page) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#0A0A0F] px-6 text-center text-white">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#D4AF37]">404</span>
        <h1 className="font-serif text-4xl font-light">This page has wandered off.</h1>
        <p className="max-w-md text-sm text-zinc-400">
          The page <code className="text-zinc-300">/{slug}</code> doesn't exist or is no longer published.
        </p>
        <a href="/" className="inline-flex items-center gap-2 rounded-sm bg-[#D4AF37] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-black">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to the store
        </a>
      </div>
    );
  }

  return (
    <article className="min-h-screen bg-[#0A0A0F] text-white">
      {page.heroImage && (
        <div className="relative h-[38vh] min-h-[240px] overflow-hidden sm:h-[48vh]">
          <img src={page.heroImage} alt="" className="h-full w-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0F] via-[#0A0A0F]/30 to-transparent" />
        </div>
      )}
      <div className={`mx-auto max-w-3xl px-5 sm:px-8 ${page.heroImage ? '-mt-24 relative' : 'pt-28'}`}>
        <div className="mb-10 space-y-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#D4AF37]">Profuse Beauty</span>
          <h1 className="font-serif text-4xl font-light leading-tight sm:text-5xl">{page.title}</h1>
          {page.excerpt && <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">{page.excerpt}</p>}
        </div>
        <div className="space-y-10 pb-24">
          {(page.blocks || []).map((block) => (
            <Block key={block.id} block={block} />
          ))}
          {(!page.blocks || page.blocks.length === 0) && (
            <p className="text-sm text-zinc-500">This page has no content blocks yet.</p>
          )}
        </div>
      </div>
    </article>
  );
}
