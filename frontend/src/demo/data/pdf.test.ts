import { describe, expect, it } from 'vitest'
import { buildDemoPdf } from '@/demo/data/pdf'

describe('buildDemoPdf', () => {
  it('buildDemoPdf: starts with the PDF header and ends with the end marker', () => {
    const pdf = buildDemoPdf(['Hello'])

    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true)
    expect(pdf.endsWith('%%EOF')).toBe(true)
  })

  it('buildDemoPdf: writes each line as its own text', () => {
    const pdf = buildDemoPdf(['First line', 'Second line'])

    expect(pdf).toContain('(First line) Tj T*')
    expect(pdf).toContain('(Second line) Tj T*')
  })

  it('buildDemoPdf: escapes parentheses and backslashes', () => {
    const pdf = buildDemoPdf(['a (b) \\ c'])

    expect(pdf).toContain('(a \\(b\\) \\\\ c) Tj T*')
  })

  it('buildDemoPdf: drops the characters that are not plain ASCII', () => {
    const pdf = buildDemoPdf(['café'])

    expect(pdf).toContain('(caf) Tj T*')
  })

  it('buildDemoPdf: points the table of contents at the right place', () => {
    const pdf = buildDemoPdf(['Hello'])
    const position = Number(pdf.match(/startxref\n(\d+)/)?.[1])

    expect(pdf.slice(position, position + 4)).toBe('xref')
  })

  it('buildDemoPdf: points each entry of the table at its object', () => {
    const pdf = buildDemoPdf(['Hello'])
    const offsets = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]))

    expect(offsets).toHaveLength(5)
    offsets.forEach((offset, index) => expect(pdf.slice(offset).startsWith(`${index + 1} 0 obj`)).toBe(true))
  })
})
