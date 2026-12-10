export type AdStripConfig = {
  enabled: boolean;
  mode: 'logo' | 'text' | 'image';
  text: string;
  image: string;
  link: string;
  theme: 'bone' | 'black' | 'lime';
};

export const DEFAULT_AD_STRIP: AdStripConfig = {
  enabled: true,
  mode: 'logo',
  text: 'FASIONIK® · DROP 001 SALE',
  image: '/fasionik-logo.png',
  link: '#shop',
  theme: 'bone',
};
