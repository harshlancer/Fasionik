export type Product = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAt?: number;
  category: string;
  description: string;
  images: string[];
  colors: string[];
  sizes: string[];
  tags: string[];
  featured: boolean;
  status: 'active' | 'draft';
  sku: string;
  provider: string;
  providerUrl: string;
  stock: number;
};

export function isVideoUrl(url: string): boolean {
  if (!url) return false;
  return /^data:video\//i.test(url) || /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url);
}

export const starterProducts: Product[] = [
  {
    id: 'p1',
    name: 'Afterglow Oversized Tee',
    slug: 'afterglow-oversized-tee',
    price: 1499,
    compareAt: 1899,
    category: 'Graphic tees',
    description:
      '260 GSM combed cotton jersey with a drop-shoulder boxy silhouette and subtle neon-lime back hit. Pre-shrunk for everyday rotation.',
    images: [
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1000',
      'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=1000',
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=1000',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=1000',
    ],
    colors: ['Washed black', 'Bone'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['minimal', 'everyday', 'graphic', 'oversized'],
    featured: true,
    status: 'active',
    sku: 'FK-TEE-001',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 24,
  },
  {
    id: 'p2',
    name: 'Offline Club Heavyweight Hoodie',
    slug: 'offline-club-hoodie',
    price: 2999,
    compareAt: 3499,
    category: 'Hoodies',
    description:
      '420 GSM French terry fleece with a double-lined hood, kangaroo pocket, and tonal embroidery. Built for late-night studio sessions.',
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=1000',
      'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=1000',
      'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=1000',
      'https://images.unsplash.com/photo-1509942774463-acf339cf8785?w=1000',
    ],
    colors: ['Charcoal', 'Ash'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['hoodie', 'streetwear', 'cozy', 'heavyweight'],
    featured: true,
    status: 'active',
    sku: 'FK-HOOD-002',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 15,
  },
  {
    id: 'p3',
    name: 'No Signal Long Sleeve',
    slug: 'no-signal-long-sleeve',
    price: 1899,
    category: 'Long sleeves',
    description:
      'Relaxed 240 GSM long sleeve with ribbed cuffs and understated sleeve typography. Designed to layer cleanly under vests or jackets.',
    images: [
      'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=1000',
      'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=1000',
      'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=1000',
      'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1000',
    ],
    colors: ['Faded black', 'Cloud'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['long sleeve', 'minimal', 'layering'],
    featured: false,
    status: 'active',
    sku: 'FK-LS-003',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 18,
  },
  {
    id: 'p4',
    name: 'Static Bloom Canvas Tote',
    slug: 'static-bloom-tote',
    price: 999,
    category: 'Accessories',
    description:
      '14 oz heavy cotton canvas carry-all with reinforced shoulder straps, interior key clip, and screen-printed Fasionik graphic.',
    images: [
      'https://images.unsplash.com/photo-1544816155-12df9643f363?w=1000',
      'https://images.unsplash.com/photo-1597484661643-2f5fef640dd9?w=1000',
      'https://images.unsplash.com/photo-1591561954557-26941169b49e?w=1000',
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=1000',
    ],
    colors: ['Natural'],
    sizes: ['One size'],
    tags: ['tote', 'accessory', 'canvas'],
    featured: false,
    status: 'active',
    sku: 'FK-TOTE-004',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 30,
  },
  {
    id: 'p5',
    name: 'Night Shift Cargo Pant',
    slug: 'night-shift-cargo-pant',
    price: 3499,
    compareAt: 3999,
    category: 'Bottoms',
    description:
      'Wide-leg utility cargo cut from ripstop cotton twill with articulated knees, 6 gusseted pockets, and adjustable ankle toggles.',
    images: [
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=1000',
      'https://images.unsplash.com/photo-1542272604-787c3835535d?w=1000',
      'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=1000',
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=1000',
    ],
    colors: ['Pitch black', 'Olive drab'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['cargo', 'bottoms', 'utility', 'wide leg'],
    featured: true,
    status: 'active',
    sku: 'FK-CARGO-005',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 12,
  },
  {
    id: 'p6',
    name: 'Acid Lime Varsity Cap',
    slug: 'acid-lime-varsity-cap',
    price: 1199,
    category: 'Accessories',
    description:
      '6-panel unstructured brushed twill cap featuring raised FK emblem embroidery in neon lime and an antique metal strapback.',
    images: [
      'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=1000',
      'https://images.unsplash.com/photo-1521369909029-2afed882baee?w=1000',
      'https://images.unsplash.com/photo-1556306535-0f09a537f0a3?w=1000',
      'https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?w=1000',
    ],
    colors: ['Jet black', 'Lime'],
    sizes: ['One size'],
    tags: ['cap', 'accessory', 'headwear'],
    featured: false,
    status: 'active',
    sku: 'FK-CAP-006',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 22,
  },
  {
    id: 'p7',
    name: 'Frequency Zip-Up Jacket',
    slug: 'frequency-zip-up-jacket',
    price: 3999,
    category: 'Outerwear',
    description:
      'Cropped boxy workwear jacket with matte two-way metal zipper, quilted interior lining, and contrast lime stitching.',
    images: [
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=1000',
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=1000',
      'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=1000',
      'https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=1000',
    ],
    colors: ['Obsidian', 'Slate'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['jacket', 'outerwear', 'workwear'],
    featured: true,
    status: 'active',
    sku: 'FK-JKT-007',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 9,
  },
  {
    id: 'p8',
    name: 'Late Train Boxy Sweatshirt',
    slug: 'late-train-boxy-sweatshirt',
    price: 2499,
    category: 'Hoodies',
    description:
      '380 GSM garment-dyed crewneck sweatshirt with vintage enzyme wash and clean chest wordmark print.',
    images: [
      'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=1000',
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=1000',
      'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=1000',
      'https://images.unsplash.com/photo-1509942774463-acf339cf8785?w=1000',
    ],
    colors: ['Washed ash', 'Black'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['sweatshirt', 'crewneck', 'boxy'],
    featured: false,
    status: 'active',
    sku: 'FK-SW-008',
    provider: 'Manual / TBD',
    providerUrl: '',
    stock: 16,
  },
];
