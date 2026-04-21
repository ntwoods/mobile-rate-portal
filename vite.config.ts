import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function normalizeBasePath(value: string): string {
  const trimmed = String(value || '/').trim();
  if (!trimmed) {
    return '/';
  }
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const explicitBase = String(env.VITE_GITHUB_PAGES_BASE || env.VITE_BASE || '').trim();
  const repository = process.env.GITHUB_REPOSITORY || '';
  const repositoryName = repository.split('/')[1] || '';
  const isUserSiteRepo = repositoryName.toLowerCase().endsWith('.github.io');

  const githubPagesBase =
    process.env.GITHUB_ACTIONS === 'true' && repositoryName && !isUserSiteRepo
      ? `/${repositoryName}/`
      : '/';

  return {
    plugins: [react()],
    base: normalizeBasePath(explicitBase || githubPagesBase),
    build: {
      sourcemap: false,
      target: 'es2020',
      assetsDir: 'assets',
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom']
          }
        }
      }
    }
  };
});
