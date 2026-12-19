import type { CollectionEntry } from 'astro:content';

type Client = NonNullable<CollectionEntry<'work'>['data']['client']>;

export interface DisplayClient {
  /** Plain description of the client, e.g. "a US fertility care provider". Clients are never named. */
  label: string;
}

/** Every component renders client identity through this helper. */
export function displayClient(entry: { data: { client?: Client } }): DisplayClient | undefined {
  const c = entry.data.client;
  return c ? { label: c.descriptor } : undefined;
}

/** Descriptor with a leading capital, for use at the start of a line. */
export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
