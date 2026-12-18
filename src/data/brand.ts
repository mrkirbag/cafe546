export type BrandColors = {
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  error: string;
};

export type BrandAssets = {
  logo: string;
  logoMark: string;
  favicon: string;
  loginBackground?: string;
};

export type BrandContact = {
  phone?: string;
  instagram?: string;
  address?: string;
  city?: string;
  country?: string;
  openingHour?: string; // Formato 24h 'HH:mm' (Hora Venezuela)
  closingHour?: string; // Formato 24h 'HH:mm' (Hora Venezuela)
};

export type BrandCurrency = {
  code: string;
  symbol: string;
  locale: string;
};

export type BrandTicket = {
  footer: string;
};

export type BrandDelivery = {
  readyWhatsAppMessage: string;
};

export type BrandConfig = {
  name: string;
  shortName: string;
  tagline: string;
  siteUrl: string;
  locale: string;
  currency: BrandCurrency;
  assets: BrandAssets;
  colors: BrandColors;
  contact: BrandContact;
  ticket: BrandTicket;
  delivery: BrandDelivery;
};

/**
 * Configuración white-label del cliente.
 * Para revender: cambia este archivo, `src/data/product-categories.ts`,
 * `src/data/order-modifiers.ts` y el .env, sin tocar el diseño del sistema.
 *
 * Assets en public/brand/ (logo.webp, favicon.webp, etc.)
 */
export const brand = {
  name: 'Café 546',
  shortName: 'C546',
  tagline: 'Siempre es buena hora para una pausa',
  siteUrl: 'https://cafe546sc.com',
  locale: 'es',

  currency: {
    code: 'USD',
    symbol: '$',
    locale: 'en-US',
  },

  assets: {
    logo: '/brand/logo.png',
    logoMark: '/brand/logo.png',
    favicon: '/brand/favicon.png',
    loginBackground: undefined,
  },

  colors: {
    primary: '#132B46',
    primaryForeground: '#F7F1E8',
    secondary: '#C7A35B',
    secondaryForeground: '#132B46',
    accent: '#C7A35B',
    background: '#F7F1E8',
    surface: '#FFFFFF',
    text: '#132B46',
    textMuted: '#5C6B7D',
    border: '#E5DDD0',
    success: '#2D6A4F',
    warning: '#C7A35B',
    error: '#B91C1C',
  },

  contact: {
    phone: '+58 414-2561874',
    instagram: '@cafe_546.sc',
    address: 'Centro de Negocios Táchira, Barrio Obrero',
    city: 'San Cristóbal',
    country: 'Venezuela',
    openingHour: '08:00',
    closingHour: '20:00',
  },

  ticket: {
    footer: '¡Gracias por su preferencia!',
  },

  delivery: {
    readyWhatsAppMessage:
      'Hola {customer_name}, tu pedido en {brand_name} ya está listo y será enviado en breve. ¡Gracias por tu preferencia!',
  },
} as const satisfies BrandConfig;

export function brandCssVariables(): Record<string, string> {
  return {
    '--color-primary': brand.colors.primary,
    '--color-primary-foreground': brand.colors.primaryForeground,
    '--color-secondary': brand.colors.secondary,
    '--color-secondary-foreground': brand.colors.secondaryForeground,
    '--color-accent': brand.colors.accent,
    '--color-background': brand.colors.background,
    '--color-surface': brand.colors.surface,
    '--color-text': brand.colors.text,
    '--color-text-muted': brand.colors.textMuted,
    '--color-border': brand.colors.border,
    '--color-success': brand.colors.success,
    '--color-warning': brand.colors.warning,
    '--color-error': brand.colors.error,
  };
}

export function brandCssVariablesStyle(): string {
  return `:root { ${Object.entries(brandCssVariables())
    .map(([key, value]) => `${key}: ${value}`)
    .join('; ')}; }`;
}
