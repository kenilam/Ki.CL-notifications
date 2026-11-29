const UNITS = {
  api: {
    address: '/api',
    env: 'KICL_API_CLIENT_URL',
  },
  design: {
    address: '/design',
    env: 'KICL_DESIGN_URL',
  },
  i18n: {
    address: '/i18n',
    env: 'KICL_I18N_URL',
  },
  notification: {
    address: '/notification',
    env: 'KICL_NOTIFICATION_URL',
  },
} as const;

export { UNITS };
