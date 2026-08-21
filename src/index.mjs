import sharp from 'sharp'
import { readdir, writeFile, stat, mkdir } from 'node:fs/promises'
import { join, basename, extname, dirname } from 'node:path'
import { serializeBlurMap } from './serialize.mjs'

export { serializeBlurMap }

/**
 * @typedef {Object} OptimizeOptions
 * @property {string} [dir='public/images']   Directory to scan for PNG/JPEG.
 * @property {string} [urlPrefix='/images']    Public URL prefix used as blur-map keys.
 * @property {number} [quality=82]             WebP quality for full-size output.
 * @property {number} [blurWidth=20]           Width (px) of the blur placeholder.
 * @property {number} [blurQuality=20]         WebP quality for the blur placeholder.
 * @property {string|null} [out='lib/image-blur.ts'] Where to write the blur map (null = don't write).
 * @property {('ts'|'js'|'json')} [format='ts'] Output format for the blur map.
 * @property {string} [exportName='imageBlurData'] Export name for ts/js output.
 * @property {(message: string) => void} [log] Progress logger.
 */

/**
 * Convert every PNG/JPEG in `dir` to WebP and generate a base64 blur placeholder
 * for each (for `next/image` `placeholder="blur"`, or any consumer).
 *
 * @param {OptimizeOptions} [options]
 * @returns {Promise<{ blur: Record<string,string>, results: Array<{ file: string, webp: string, origBytes: number, webpBytes: number }> }>}
 */
export async function optimizeImages (options = {}) {
  const {
    dir = 'public/images',
    urlPrefix = '/images',
    quality = 82,
    blurWidth = 20,
    blurQuality = 20,
    out = 'lib/image-blur.ts',
    format = 'ts',
    exportName = 'imageBlurData',
    log = () => {}
  } = options

  const prefix = String(urlPrefix).replace(/\/$/, '')

  const writeBlurMap = async (map) => {
    if (!out || format === 'none') return
    await mkdir(dirname(out), { recursive: true })
    await writeFile(out, serializeBlurMap(map, format, exportName), 'utf8')
    log(`Wrote ${out}`)
  }

  let entries
  try {
    entries = await readdir(dir)
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      log(`Source directory ${dir} does not exist, nothing to do.`)
      await writeBlurMap({})
      return { blur: {}, results: [] }
    }
    throw err
  }
  const sources = entries.filter((f) => /\.(png|jpe?g)$/i.test(f)).sort()

  if (sources.length === 0) {
    log(`No PNG/JPEG files found in ${dir}, nothing to do.`)
    await writeBlurMap({})
    return { blur: {}, results: [] }
  }

  const blur = {}
  const results = []

  for (const file of sources) {
    const input = join(dir, file)
    const name = basename(file, extname(file))
    const webpOut = join(dir, `${name}.webp`)

    await sharp(input).webp({ quality }).toFile(webpOut)

    const blurBuffer = await sharp(input).resize(blurWidth).webp({ quality: blurQuality }).toBuffer()
    blur[`${prefix}/${name}.webp`] = `data:image/webp;base64,${blurBuffer.toString('base64')}`

    const [{ size: origBytes }, { size: webpBytes }] = await Promise.all([stat(input), stat(webpOut)])
    results.push({ file, webp: `${name}.webp`, origBytes, webpBytes })

    const saved = origBytes > 0 ? Math.round(((origBytes - webpBytes) / origBytes) * 100) : 0
    log(`✓ ${file} -> ${name}.webp  (${Math.round(origBytes / 1024)}KB -> ${Math.round(webpBytes / 1024)}KB, -${saved}%)`)
  }

  await writeBlurMap(blur)

  return { blur, results }
}
