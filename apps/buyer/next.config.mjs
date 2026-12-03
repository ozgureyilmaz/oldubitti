export default {
  output: 'export',
  ...(process.env.NEXT_PUBLIC_OLDUBITTI_HOSTED === '1' ? { distDir:'dist' } : {}),
  poweredByHeader: false,
  devIndicators: false,
};
