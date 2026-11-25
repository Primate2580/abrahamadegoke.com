import { useEffect, useRef } from 'react'
import { cleanHtml } from '../lib/util'
import { LibraryButton } from '../pages/AdminMedia.jsx'

// Small rich-text editor (bold, italic, headings, lists, quote, link, image) with no extra library.
export default function RichEditor({ value, onChange, ready = true, id }) {
  const ref = useRef(null)
  const loaded = useRef(false)
  const saved = useRef(null)

  useEffect(() => {
    if (ready && !loaded.current && ref.current) { ref.current.innerHTML = cleanHtml(value || ''); loaded.current = true }
  }, [ready, value])

  const emit = () => onChange(ref.current.innerHTML)
  const run = (cmd, arg) => { ref.current.focus(); document.execCommand(cmd, false, arg); emit() }
  const link = () => {
    const url = prompt('Link address (https://…)')
    if (url) run('createLink', url)
  }
  const keepSelection = () => {
    const s = window.getSelection()
    if (s && s.rangeCount && ref.current.contains(s.anchorNode)) saved.current = s.getRangeAt(0)
  }
  const insertImage = (url) => {
    ref.current.focus()
    if (saved.current) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(saved.current) }
    document.execCommand('insertImage', false, url)
    emit()
  }
  const btn = (label, onClick, aria) => (
    <button type="button" aria-label={aria || label} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{label}</button>
  )

  return (
    <div className="editor">
      <div className="editor-bar" role="toolbar" aria-label="Text formatting">
        {btn('B', () => run('bold'), 'Bold')}
        {btn('I', () => run('italic'), 'Italic')}
        {btn('H2', () => run('formatBlock', 'h2'), 'Large heading')}
        {btn('H3', () => run('formatBlock', 'h3'), 'Small heading')}
        {btn('Text', () => run('formatBlock', 'p'), 'Normal paragraph')}
        {btn('• List', () => run('insertUnorderedList'), 'Bulleted list')}
        {btn('1. List', () => run('insertOrderedList'), 'Numbered list')}
        {btn('Quote', () => run('formatBlock', 'blockquote'), 'Quote')}
        {btn('Link', link)}
        {btn('Clear', () => run('removeFormat'), 'Clear formatting')}
        <span onMouseDown={keepSelection}><LibraryButton type="image" label="Image" onPick={insertImage} /></span>
      </div>
      <div
        id={id}
        ref={ref}
        className="editor-area rich"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        onInput={emit}
        onBlur={keepSelection}
        onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }}
      />
    </div>
  )
}
