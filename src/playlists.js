/**
 * src/playlists.js — Ready-made Blind-Pin playlists and compact URL-safe
 * playlist encoder/decoder for shareable study links.
 * Zero circular imports; loaded natively as ESM.
 */

export const MAX_PLAYLIST_URL_LEN = 3800;
export const MAX_PLAYLIST_ITEMS = 50;

export const READY_PLAYLISTS = [
  {
    id: 'skull_base_foramina',
    titleKey: 'playlistSkullBase',
    title: 'Skull Base Foramina & Canals',
    description: 'High-yield foramina and canals of the sphenoid, occipital, and ethmoid bones.',
    items: [
      { region: 'head_neck', meshKey: 'FMA52736', pin: 'Optic canal' },
      { region: 'head_neck', meshKey: 'FMA52736', pin: 'Foramen rotundum (right)' },
      { region: 'head_neck', meshKey: 'FMA52736', pin: 'Foramen ovale (right)' },
      { region: 'head_neck', meshKey: 'FMA52736', pin: 'Foramen spinosum (right)' },
      { region: 'head_neck', meshKey: 'FMA52735', pin: 'Foramen magnum' },
      { region: 'head_neck', meshKey: 'FMA52740', pin: 'Cribriform plate' }
    ]
  },
  {
    id: 'maxilla_palatine',
    titleKey: 'playlistMaxillaPalatine',
    title: 'Maxilla & Palatine Landmarks',
    description: 'Key maxillary and palatine landmarks for infraorbital and palatal anesthesia.',
    items: [
      { region: 'head_neck', meshKey: 'FMA53649', pin: 'Infraorbital foramen, groove & canal' },
      { region: 'head_neck', meshKey: 'FMA53649', pin: 'Maxillary tuberosity' },
      { region: 'head_neck', meshKey: 'FMA53649', pin: 'Anterior nasal spine' },
      { region: 'head_neck', meshKey: 'FMA53649', pin: 'Palatine process' },
      { region: 'head_neck', meshKey: 'FMA53649', pin: 'Canine fossa & canine eminence' },
      { region: 'head_neck', meshKey: 'FMA53655', pin: 'Greater palatine foramen & canal' },
      { region: 'head_neck', meshKey: 'FMA53655', pin: 'Horizontal plate (posterior hard palate)' }
    ]
  },
  {
    id: 'mandible_dental',
    titleKey: 'playlistMandibleDental',
    title: 'Mandible & Dental Block Targets',
    description: 'Essential mandibular targets for IAN/mental blocks and TMJ orientation.',
    items: [
      { region: 'head_neck', meshKey: 'FMA52748', pin: 'Mandibular foramen' },
      { region: 'head_neck', meshKey: 'FMA52748', pin: 'Mental foramen' },
      { region: 'head_neck', meshKey: 'FMA52748', pin: 'Condylar process (head & neck)' },
      { region: 'head_neck', meshKey: 'FMA52748', pin: 'Coronoid process' },
      { region: 'head_neck', meshKey: 'FMA52748', pin: 'Alveolar process' },
      { region: 'head_neck', meshKey: 'FMA52748', pin: 'Mandibular notch' }
    ]
  },
  {
    id: 'temporal_middle_ear',
    titleKey: 'playlistTemporalEar',
    title: 'Temporal Bone & Middle Ear Landmarks',
    description: 'Acoustic meati, processes, and fossa landmarks of the temporal bone.',
    items: [
      { region: 'head_neck', meshKey: 'FMA52738', pin: 'External acoustic meatus' },
      { region: 'head_neck', meshKey: 'FMA52738', pin: 'Internal acoustic meatus' },
      { region: 'head_neck', meshKey: 'FMA52738', pin: 'Styloid process' },
      { region: 'head_neck', meshKey: 'FMA52738', pin: 'Mastoid process' },
      { region: 'head_neck', meshKey: 'FMA52738', pin: 'Zygomatic process' },
      { region: 'head_neck', meshKey: 'FMA52738', pin: 'Mandibular (glenoid) fossa & articular tubercle' }
    ]
  }
];

function toBase64Url(utf8Str) {
  const bytes = new TextEncoder().encode(utf8Str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64url) {
  const padded = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes a playlist into a compact URL-safe base64 string.
 * Stores compact keys: t (title), i (items: [region, meshKey, pin, cam?]).
 */
export function encodePlaylistParam(playlist) {
  if (!playlist || !Array.isArray(playlist.items) || playlist.items.length === 0) return null;
  const compact = {
    t: String(playlist.title || 'Blind-Pin Playlist').slice(0, 80),
    i: playlist.items.slice(0, MAX_PLAYLIST_ITEMS).map((it) => {
      const row = [
        String(it.region || 'head_neck'),
        String(it.meshKey || it.part || ''),
        String(it.pin || '')
      ];
      if (Array.isArray(it.cam) && it.cam.length === 6 && it.cam.every((n) => Number.isFinite(Number(n)))) {
        row.push(it.cam.map((n) => Number(Number(n).toFixed(3))));
      }
      return row;
    }).filter((row) => row[1] && row[2])
  };
  if (!compact.i.length) return null;
  try {
    const encoded = toBase64Url(JSON.stringify(compact));
    if (encoded.length > MAX_PLAYLIST_URL_LEN) return null;
    return encoded;
  } catch {
    return null;
  }
}

/**
 * Safely decodes a compact playlist param back into { id, title, items }.
 */
export function decodePlaylistParam(raw) {
  if (!raw || typeof raw !== 'string' || raw.length > MAX_PLAYLIST_URL_LEN + 200) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(raw));
    if (!parsed || !Array.isArray(parsed.i)) return null;
    const items = parsed.i.slice(0, MAX_PLAYLIST_ITEMS).map((row) => {
      if (Array.isArray(row)) {
        const item = {
          region: String(row[0] || 'head_neck'),
          meshKey: String(row[1] || ''),
          pin: String(row[2] || '')
        };
        if (Array.isArray(row[3]) && row[3].length === 6 && row[3].every((n) => Number.isFinite(Number(n)))) {
          item.cam = row[3].map(Number);
        }
        return item;
      }
      if (row && typeof row === 'object') {
        const item = {
          region: String(row.region || 'head_neck'),
          meshKey: String(row.meshKey || row.part || ''),
          pin: String(row.pin || '')
        };
        if (Array.isArray(row.cam) && row.cam.length === 6 && row.cam.every((n) => Number.isFinite(Number(n)))) {
          item.cam = row.cam.map(Number);
        }
        return item;
      }
      return null;
    }).filter((it) => it && it.meshKey && it.pin);
    if (!items.length) return null;
    return {
      id: 'shared_playlist',
      title: String(parsed.t || 'Shared Blind-Pin Playlist').slice(0, 80),
      items
    };
  } catch {
    return null;
  }
}

export function buildPlaylistShareUrl(originAndPath, playlist, lang = 'en') {
  const encoded = encodePlaylistParam(playlist);
  if (!encoded) return { ok: false, reason: 'too_long', url: '' };
  const params = new URLSearchParams();
  if (lang) params.set('lang', lang);
  params.set('playlist', encoded);
  const url = `${originAndPath}?${params.toString()}`;
  if (url.length > MAX_PLAYLIST_URL_LEN + 300) {
    return { ok: false, reason: 'too_long', url: '' };
  }
  return { ok: true, url, encoded };
}
