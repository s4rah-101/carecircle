// Prepares dist for GitHub Pages, which has no rewrites: each page gets its own copy of
// index.html so a direct link opens, and 404.html catches anything else.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'

const pages = ['login', 'signup', 'together', 'tasks', 'appointments', 'journal', 'stories', 'circle', 'circle/new', 'circle/join', '404']
mkdirSync('dist/circle', { recursive: true })
for (const page of pages) copyFileSync('dist/index.html', `dist/${page}.html`)
writeFileSync('dist/.nojekyll', '')
