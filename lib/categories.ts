export type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  image: string;
  sortOrder: number;
};

export const DEFAULT_CATEGORY_NAME = 'Uncategorized';

export const starterCategories: CategoryItem[] = [
  {
    id: 'cat-graphic-tees',
    name: 'Graphic Tees',
    slug: 'graphic-tees',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900',
    sortOrder: 1,
  },
  {
    id: 'cat-hoodies',
    name: 'Hoodies',
    slug: 'hoodies',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900',
    sortOrder: 2,
  },
  {
    id: 'cat-long-sleeves',
    name: 'Long Sleeves',
    slug: 'long-sleeves',
    image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=900',
    sortOrder: 3,
  },
  {
    id: 'cat-accessories',
    name: 'Accessories',
    slug: 'accessories',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=900',
    sortOrder: 4,
  },
];

export function inferCategoryFromName(
  productName: string,
  availableCategories: CategoryItem[]
): string {
  const lower = productName.trim().toLowerCase();
  if (!lower) return DEFAULT_CATEGORY_NAME;

  // 1. Direct match against any admin-defined category name
  for (const cat of availableCategories) {
    const c = cat.name.trim().toLowerCase();
    const singular = c.endsWith('s') ? c.slice(0, -1) : c;
    if (lower.includes(c) || (singular.length > 2 && lower.includes(singular))) {
      return cat.name;
    }
  }

  // 2. Common streetwear keyword inference mapped to available categories
  const keywordMap: [RegExp, string[]][] = [
    [/\b(hoodie|hooded|sweatshirt|pullover|zipper)\b/i, ['hoodies', 'hoodie']],
    [/\b(tee|t-shirt|tshirt|oversized tee)\b/i, ['graphic tees', 'tees', 't-shirts']],
    [/\b(long\s*sleeve|full\s*sleeve|ls)\b/i, ['long sleeves', 'long sleeve']],
    [/\b(tote|cap|beanie|bag|sock|belt|chain|accessor)\b/i, ['accessories', 'accessory']],
    [/\b(cargo|pant|trouser|jean|short|jogger|bottom)\b/i, ['bottoms', 'pants']],
    [/\b(jacket|coat|varsity|bomber|windbreaker|outerwear)\b/i, ['outerwear', 'jackets']],
  ];

  for (const [regex, candidates] of keywordMap) {
    if (regex.test(lower)) {
      const match = availableCategories.find((c) =>
        candidates.includes(c.name.trim().toLowerCase())
      );
      if (match) return match.name;
    }
  }

  return DEFAULT_CATEGORY_NAME;
}
