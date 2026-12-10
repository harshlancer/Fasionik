export type AnnouncementConfig = {
  enabled: boolean;
  dismissible: boolean;
  desktopText: string;
  mobileText: string;
  ctaLabel: string;
  ctaHref: string;
};

export type OfferItem = {
  id: string;
  tag: string;
  title: string;
  description: string;
  code?: string;
  ctaLabel: string;
  ctaHref: string;
};

export type StorefrontCmsConfig = {
  announcement: AnnouncementConfig;
  offers: OfferItem[];
};

export const DEFAULT_STOREFRONT_CMS: StorefrontCmsConfig = {
  announcement: {
    enabled: true,
    dismissible: true,
    desktopText: 'FASIONIK® DROP 001 IS LIVE · NOT MADE TO BLEND IN.',
    mobileText: 'FASIONIK® DROP 001 IS LIVE',
    ctaLabel: 'Explore Drop',
    ctaHref: '/collections/new-arrivals',
  },
  offers: [],
};
