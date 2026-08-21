import { test } from 'node:test'
import assert from 'node:assert'
import { serializeBlurMap } from '../src/serialize.mjs'

const blur = { '/images/hero.webp': 'data:image/webp;base64,AAAA' }

test('ts output declares a typed const', () => {
  const out = serializeBlurMap(blur, 'ts')
  assert.match(out, /export const imageBlurData: Record<string, string> = \{/)
  assert.match(out, /"\/images\/hero\.webp": "data:image\/webp;base64,AAAA"/)
})

test('js output omits the type annotation', () => {
  const out = serializeBlurMap(blur, 'js')
  assert.match(out, /export const imageBlurData = \{/)
  assert.doesNotMatch(out, /Record<string, string>/)
})

test('json output is parseable and matches the input', () => {
  const out = serializeBlurMap(blur, 'json')
  assert.deepStrictEqual(JSON.parse(out), blur)
})

test('custom export name is honoured', () => {
  assert.match(serializeBlurMap(blur, 'ts', 'blurMap'), /export const blurMap:/)
})

test('unknown format throws', () => {
  assert.throws(() => serializeBlurMap(blur, 'yaml'), /Unknown format/)
})
