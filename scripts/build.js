// Copie les fichiers statiques dans dist/ (publication sur GitHub Pages).
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
for (const f of ['index.html', 'css', 'src']) {
  cpSync(f, `dist/${f}`, { recursive: true });
}
console.log('Build terminé : dist/');
