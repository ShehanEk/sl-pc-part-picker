import assert from 'node:assert/strict'
import { test } from 'node:test'

import { compareGpuChips, gpuChip } from './specs'

test('gpu chipset: memory size is dropped, variants stay apart', () => {
  assert.equal(gpuChip('RTX 5060 Ti 16GB'), 'RTX 5060 Ti')
  assert.equal(gpuChip('RTX 5060 Ti 8GB'), 'RTX 5060 Ti')
  assert.equal(gpuChip('RX 9070 XT 16GB'), 'RX 9070 XT')
  assert.equal(gpuChip('Arc B580 12GB'), 'Arc B580')
  assert.equal(gpuChip('RTX 2000 Ada 16GB'), 'RTX 2000 Ada')
})

test('gpu chipset: Nvidia, AMD, Intel, newest first', () => {
  const chips = ['GT 730', 'Arc B580', 'RTX A4500', 'RX 7600', 'RTX 5070', 'T1000', 'RX 9070 XT', 'RTX 5070 Ti', 'RTX 2000 Ada', 'GTX 1650', 'RX 9070', 'RTX 5090']
  assert.deepEqual([...chips].sort(compareGpuChips), [
    'RTX 5090', 'RTX 5070 Ti', 'RTX 5070', 'GTX 1650', 'GT 730',
    'RTX A4500', 'RTX 2000 Ada', 'T1000',
    'RX 9070 XT', 'RX 9070', 'RX 7600', 'Arc B580',
  ])
})
