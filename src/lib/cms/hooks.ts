import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  type WhereFilterOp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { nowIso } from './types';

export interface CollectionState<T> {
  items: T[];
  loading: boolean;
  error: string | null;
}

export interface CollectionFilter {
  field: string;
  op: WhereFilterOp;
  value: unknown;
}

/**
 * Live Firestore collection subscription. Documents always carry an `id`.
 * Ordering and equality filters are optional because legacy collections
 * (products, orders) are not guaranteed to have every field on every document.
 */
export function useCollection<T extends { id: string }>(
  name: string,
  orderField?: string,
  direction: 'asc' | 'desc' = 'desc',
  filters: CollectionFilter[] = [],
): CollectionState<T> {
  const [state, setState] = useState<CollectionState<T>>({ items: [], loading: true, error: null });
  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    const base = collection(db, name);
    const parsedFilters = JSON.parse(filterKey) as CollectionFilter[];
    const constraints = [
      ...parsedFilters.map((filter) => where(filter.field, filter.op, filter.value)),
      ...(orderField ? [orderBy(orderField, direction)] : []),
    ];
    const ref = constraints.length ? query(base, ...constraints) : base;
    const unsubscribe = onSnapshot(
      ref,
      (snapshot) => {
        const items: T[] = [];
        snapshot.forEach((entry) => items.push({ id: entry.id, ...entry.data() } as T));
        setState({ items, loading: false, error: null });
      },
      (error) => {
        console.error(`[CMS] Failed to load ${name}:`, error);
        setState({ items: [], loading: false, error: error.message });
      },
    );
    return unsubscribe;
  }, [name, orderField, direction, filterKey]);

  return state;
}

export function useDocument<T extends { id: string }>(name: string, id: string | null) {
  const [item, setItem] = useState<T | null>(null);
  const [loading, setLoading] = useState(Boolean(id));

  useEffect(() => {
    if (!id) {
      setItem(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    return onSnapshot(
      doc(db, name, id),
      (snapshot) => {
        setItem(snapshot.exists() ? ({ id: snapshot.id, ...snapshot.data() } as T) : null);
        setLoading(false);
      },
      (error) => {
        console.error(`[CMS] Failed to load ${name}/${id}:`, error);
        setLoading(false);
      },
    );
  }, [name, id]);

  return { item, loading };
}

export async function createDocument(name: string, data: Record<string, unknown>): Promise<string> {
  const stamp = nowIso();
  const ref = await addDoc(collection(db, name), { ...data, createdAt: data.createdAt ?? stamp, updatedAt: stamp });
  return ref.id;
}

export async function saveDocument(
  name: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  await setDoc(doc(db, name, id), { ...data, id, updatedAt: nowIso() }, { merge: true });
}

export async function removeDocument(name: string, id: string): Promise<void> {
  await deleteDoc(doc(db, name, id));
}

/** Increment-friendly, optimistic like toggle for testimonials. */
export function useTestimonialLikes() {
  const [busy, setBusy] = useState<string | null>(null);
  const toggleLike = async (testimonialId: string, currentlyLiked: boolean) => {
    setBusy(testimonialId);
    try {
      const { increment, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, 'testimonials', testimonialId), {
        likes: increment(currentlyLiked ? -1 : 1),
      });
    } finally {
      setBusy(null);
    }
  };
  return { busy, toggleLike };
}
