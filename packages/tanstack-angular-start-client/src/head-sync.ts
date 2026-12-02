export type HeadMatchLike = {
  meta?: Array<Record<string, unknown> | undefined>;
  links?: Array<Record<string, unknown> | undefined>;
};

const MANAGED_ATTR = 'data-tsr-head';

function getMetaKey(entry: Record<string, unknown>): string | null {
  if (typeof entry['name'] === 'string') return `name:${entry['name']}`;
  if (typeof entry['property'] === 'string')
    return `property:${entry['property']}`;
  if (typeof entry['httpEquiv'] === 'string')
    return `http-equiv:${entry['httpEquiv']}`;
  if (typeof entry['http-equiv'] === 'string')
    return `http-equiv:${entry['http-equiv']}`;
  return null;
}

function getLinkKey(entry: Record<string, unknown>): string | null {
  const rel = typeof entry['rel'] === 'string' ? entry['rel'] : '';
  const href = typeof entry['href'] === 'string' ? entry['href'] : '';
  if (!rel && !href) return null;
  return `${rel}:${href}`;
}

function attributeValue(value: unknown): string | null {
  if (value == null || value === false) return null;
  return value === true ? '' : String(value);
}

function setElementAttributes(
  el: Element,
  attrs: Record<string, unknown>,
): void {
  for (const [key, value] of Object.entries(attrs)) {
    const text = attributeValue(value);
    if (text === null) continue;
    const attrName =
      key === 'className' ? 'class' : key === 'httpEquiv' ? 'http-equiv' : key;
    el.setAttribute(attrName, text);
  }
}

export function syncDocumentHead(
  doc: Document,
  matches: ReadonlyArray<HeadMatchLike>,
): void {
  const head = doc.head;
  if (!head) return;

  let latestTitle: string | undefined;
  const metaEntries = new Map<string, Record<string, unknown>>();
  const linkEntries = new Map<string, Record<string, unknown>>();

  for (const match of matches) {
    if (Array.isArray(match.meta)) {
      for (const entry of match.meta) {
        if (!entry) continue;
        if ('title' in entry && typeof entry['title'] === 'string') {
          latestTitle = entry['title'];
          continue;
        }
        if ('charSet' in entry || 'charset' in entry) continue;
        const key = getMetaKey(entry);
        if (key) {
          metaEntries.set(key, entry);
        }
      }
    }

    if (Array.isArray(match.links)) {
      for (const entry of match.links) {
        if (!entry) continue;
        const key = getLinkKey(entry);
        if (key) {
          linkEntries.set(key, entry);
        }
      }
    }
  }

  if (latestTitle !== undefined && doc.title !== latestTitle) {
    doc.title = latestTitle;
  }

  // Reconcile managed <meta> tags
  const existingMetas = new Map<string, HTMLMetaElement>();
  for (const el of Array.from(
    head.querySelectorAll<HTMLMetaElement>(`meta[${MANAGED_ATTR}]`),
  )) {
    const key =
      el.getAttribute('name') != null
        ? `name:${el.getAttribute('name')}`
        : el.getAttribute('property') != null
          ? `property:${el.getAttribute('property')}`
          : el.getAttribute('http-equiv') != null
            ? `http-equiv:${el.getAttribute('http-equiv')}`
            : null;
    if (!key || !metaEntries.has(key)) {
      el.remove();
    } else {
      existingMetas.set(key, el);
    }
  }

  for (const [key, entry] of metaEntries) {
    let el = existingMetas.get(key);
    if (!el) {
      el = doc.createElement('meta');
      el.setAttribute(MANAGED_ATTR, '');
      head.appendChild(el);
    }
    setElementAttributes(el, entry);
  }

  // Reconcile managed <link> tags (never remove stylesheets to avoid FOUC)
  const existingLinks = new Map<string, HTMLLinkElement>();
  for (const el of Array.from(
    head.querySelectorAll<HTMLLinkElement>(`link[${MANAGED_ATTR}]`),
  )) {
    const rel = el.getAttribute('rel') ?? '';
    const href = el.getAttribute('href') ?? '';
    const key = `${rel}:${href}`;
    if (!linkEntries.has(key) && rel !== 'stylesheet') {
      el.remove();
    } else {
      existingLinks.set(key, el);
    }
  }

  for (const [key, entry] of linkEntries) {
    const existing = existingLinks.get(key);
    if (existing) {
      const media = attributeValue(entry['media']);
      if (media === null) {
        existing.removeAttribute('media');
      } else if (existing.getAttribute('media') !== media) {
        existing.media = media;
      }
      continue;
    }
    const rel = typeof entry['rel'] === 'string' ? entry['rel'] : '';
    const href = typeof entry['href'] === 'string' ? entry['href'] : '';
    // Avoid duplicating SSR-rendered or static links with the same rel+href
    const alreadyInHead = Array.from(
      head.querySelectorAll<HTMLLinkElement>('link'),
    ).some(
      (link) =>
        (link.getAttribute('rel') ?? '') === rel &&
        (link.getAttribute('href') ?? '') === href,
    );
    if (alreadyInHead) continue;

    const el = doc.createElement('link');
    el.setAttribute(MANAGED_ATTR, '');
    setElementAttributes(el, entry);
    head.appendChild(el);
  }
}
