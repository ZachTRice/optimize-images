#!/usr/bin/env node
import { optimizeImages } from './index.mjs'

const ALIASES = {
  '--dir': 'dir',
  '--url-prefix': 'urlPrefix',
  '--quality': 'quality',
  '--blur-width': 'blurWidth',
  '--blur-quality': 'blurQuality',
  '--out': 'out',
  '--format': 'format',
  '--export-name': 'exportName'
}
const NUMERIC = new Set(['quality', 'blurWidth', 'blurQuality'])

function parseArgs (argv) {
  const options = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '-h' || arg === '--help') { options.help = true; continue }
    const eq = arg.indexOf('=')
    const flag = eq === -1 ? arg : arg.slice(0, eq)
    const key = ALIASES[flag]
    if (!key) { console.error(`Unknown option: ${flag}`); process.exit(1) }
    const value = eq === -1 ? argv[++i] : arg.slice(eq + 1)
    options[key] = NUMERIC.has(key) ? Number(value) : value
  }
  if (options.out === 'none') { options.out = null }
  return options
}

const HELP = `optimize-images — convert PNG/JPEG to WebP + generate blur placeholders

Usage: optimize-images [options]

Options:
  --dir <path>          Source image directory        (default: public/images)
  --out <path|none>     Blur-map output file           (default: lib/image-blur.ts)
  --format <ts|js|json> Blur-map format                (default: ts)
  --export-name <name>  Export name for ts/js output   (default: imageBlurData)
  --url-prefix <prefix> Public URL prefix for keys      (default: /images)
  --quality <1-100>     WebP quality                    (default: 82)
  --blur-width <px>     Blur placeholder width          (default: 20)
  --blur-quality <1-100> Blur placeholder quality       (default: 20)
  -h, --help            Show this help
`

const options = parseArgs(process.argv.slice(2))
if (options.help) { process.stdout.write(HELP); process.exit(0) }

optimizeImages({ ...options, log: (m) => console.log(m) }).catch((err) => {
  console.error(err && err.message ? err.message : err)
  process.exit(1)
})
