'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from '@/lib/toast'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  campaignId?: number | string
  placeholder?: string
  variant?: 'lead' | 'contact'
  origin?: string
  imageUploadApi?: any
  imageUploadEndpoint?: string
  className?: string
  minHeight?: string
  showHoverStyles?: boolean
  maxLength?: number
  attachments?: any[]
  onAttachmentsChange?: (attachments: any[]) => void
  onAttachmentUpload?: (event: React.ChangeEvent<HTMLInputElement>) => void
  /** Hide the image insert button from toolbar. */
  hideImageButton?: boolean
  /** Hide the table insert button from toolbar. */
  hideTableButton?: boolean
}

// Lightweight stubs for helpers
const getUserFromIdToken = (_token: string): any => null
const getS3Url = async (key: string): Promise<string> => key
const getCookie = (_name: string): string | null => null

const CustomQuillEditor = ({
  value,
  onChange,
  campaignId,
  placeholder = 'Add an internal',
  variant = 'lead',
  origin = 'rich-text-editor',
  imageUploadApi = null,
  imageUploadEndpoint = '/notes/media/upload',
  className = '',
  minHeight,
  showHoverStyles = false,
  maxLength,
  attachments = [],
  onAttachmentsChange,
  onAttachmentUpload,
  hideImageButton = false,
  hideTableButton = false
}: RichTextEditorProps) => {
  const editorRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const attachmentInputRef = useRef<HTMLInputElement>(null)
  const isUpdatingFromProp = useRef(false)
  const isToolbarAction = useRef(false)
  const lastSelectionRef = useRef<Range | null>(null)

  const [showLinkModal, setShowLinkModal] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkText, setLinkText] = useState('')
  const [linkTitle, setLinkTitle] = useState('')

  const [showTableModal, setShowTableModal] = useState(false)
  const [tableRows, setTableRows] = useState(3)
  
  const [tableCols, setTableCols] = useState(3)

  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const emojiButtonRef = useRef<HTMLButtonElement>(null)
  const emojiPickerRef = useRef<HTMLDivElement>(null)

  const [showAttachmentPopover, setShowAttachmentPopover] = useState(false)
  const attachmentPopoverRef = useRef<HTMLDivElement>(null)

  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    justifyLeft: false,
    justifyCenter: false,
    justifyRight: false,
    justify: false,
    unorderedList: false,
    orderedList: false
  })

  const [imageCount, setImageCount] = useState(0)
  const MAX_IMAGES = 10

  const [characterCount, setCharacterCount] = useState(0)
  const [hasExceededLimit, setHasExceededLimit] = useState(false)

  const claims = getUserFromIdToken(getCookie('idToken') as string)

  const saveSelectionFromWindow = () => {
    if (!editorRef.current) return
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return
    const range = sel.getRangeAt(0)
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      lastSelectionRef.current = range.cloneRange()
    }
  }

  const getBackgroundColor = () => {
    if (className.includes('bg-[#F6F6F6]')) {
      return 'bg-[#F6F6F6]'
    }
    const bgHexMatch = className.match(/bg-\[#([0-9A-Fa-f]{6})\]/)
    if (bgHexMatch) {
      return `bg-[#${bgHexMatch[1]}]`
    }
    const bgStandardMatch = className.match(/bg-(\w+(-\w+)*)/)
    if (bgStandardMatch) {
      return `bg-${bgStandardMatch[1]}`
    }
    
    return 'bg-white'              
  }

  
  const getPlainTextLength = (html: string): number => {
    if (!html || html.trim() === '') return 0
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = html
    const scripts = tempDiv.querySelectorAll('script, style')
    scripts.forEach(el => el.remove())
    const textContent = tempDiv.textContent || tempDiv.innerText || ''
    return textContent.length
  }

  const convertS3Url = async (src: string) => {
    if (src.startsWith('s3://')) {
      const rawKey = src.replace('s3://', '')
      const decodedKey = decodeURIComponent(rawKey)
      try {
        const url = await getS3Url(decodedKey)
        return url
      } catch (error) {
        console.error('Failed to get S3 URL:', error)
        return src
      }
    }
    return src
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const countImages = useCallback(() => {
    if (!editorRef.current) return 0
    const images = editorRef.current.querySelectorAll('img[data-s3-src]')
    const loadingContainers = editorRef.current.querySelectorAll('.loading-container')
    return images.length + loadingContainers.length
  }, [])

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault()

    const text = e.clipboardData.getData('text/plain')
    const html = e.clipboardData.getData('text/html')

    if (html) {
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = html

      const allElements = tempDiv.querySelectorAll('*')

      allElements.forEach(node => {
        const el = node as HTMLElement
        el.style.fontFamily = ''
        el.style.backgroundColor = ''
      })

      document.execCommand('insertHTML', false, tempDiv.innerHTML)
          } else {
      document.execCommand('insertText', false, text)
    }

    handleInput()
  }

  const handleCommand = (command: string) => {
    isToolbarAction.current = true
    try {
      const selection = window.getSelection()
      if (!selection || !editorRef.current) {
        isToolbarAction.current = false
        return
      }
      const restoreLastSelectionIfNeeded = () => {
        if (!editorRef.current) return
        const sel = window.getSelection()
        if (!sel) return

        const isInEditor =
          sel.rangeCount > 0 && editorRef.current.contains(sel.getRangeAt(0).commonAncestorContainer)

        if (!isInEditor && lastSelectionRef.current) {
          editorRef.current.focus()
          sel.removeAllRanges()
          sel.addRange(lastSelectionRef.current)
        } else {
          editorRef.current.focus()
        }
      } 

      restoreLastSelectionIfNeeded()

      switch (command) {
        case 'bold':
        case 'italic':
        case 'underline':
        case 'strikeThrough':
          applyFormatting(command)
          break
        case 'justifyLeft':
        case 'justifyCenter':
        case 'justifyRight':
        case 'justify':
          applyFormatting(command)
          break
        case 'insertUnorderedList':
          insertList('ul')
          break
        case 'insertOrderedList':
          insertList('ol')
          break
        default:
          console.warn(`Command ${command} not supported`)
          isToolbarAction.current = false
          return
      }

      updateActiveStates()
      saveSelectionFromWindow()
        } catch (error) {
      console.warn(`Command ${command} failed:`, error)
    }

    setTimeout(() => {
      isToolbarAction.current = false
    }, 100)
  }

  const applyInlineTag = (tagName: 'strong' | 'em' | 'u' | 's') => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return

    editorRef.current.focus()
    const range = selection.getRangeAt(0)
    if (!editorRef.current.contains(range.commonAncestorContainer)) return

    // If no selection, insert a styled node and place caret inside it
    if (range.collapsed) {
      const el = document.createElement(tagName)
      el.appendChild(document.createTextNode('\u200B'))
      range.insertNode(el)

      const caret = document.createRange()
      caret.setStart(el.firstChild as Text, 1)
      caret.collapse(true)
      selection.removeAllRanges()
      selection.addRange(caret)

      if (editorRef.current) onChange(editorRef.current.innerHTML)
      return
    }
    // Wrap selected contents
    const wrapper = document.createElement(tagName)
    wrapper.appendChild(range.extractContents())
    range.insertNode(wrapper)

    // Keep the wrapped text selected so user can apply multiple styles
    const keepSelected = document.createRange()
    keepSelected.selectNodeContents(wrapper)
    selection.removeAllRanges()
    selection.addRange(keepSelected)

    if (editorRef.current) onChange(editorRef.current.innerHTML)
  }

  const unwrapClosestInlineTag = (tagName: 'STRONG' | 'EM' | 'U' | 'S') => {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return false

    const range = sel.getRangeAt(0)
    let node: Node | null = range.commonAncestorContainer
    if (node.nodeType === Node.TEXT_NODE) node = node.parentNode

    const el = (node as HTMLElement | null)?.closest?.(tagName.toLowerCase())
    if (!el || !editorRef.current.contains(el)) return false

    const parent = el.parentNode
    if (!parent) return false

    // Replace <tag>...</tag> with its children
    while (el.firstChild) parent.insertBefore(el.firstChild, el)
    parent.removeChild(el)

    return true
  }

  const getEffectiveRange = (): Range | null => {
    if (!editorRef.current) return null
    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0) {
      const r = sel.getRangeAt(0)
      if (editorRef.current.contains(r.commonAncestorContainer)) return r
    }
    return lastSelectionRef.current
  }

  const getTextNodesInRange = (range: Range): Text[] => {
    if (!editorRef.current) return []
    const out: Text[] = []
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT, null)
    let n: Node | null = walker.nextNode()
    while (n) {
      try {
        if (range.intersectsNode(n) && (n.textContent ?? '').trim().length > 0) {
          out.push(n as Text)
        }
      } catch {
        /* ignore */
      }
      n = walker.nextNode()
    }
    return out
  }
  const hasAncestorTag = (node: Node, tagNames: string[]) => {
    let cur: Node | null = node.nodeType === Node.TEXT_NODE ? node.parentNode : node
    while (cur && cur !== editorRef.current) {
      if (cur.nodeType === Node.ELEMENT_NODE) {
        const t = (cur as HTMLElement).tagName
        if (tagNames.includes(t)) return true
      }
      cur = cur.parentNode
    }
    return false
  }
  const unwrapTagsInRange = (range: Range, tagNames: string[]) => {
    if (!editorRef.current) return
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (node.nodeType !== Node.ELEMENT_NODE) return NodeFilter.FILTER_SKIP
        const el = node as HTMLElement
        if (!tagNames.includes(el.tagName)) return NodeFilter.FILTER_SKIP
        try {
          return range.intersectsNode(el) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
        } catch {
          return NodeFilter.FILTER_SKIP
        }
      }
    })

    const toUnwrap: HTMLElement[] = []
    let n: Node | null = walker.nextNode()
    while (n) {
      toUnwrap.push(n as HTMLElement)
      n = walker.nextNode()
    }

    // unwrap deepest-first
    toUnwrap.reverse().forEach((el) => {
      const parent = el.parentNode
      if (!parent) return
      while (el.firstChild) parent.insertBefore(el.firstChild, el)
      parent.removeChild(el)
    })
  }

  const wrapRangeWithTag = (range: Range, tagName: 'strong' | 'em' | 'u' | 's') => {
    const sel = window.getSelection()
    if (!sel || !editorRef.current) return
    const wrapper = document.createElement(tagName)
    wrapper.appendChild(range.extractContents())
    range.insertNode(wrapper)

    const keepSelected = document.createRange()
    keepSelected.selectNodeContents(wrapper)
    sel.removeAllRanges()
    sel.addRange(keepSelected)
  }

  const applyFormatting = (format: string) => {
    if (!editorRef.current) return
    const range = getEffectiveRange()
    if (!range) return
    const selection = window.getSelection()
    if (!selection) return

    isToolbarAction.current = true
    editorRef.current.focus()
    if (['bold', 'italic', 'underline', 'strikeThrough'].includes(format)) {
      // Prefer the browser's native rich-text engine when available.
      // This is more robust for multi-node selections than manual DOM wrapping.
      try {
        const ok = document.execCommand(format, false)
        if (ok) {
          onChange(editorRef.current.innerHTML)
          setTimeout(() => updateActiveStates(), 0)
          return
        }
      } catch {
        /* fall back to manual DOM wrapping below */
      }
      try {
        const TAGS: Record<string, string[]> = {
          bold: ['STRONG', 'B'],
          italic: ['EM', 'I'],
          underline: ['U'],
          strikeThrough: ['S', 'STRIKE', 'DEL']
        }
        const tagNames = TAGS[format] || []
        const wrapTag =
          format === 'bold'
            ? 'strong'
            : format === 'italic'
              ? 'em'
              : format === 'underline'
                ? 'u'
                : 's'

        // Toggle-off behavior for collapsed cursor inside formatted text
        const collapsed = range.collapsed
        if (collapsed) {
          if (format === 'bold' && unwrapClosestInlineTag('STRONG')) {
            onChange(editorRef.current.innerHTML)
            setTimeout(() => updateActiveStates(), 0)
            return
          }
          if (format === 'italic' && unwrapClosestInlineTag('EM')) {
            onChange(editorRef.current.innerHTML)
            setTimeout(() => updateActiveStates(), 0)
            return
          }
          if (format === 'underline' && unwrapClosestInlineTag('U')) {
            onChange(editorRef.current.innerHTML)
            setTimeout(() => updateActiveStates(), 0)
            return
          }
          if (format === 'strikeThrough' && unwrapClosestInlineTag('S')) {
            onChange(editorRef.current.innerHTML)
            setTimeout(() => updateActiveStates(), 0)
            return
          }
        }

        // If a (non-collapsed) selection is fully inside this style, unwrap it (deselect)
        if (!range.collapsed && tagNames.length > 0) {
          const textNodes = getTextNodesInRange(range)
          const sawText = textNodes.length > 0
          const allStyled = sawText ? textNodes.every((tn) => hasAncestorTag(tn, tagNames)) : false

          if (allStyled) {
            unwrapTagsInRange(range, tagNames)
            // keep selection on the same range boundaries after unwrap
            selection.removeAllRanges()
            selection.addRange(range)
            onChange(editorRef.current.innerHTML)
            setTimeout(() => updateActiveStates(), 0)
            return
          }
        }

        // Apply style by wrapping the current selection range
        wrapRangeWithTag(range, wrapTag)
        onChange(editorRef.current.innerHTML)

        // After formatting, refresh the "last selection" to the current DOM
        try {
          const sel = window.getSelection()
          if (sel && sel.rangeCount > 0) {
            const r = sel.getRangeAt(0)
            if (editorRef.current.contains(r.commonAncestorContainer)) {
              lastSelectionRef.current = r.cloneRange()
            }
          }
        } catch {
          /* ignore */
        }

        setTimeout(() => updateActiveStates(), 0)
      } catch (error) {
        console.error('Error applying formatting:', error)
      }
    }

    if (['justifyLeft', 'justifyCenter', 'justifyRight', 'justify'].includes(format)) {
      applyAlignment(format)
      if (editorRef.current) {
        onChange(editorRef.current.innerHTML)
      }
      setTimeout(() => {
        updateActiveStates()
      }, 10)
    }

    setTimeout(() => {
      isToolbarAction.current = false
    }, 100)
  }

  const getCurrentElement = (): HTMLElement | null => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return null
    const range = selection.getRangeAt(0)
    let element = range.commonAncestorContainer
    if (element.nodeType === Node.TEXT_NODE) {
      element = element.parentElement as Node
    }
    return element as HTMLElement
  }

  const isBoldElement = (element: HTMLElement): boolean =>
    element.tagName === 'B' ||
    element.tagName === 'STRONG' ||
    element.style.fontWeight === 'bold' ||
    element.style.fontWeight === '700'

  const isItalicElement = (element: HTMLElement): boolean =>
    element.tagName === 'I' || element.tagName === 'EM' || element.style.fontStyle === 'italic'

  const isUnderlineElement = (element: HTMLElement): boolean =>
    element.tagName === 'U' || element.style.textDecoration?.includes('underline') === true

  const isStrikethroughElement = (element: HTMLElement): boolean =>
    element.tagName === 'S' ||
    element.tagName === 'STRIKE' ||
    element.style.textDecoration?.includes('line-through') === true

  const isUnorderedListElement = (element: HTMLElement): boolean => {
    const parentList = findParentList(element)
    return parentList?.tagName === 'UL' || false
  }

  const isOrderedListElement = (element: HTMLElement): boolean => {
    const parentList = findParentList(element)
    return parentList?.tagName === 'OL' || false
  }

  const isFormatElement = (element: HTMLElement, format: string): boolean => {
    switch (format) {
      case 'bold':
        return isBoldElement(element)
      case 'italic':
        return isItalicElement(element)
      case 'underline':
        return isUnderlineElement(element)
      case 'strikeThrough':
        return isStrikethroughElement(element)
      default:
        return false
    }
  }

  const checkFormatting = (format: string): boolean => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return false

    const range = selection.getRangeAt(0)
    const command = format.toLowerCase()

    const isFormattedInElement = (element: HTMLElement): boolean => {
      let current = element
      while (current && current !== editorRef.current) {
        if (isFormatElement(current, format)) {
          return true
        }
        current = current.parentElement as HTMLElement
      }
      return false
    }

    if (['bold', 'italic', 'underline', 'strikethrough'].includes(command)) {
      if (document.activeElement !== editorRef.current) {
        editorRef.current.focus()
      }
      if (selection.rangeCount === 0) {
        try {
          selection.addRange(range)
        } catch {
          /* ignore */
        }
      }
      try {
        const state = document.queryCommandState(command)
        if (state === true) {
          return true
        }
      } catch {
        /* ignore */
      }
    }

    if (range.collapsed) {
      const element = getCurrentElement()
      if (!element) return false
      return isFormattedInElement(element)
      } else {
      try {
        const clonedRange = range.cloneRange()
        const textNodes: Text[] = []
        const walker = document.createTreeWalker(
          clonedRange.commonAncestorContainer,
          NodeFilter.SHOW_TEXT,
          null
        )

        let node: Node | null = walker.nextNode()
        while (node) {
          if (node.nodeType === Node.TEXT_NODE && clonedRange.intersectsNode(node)) {
            const textNode = node as Text
            if (textNode.textContent) {
              textNodes.push(textNode)
            }
          }
          node = walker.nextNode()
        }

        if (textNodes.length === 0) {
          let container = range.commonAncestorContainer
          if (container.nodeType === Node.TEXT_NODE) {
            container = container.parentElement as Node
          }
          if (container) {
            return isFormattedInElement(container as HTMLElement)
          }
          return false
        }

        let formattedCount = 0
        let totalCount = 0

        for (const textNode of textNodes) {
          if (textNode.textContent && textNode.textContent.trim().length > 0) {
            totalCount++
            let parent = textNode.parentElement
            let isNodeFormatted = false
            while (parent && parent !== editorRef.current) {
              if (isFormatElement(parent, format)) {
                isNodeFormatted = true
                break
              }
              parent = parent.parentElement as HTMLElement
            }
            if (isNodeFormatted) {
              formattedCount++
            }
          }
        }

        if (totalCount > 0) {
          return formattedCount >= Math.ceil(totalCount / 2)
        }

        if (textNodes.length > 0 && textNodes[0].parentElement) {
          return isFormattedInElement(textNodes[0].parentElement)
        }

        return false
      } catch (e) {
        console.error('Error checking formatting:', e)
        let container = range.commonAncestorContainer
        if (container.nodeType === Node.TEXT_NODE) {
          container = container.parentElement as Node
        }
        if (container) {
          return isFormattedInElement(container as HTMLElement)
        }
        return false
      }
    }
  }

  const applyAlignment = (alignment: string) => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)
    let element = range.commonAncestorContainer

    if (element.nodeType === Node.TEXT_NODE) {
      element = element.parentElement as Node
    }

    if (!element) return

    let current = element as HTMLElement
    while (current && current !== editorRef.current) {
      if (current.tagName === 'P' || current.tagName === 'DIV') {
        switch (alignment) {
          case 'justifyLeft':
            current.style.textAlign = 'left'
            break
          case 'justifyCenter':
            current.style.textAlign = 'center'
            break
          case 'justifyRight':
            current.style.textAlign = 'right'
            break
          case 'justify':
            current.style.textAlign = 'justify'
            break
        }
        break
      }
      current = current.parentElement as HTMLElement
    }
  }

  const findParentList = (element: HTMLElement): HTMLElement | null => {
    let current = element
    while (current && current !== editorRef.current) {
      if (current.tagName === 'UL' || current.tagName === 'OL') {
        return current
      }
      current = current.parentElement as HTMLElement
    }
    return null
  }

  const addNewListItem = (list: HTMLElement, range: Range, selection: Selection) => {
    const listItem = document.createElement('li')
    listItem.innerHTML = '&nbsp;'
    list.appendChild(listItem)

    const newRange = document.createRange()
    if (listItem.firstChild) {
      newRange.setStart(listItem.firstChild, 0)
      newRange.setEnd(listItem.firstChild, 0)
    } else {
      newRange.setStart(listItem, 0)
      newRange.setEnd(listItem, 0)
    }
    selection.removeAllRanges()
    selection.addRange(newRange)

    if (editorRef.current) {
      onChange(editorRef.current.innerHTML)
    }
  }

  const convertListType = (
    existingList: HTMLElement,
    newType: string,
    range: Range,
    selection: Selection
  ) => {
    const newList = document.createElement(newType)
    newList.innerHTML = existingList.innerHTML
    existingList.parentNode?.replaceChild(newList, existingList)

    const newRange = document.createRange()
    newRange.setStartAfter(newList)
    newRange.setEndAfter(newList)
    selection.removeAllRanges()
    selection.addRange(newRange)

    if (editorRef.current) {
      onChange(editorRef.current.innerHTML)
    }
  }

  const insertList = (listType: 'ul' | 'ol') => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return

    const range = selection.getRangeAt(0)
    const selectedText = range.toString()

    const currentElement = getCurrentElement()
    if (currentElement) {
      const existingList = findParentList(currentElement)
      if (existingList) {
        if (existingList.tagName.toLowerCase() === listType) {
          addNewListItem(existingList, range, selection)
          return
        } else {
          convertListType(existingList, listType, range, selection)
          return
        }
      }
    }

    if (selectedText && selectedText.trim().length > 0) {
      try {
        const command = listType === 'ul' ? 'insertUnorderedList' : 'insertOrderedList'
        document.execCommand(command, false, undefined)
        if (editorRef.current) {
          onChange(editorRef.current.innerHTML)
          updateActiveStates()
        }
        return
      } catch (e) {
        console.warn('execCommand failed for list, trying manual approach:', e)
      }
    }

    const list = document.createElement(listType)
    const listItem = document.createElement('li')
    listItem.innerHTML = '&nbsp;'
    list.appendChild(listItem)

    try {
      range.insertNode(list)
      const newRange = document.createRange()
      if (listItem.firstChild) {
        newRange.setStart(listItem.firstChild, 0)
        newRange.setEnd(listItem.firstChild, 0)
      } else {
        newRange.setStart(listItem, 0)
        newRange.setEnd(listItem, 0)
      }
      selection.removeAllRanges()
      selection.addRange(newRange)
    } catch (e) {
      console.warn('Failed to insert list:', e)
      return
    }

    if (editorRef.current) {
      onChange(editorRef.current.innerHTML)
    }
  }

  const updateActiveStates = () => {
    if (!editorRef.current) return

    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) {
      setActiveFormats({
        bold: false,
        italic: false,
        underline: false,
        strikethrough: false,
        justifyLeft: false,
        justifyCenter: false,
        justifyRight: false,
        justify: false,
        unorderedList: false,
        orderedList: false
      })
      return
    }

    const range = selection.getRangeAt(0)
    const container = range.commonAncestorContainer

    if (!editorRef.current.contains(container)) {
      setActiveFormats({
        bold: false,
        italic: false,
        underline: false,
        strikethrough: false,
        justifyLeft: false,
        justifyCenter: false,
        justifyRight: false,
        justify: false,
        unorderedList: false,
        orderedList: false
      })
      return
    }

    if (document.activeElement !== editorRef.current) {
      editorRef.current.focus()
    }

    try {
      if (selection.rangeCount === 0 && range) {
        selection.addRange(range)
      }
    } catch {
      /* ignore */
    }

    setTimeout(() => {
      const newActiveFormats = {
        bold: checkFormatting('bold'),
        italic: checkFormatting('italic'),
        underline: checkFormatting('underline'),
        strikethrough: checkFormatting('strikeThrough'),
        justifyLeft: checkAlignment('left'),
        justifyCenter: checkAlignment('center'),
        justifyRight: checkAlignment('right'),
        justify: checkAlignment('justify'),
        unorderedList: checkFormatting('unorderedList'),
        orderedList: checkFormatting('orderedList')
      }

      setActiveFormats(newActiveFormats)
    }, 0)
  }

  const checkAlignment = (alignment: string): boolean => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0) return false

    const range = selection.getRangeAt(0)
    let element = range.commonAncestorContainer

    if (element.nodeType === Node.TEXT_NODE) {
      element = element.parentElement as Node
    }

    if (!element) return false

    let current = element as HTMLElement
    while (current && current !== editorRef.current) {
      if (current.tagName === 'P' || current.tagName === 'DIV') {
        const textAlign = current.style.textAlign || window.getComputedStyle(current).textAlign
        return textAlign === alignment
      }
      current = current.parentElement as HTMLElement
    }

    return false
  }

  const isFormatActive = (format: string) =>
    activeFormats[format as keyof typeof activeFormats] || false

  const handleInput = () => {
    if (editorRef.current && !isUpdatingFromProp.current && !isToolbarAction.current) {
      let content = editorRef.current.innerHTML

      if (maxLength) {
        const plainTextLength = getPlainTextLength(content)

        if (plainTextLength > maxLength) {
          setHasExceededLimit(true)
          toast.error(`Content exceeds ${maxLength} characters and has been trimmed.`)
        } else {
          setCharacterCount(plainTextLength)
          setHasExceededLimit(false)
          onChange(content)
        }
      } else {
        const plainTextLength = getPlainTextLength(content)
        setCharacterCount(plainTextLength)
        setHasExceededLimit(false)
        onChange(content)
      }
      updateActiveStates()
      setImageCount(countImages())
    }
  }

  const ensureHtmlStructure = (htmlContent: string) => {
    if (!htmlContent || htmlContent.trim() === '') {
      return '<p><br></p>'
    }

    const trimmedContent = htmlContent.trim()

    if (!trimmedContent.includes('<') && !trimmedContent.includes('>')) {
      if (
        trimmedContent === '' ||
        trimmedContent === '<br>' ||
        trimmedContent === '<br/>'
      ) {
        return '<p><br></p>'
      }
      return `<p>${htmlContent}</p>`
    }

    return htmlContent
  }

  const cleanContentForSaving = (html: string) => {
    if (!html) return ''

    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = html

    const loadingContainers = tempDiv.querySelectorAll('.loading-container')
    loadingContainers.forEach(container => container.remove())

    const images = Array.from(tempDiv.querySelectorAll('img[data-s3-src]'))

    images.forEach(img => {
      const imgElement = img as HTMLImageElement
      const s3Src = imgElement.getAttribute('data-s3-src')
      if (s3Src) {
        imgElement.src = s3Src
      }
    })

    return tempDiv.innerHTML
  }

  const handleImageUpload = async (file: File) => {
    const currentImageCount = countImages()
    if (currentImageCount >= MAX_IMAGES) {
      toast.error(
        `Maximum of ${MAX_IMAGES} images allowed per note/comment. Please remove some images before adding new ones.`
      )
      return
    }

    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      const existingPlaceholder = document.querySelector('.loading-container')
      if (existingPlaceholder) {
        existingPlaceholder.remove()
      }
      const fileSizeFormatted = formatFileSize(file.size)
      const maxSizeFormatted = formatFileSize(maxSize)
      toast.error(
        `Image size (${fileSizeFormatted}) exceeds the maximum allowed size of ${maxSizeFormatted}. Please choose a smaller image.`
      )
      return
    }

    const loadingPlaceholder = insertLoadingPlaceholder()

    try {
      if (!imageUploadApi) {
        throw new Error('No image upload API provided')
      }

      const formData = new FormData()
      formData.append('file', file)

      const config = {
        headers: {
          Authorization: `Bearer ${claims?.access_token || ''}`,
          'X-Organization-ID': claims?.org_id || '1234567890'
        }
      }

      const response = await imageUploadApi.post(imageUploadEndpoint, formData, config)

      if (response.data.success) {
        let key = response.data.key
        let actualUrl = response.data.url

        if (!key && actualUrl) {
          const urlMatch = actualUrl.match(/uploads\/notes\/[^?]+/)
          if (urlMatch) {
            key = urlMatch[0]
          } else {
            const url = new URL(actualUrl)
            key = url.pathname.substring(1)
          }
        }

        if (key) {
          const s3Url = `s3://${key}`
          const accessUrl = await convertS3Url(s3Url)
          replaceLoadingWithImage(loadingPlaceholder, s3Url, accessUrl)
        } else {
          throw new Error('No key or URL found in response')
        }
      } else {
        loadingPlaceholder.remove()
        if (editorRef.current) {
          onChange(editorRef.current.innerHTML)
        }
        throw new Error(response.data.message || 'Upload failed')
      }
    } catch (err: any) {
      console.error('Image upload failed:', err?.message)
      toast.error('Image upload failed')
      if (loadingPlaceholder.parentNode) {
        loadingPlaceholder.remove()
        if (editorRef.current) {
          onChange(editorRef.current.innerHTML)
        }
      }
    }
  }

  const insertLoadingPlaceholder = () => {
    const loadingContainer = document.createElement('div')
    loadingContainer.className = 'image-container loading-container'
    loadingContainer.style.cssText = `
      position: relative;
      display: inline-block;
      margin: 10px 0;
      width: 400px;
      height: 200px;
      background: #f8f9fa;
      border: 2px dashed #dee2e6;
      border-radius: 4px;
    `

    const loadingContent = document.createElement('div')
    loadingContent.style.cssText = `
            display: flex;
      flex-direction: column;
            align-items: center;
            justify-content: center;
      height: 100%;
      color: #6c757d;
    `

    const spinner = document.createElement('div')
    spinner.style.cssText = `
      width: 24px;
      height: 24px;
      border: 3px solid #e9ecef;
      border-top: 3px solid #007bff;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 10px;
    `

    const loadingText = document.createElement('div')
    loadingText.textContent = 'Uploading image...'
    loadingText.style.cssText = `
      font-size: 14px;
      font-weight: 500;
    `

    loadingContent.appendChild(spinner)
    loadingContent.appendChild(loadingText)
    loadingContainer.appendChild(loadingContent)

    insertOnNewLine(loadingContainer)
    return loadingContainer
  }

  const replaceLoadingWithImage = (
    loadingContainer: HTMLElement,
    s3Url: string,
    actualUrl: string | null = null
  ) => {
    const imageContainer = createImageContainer(s3Url, actualUrl)
    if (loadingContainer.parentNode) {
      loadingContainer.parentNode.replaceChild(imageContainer, loadingContainer)
    }
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML)
      setImageCount(countImages())
    }
  }

  const createImageContainer = (s3Url: string, actualUrl: string | null = null) => {
    const imageContainer = document.createElement('div')
    imageContainer.className = 'image-container'
    imageContainer.style.cssText = `
      position: relative;
      display: inline-block;
      max-width: 100%;
      margin: 0;
    `

    const img = document.createElement('img')
    img.alt = 'uploaded-image'
    img.setAttribute('data-s3-src', s3Url)
    img.src = actualUrl || s3Url
    img.style.cssText = `
      max-width: 400px;
      max-height: 300px;
      width: auto;
      height: auto;
      border-radius: 4px;
      display: block;
      object-fit: contain;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    `

    if (!actualUrl && s3Url.startsWith('s3://')) {
      convertS3Url(s3Url)
        .then(convertedUrl => {
          img.src = convertedUrl
        })
        .catch(error => {
          console.error('Failed to convert S3 URL:', error)
          img.src = ''
        })
    }

    const deleteBtn = document.createElement('button')
    deleteBtn.innerHTML = '×'
    deleteBtn.type = 'button'
    deleteBtn.style.cssText = `
      position: absolute;
      top: 5px;
      right: 5px;
      background: rgba(255, 255, 255, 0.9);
      border: 1px solid #ccc;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      cursor: pointer;
      font-size: 16px;
      font-weight: bold;
      display: none;
      align-items: center;
      justify-content: center;
      color: #666;
      z-index: 10;
    `

    deleteBtn.addEventListener('click', e => {
      e.preventDefault()
      imageContainer.remove()
      if (editorRef.current) {
        onChange(editorRef.current.innerHTML)
        setImageCount(countImages())
      }
    })

    imageContainer.addEventListener('mouseenter', () => {
      deleteBtn.style.display = 'flex'
    })

    imageContainer.addEventListener('mouseleave', () => {
      deleteBtn.style.display = 'none'
    })

    const wrapper = document.createElement('div')
    wrapper.style.cssText = `
      display: block;
      text-align: left;
      margin: 10px 0;
    `

    imageContainer.appendChild(img)
    imageContainer.appendChild(deleteBtn)
    wrapper.appendChild(imageContainer)

    return wrapper
  }

  const insertOnNewLine = (element: HTMLElement) => {
    const wrapper = document.createElement('div')
    wrapper.style.cssText = `display: block; text-align: left; margin: 10px 0;`
    wrapper.appendChild(element)

    const selection = window.getSelection()
    const editorHasFocus =
      editorRef.current && editorRef.current.contains(document.activeElement)

    if (editorHasFocus && selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)

      if (
        editorRef.current &&
        editorRef.current.contains(range.commonAncestorContainer)
      ) {
        range.insertNode(wrapper)
        range.collapse(false)
        selection.removeAllRanges()
        selection.addRange(range)
        onChange(editorRef.current.innerHTML)
        return
      }
    }

    if (editorRef.current) {
      editorRef.current.appendChild(wrapper)
      editorRef.current.focus()
      const range = document.createRange()
      range.selectNodeContents(editorRef.current)
      range.collapse(false)
      if (selection) {
        selection.removeAllRanges()
        selection.addRange(range)
      }
      onChange(editorRef.current.innerHTML)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Common rich-text shortcuts (Windows/Linux: Ctrl, macOS: Cmd).
    // Using keydown lets us prevent default browser behavior and keep formatting consistent.
    if (e.ctrlKey || e.metaKey) {
      const key = (e.key || '').toLowerCase()

      if (key === 'b') {
        e.preventDefault()
        handleCommand('bold')
        return
      }
      if (key === 'i') {
        e.preventDefault()
        handleCommand('italic')
        return
      }
      if (key === 'u') {
        e.preventDefault()
        handleCommand('underline')
        return
      }
      // Ctrl/Cmd + Shift + S is a common strikethrough shortcut in editors.
      if (key === 's' && e.shiftKey) {
        e.preventDefault()
        handleCommand('strikeThrough')
        return
      }
    }

    if (e.key === 'Enter') {
      const selection = window.getSelection()
      if (!selection || selection.rangeCount === 0) return

      const range = selection.getRangeAt(0)
      let listItem: Node | null = range.commonAncestorContainer
      while (listItem && listItem.nodeType !== Node.ELEMENT_NODE) {
        listItem = listItem.parentNode
      }

      if (listItem && (listItem as HTMLElement).tagName === 'LI') {
        const liElement = listItem as HTMLElement
        const parentList = liElement.parentNode as HTMLElement

        if (parentList && (parentList.tagName === 'UL' || parentList.tagName === 'OL')) {
          e.preventDefault()

          const isEmpty =
            liElement.textContent?.trim() === '' ||
            liElement.textContent?.trim() === '&nbsp;' ||
            liElement.textContent?.trim() === ''

          if (isEmpty) {
            if (liElement.parentNode) {
              liElement.parentNode.removeChild(liElement)
            }

            const p = document.createElement('p')
            p.innerHTML = '<br>'

            if (parentList.nextSibling) {
              parentList.parentNode?.insertBefore(p, parentList.nextSibling)
            } else {
              parentList.parentNode?.appendChild(p)
            }

            const newRange = document.createRange()
            newRange.setStart(p, 0)
            newRange.setEnd(p, 0)
            selection.removeAllRanges()
            selection.addRange(newRange)
          } else {
            const newListItem = document.createElement('li')
            newListItem.innerHTML = '&nbsp;'

            if (liElement.nextSibling) {
              parentList.insertBefore(newListItem, liElement.nextSibling)
            } else {
              parentList.appendChild(newListItem)
            }

            const newRange = document.createRange()
            newRange.setStart(newListItem, 0)
            newRange.setEnd(newListItem, 0)
            selection.removeAllRanges()
            selection.addRange(newRange)
          }

          if (editorRef.current) {
            onChange(editorRef.current.innerHTML)
          }
        }
      }
    }
  }

  const getSelectedText = () => {
    const selection = window.getSelection()
    if (selection?.toString()) {
      setLinkText(selection.toString())
    }
  }

  const insertLink = () => {
    if (linkUrl && linkText && editorRef.current) {
      const linkHtml = `<a href="${linkUrl}" target="_blank" title="${linkTitle}" style="color: #007bff; text-decoration: underline;">${linkText}</a>`
      const currentContent = editorRef.current.innerHTML.trim()

      if (!currentContent) {
        editorRef.current.innerHTML = `<p>${linkHtml}</p>`
      } else {
        editorRef.current.innerHTML += ' ' + linkHtml
      }

      const processedContent = ensureHtmlStructure(editorRef.current.innerHTML)
      if (editorRef.current.innerHTML !== processedContent) {
        editorRef.current.innerHTML = processedContent
      }

      const range = document.createRange()
      range.selectNodeContents(editorRef.current)
      range.collapse(false)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)

      onChange(processedContent)

      setLinkUrl('')
      setLinkText('')
      setLinkTitle('')
      setShowLinkModal(false)
    }
  }

  const openLinkModal = () => {
    getSelectedText()
    setShowLinkModal(true)
  }

  const insertEmoji = (emoji: string) => {
    if (editorRef.current) {
      editorRef.current.focus()
      const selection = window.getSelection()
      const range =
        selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null

      if (range && editorRef.current.contains(range.commonAncestorContainer)) {
        const emojiNode = document.createTextNode(emoji)
        range.deleteContents()
        range.insertNode(emojiNode)
        range.setStartAfter(emojiNode)
        range.setEndAfter(emojiNode)
        selection?.removeAllRanges()
        selection?.addRange(range)
      } else {
        editorRef.current.innerHTML += emoji
      }

      onChange(editorRef.current.innerHTML)
    }
    setShowEmojiPicker(false)
  }

  const insertTable = () => {
    if (!editorRef.current || tableRows < 1 || tableCols < 1) return

    let tableHtml =
      '<table style="border-collapse: collapse; width: 100%; margin: 10px 0; border: 1px solid #dee2e6;">'

    for (let i = 0; i < tableRows; i++) {
      tableHtml += '<tr>'
      for (let j = 0; j < tableCols; j++) {
        const cellStyle =
          'border: 1px solid #dee2e6; padding: 8px; min-width: 50px;'
        if (i === 0) {
          tableHtml += `<th style="${cellStyle} background-color: #f8f9fa; font-weight: 600;">&nbsp;</th>`
        } else {
          tableHtml += `<td style="${cellStyle}">&nbsp;</td>`
        }
      }
      tableHtml += '</tr>'
    }
    tableHtml += '</table><p><br></p>'

    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)
      if (editorRef.current.contains(range.commonAncestorContainer)) {
        const div = document.createElement('div')
        div.innerHTML = tableHtml
        range.insertNode(div.firstChild!)
        range.collapse(false)
        selection.removeAllRanges()
        selection.addRange(range)
      } else {
        editorRef.current.innerHTML += tableHtml
      }
    } else if (editorRef.current) {
      editorRef.current.innerHTML += tableHtml
    }

    if (editorRef.current) {
      onChange(editorRef.current.innerHTML)
    }
    setShowTableModal(false)
    setTableRows(3)
    setTableCols(3)
  }

  useEffect(() => {
    if (editorRef.current) {
      const currentContent = editorRef.current.innerHTML
      const newValue = value || ''

      if (newValue !== currentContent) {
        isUpdatingFromProp.current = true
        const processedValue = ensureHtmlStructure(newValue)
        editorRef.current.innerHTML = processedValue
        isUpdatingFromProp.current = false
      }

      setImageCount(countImages())
    }
  }, [value, countImages])

  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return

    const handleSelectionChange = () => {
      updateActiveStates()
      saveSelectionFromWindow()
    }

    document.addEventListener('selectionchange', handleSelectionChange)
    editor.addEventListener('mouseup', handleSelectionChange)
    editor.addEventListener('keyup', handleSelectionChange)

    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange)
      if (editor) {
        editor.removeEventListener('mouseup', handleSelectionChange)
        editor.removeEventListener('keyup', handleSelectionChange)
      }
    }
  }, [])

  useEffect(() => {
    if (value) {
      const plainTextLength = getPlainTextLength(value)
      setCharacterCount(plainTextLength)
      if (maxLength) {
        setHasExceededLimit(plainTextLength > maxLength)
      }
    } else {
      setCharacterCount(0)
      setHasExceededLimit(false)
    }
  }, [value, maxLength])

  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      
      .image-container:hover {
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      }
      
      .loading-container {
        border-style: dashed !important;
        background: #f8f9fa !important;
      }
      
      .image-container button:hover {
        background: rgba(255, 255, 255, 1) !important;
        color: #dc3545 !important;
        border-color: #dc3545 !important;
      }
    `
    document.head.appendChild(style)

    return () => {
      document.head.removeChild(style)
    }
  }, [])

  const triggerImageUpload = () => {
    fileInputRef.current?.click()
  }

  const triggerAttachmentUpload = () => {
    if (origin === 'compose-email-modal' && attachmentInputRef.current) {
      attachmentInputRef.current.click()
    }
  }

  const handleAttachmentPopoverToggle = () => {
    if (origin === 'compose-email-modal') {
      setShowAttachmentPopover(!showAttachmentPopover)
    }
  }

  const handleUploadNew = () => {
    setShowAttachmentPopover(false)
    triggerAttachmentUpload()
  }

  const handleSelectExisting = () => {
    setShowAttachmentPopover(false)
    console.log('Select from existing - to be implemented')
  }

  const handleAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (onAttachmentUpload) {
      onAttachmentUpload(event)
    }
  }

  return (
    <div
      className={`bg-transparent h-full flex flex-col w-full max-w-full ${
        showHoverStyles
          ? 'hover:bg-[#FBF9FF] hover:border hover:border-[#8D53F8] hover:rounded-[4px] transition-all duration-200'
          : ''
      }`}
      style={{ paddingBottom: '8px' }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
          /* Ensure editor root and ALL children are forced to Nunito Sans */
          [contenteditable], 
          [contenteditable] * {
            font-family: var(--font-body) !important;
            font-synthesis: weight style;
          }

          [contenteditable]:empty:before {
            content: attr(data-placeholder);
            color: #9ca3af;
            pointer-events: none;
            font-family: var(--font-body) !important;
          }
          [contenteditable] strong,
          [contenteditable] b {
            font-weight: 800 !important;
          }
          [contenteditable] em,
          [contenteditable] i {
            font-style: italic !important;
          }
          [contenteditable] u {
            text-decoration: underline !important;
            text-underline-offset: 2px;
          }
          [contenteditable] s,
          [contenteditable] strike,
          [contenteditable] del {
            text-decoration: line-through !important;
          }
          [contenteditable] ul {
            list-style-type: disc;
            margin: 0.5em 0;
            padding-left: 1.5em;
          }
          [contenteditable] ol {
            list-style-type: decimal;
            margin: 0.5em 0;
            padding-left: 1.5em;
          }
          [contenteditable] li {
            margin: 0.25em 0;
            line-height: 1.5;
          }
        `
        }}
      />

      <div className='flex flex-col flex-1 min-h-0 w-full max-w-full overflow-hidden'>
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onKeyUp={saveSelectionFromWindow}
          onMouseUp={saveSelectionFromWindow}
          onPaste={handlePaste}
          className={`focus:outline-none text-gray-800 flex-1 overflow-y-auto w-full max-w-full ${className}`}
          style={{
            position: 'relative',
            minHeight,
            maxHeight: minHeight ? minHeight : '',
            overflowY: 'auto',
            wordWrap: 'break-word',
            overflowWrap: 'break-word',
            wordBreak: 'break-word'
          }}
          suppressContentEditableWarning={true}
          data-placeholder={placeholder}
          tabIndex={0}
        />

        {maxLength && (
          <div
            className={`flex items-center justify-between px-2 py-1 text-xs border-t border-gray-200 gap-2 w-full max-w-full ${getBackgroundColor()}`}
          >
            <span className='text-red-500 font-medium'>
              {hasExceededLimit
                ? `Content cannot exceed ${maxLength} characters. Content may be trimmed.`
                : characterCount >= maxLength - 1
                  ? `Approaching limit. Content will be trimmed if it exceeds ${maxLength} characters.`
                  : ''}
            </span>

            <span
              className={
                characterCount >= maxLength - 1
                  ? 'text-red-500 font-medium'
                  : 'text-gray-500'
              }
            >
              {characterCount} / {maxLength} characters
            </span>
        </div>
      )}
    </div>

      <div
        className='relative'
        style={{ marginTop: 'auto', paddingBottom: '8px', paddingLeft: '8px', overflow: 'visible' }}
      >
        <div
          className='flex bg-white items-center gap-2 pl-3 pr-3 h-[32px] w-fit z-[15]'
          style={{ boxShadow: '0px 0px 8px 0px #0000001F' }}
        >
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[13px] font-semibold hover:bg-gray-200 transition-colors ${
              isFormatActive('bold') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('bold')
            }}
            title='Bold'
          >
            B
          </button>
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[13px] italic hover:bg-gray-200 transition-colors ${
              isFormatActive('italic') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('italic')
            }}
            title='Italic'
          >
            I
          </button>
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[13px] underline hover:bg-gray-200 transition-colors ${
              isFormatActive('underline') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('underline')
            }}
            title='Underline'
          >
            U
          </button>
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[13px] line-through hover:bg-gray-200 transition-colors ${
              isFormatActive('strikethrough') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('strikeThrough')
            }}
            title='Strikethrough'
          >
            S
          </button>

          <div className='w-px h-6 bg-gray-300 mx-1'></div>

          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[12px] hover:bg-gray-200 transition-colors ${
              isFormatActive('justifyLeft') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('justifyLeft')
            }}
            title='Align Left'
          >
            L
          </button>
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[12px] hover:bg-gray-200 transition-colors ${
              isFormatActive('justifyCenter') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('justifyCenter')
            }}
            title='Align Center'
          >
            C
          </button>
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[12px] hover:bg-gray-200 transition-colors ${
              isFormatActive('justifyRight') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('justifyRight')
            }}
            title='Align Right'
          >
            R
          </button>
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded text-[12px] hover:bg-gray-200 transition-colors ${
              isFormatActive('justify') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-700'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('justify')
            }}
            title='Justify'
          >
            J
          </button>

          <div className='w-px h-6 bg-gray-300 mx-1'></div>

          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded hover:bg-gray-200 transition-colors ${
              isFormatActive('unorderedList') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-600'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('insertUnorderedList')
            }}
            title='Bullet List'
          >
            <svg className='w-4 h-4' fill='currentColor' viewBox='0 0 24 24'>
              <path d='M4 6h2v2H4V6zm0 5h2v2H4v-2zm0 5h2v2H4v-2zm16-8V6H8v2h12zm0 5v-2H8v2h12zm0 5v-2H8v2h12z' />
            </svg>
          </button>
          <button
            type='button'
            className={`cursor-pointer p-1.5 rounded hover:bg-gray-200 transition-colors ${
              isFormatActive('orderedList') ? 'bg-[#F4EEFF] text-blue-600' : 'text-gray-600'
            }`}
            onMouseDown={(e) => {
              e.preventDefault()
              handleCommand('insertOrderedList')
            }}
            title='Numbered List'
          >
            <svg className='w-4 h-4' fill='currentColor' viewBox='0 0 24 24'>
              <path d='M2 17h2v.5H3v1h1v.5H2v1h3v-4H2v1zm1-9h1V4H2v1h1v3zm-1 3h1.8L2 13.1v.9h3v-1H3.2L5 10.9V10H2v1zm5-6v2h14V5H7zm0 14h14v-2H7v2zm0-6h14v-2H7v2z' />
            </svg>
          </button>

          <div className='w-px h-6 bg-gray-300 mx-1'></div>

          {!hideTableButton && (
            <button
              type='button'
              className='cursor-pointer p-1.5 rounded text-[12px] hover:bg-gray-200 transition-colors text-gray-700'
              onClick={() => setShowTableModal(true)}
              title='Insert Table'
            >
              Tbl
            </button>
          )}

          <button
            type='button'
            className='cursor-pointer p-1.5 rounded text-[12px] hover:bg-gray-200 transition-colors text-gray-700'
            onClick={openLinkModal}
            title='Insert Link'
          >
            Link
          </button>
          {!hideImageButton && (
            <button
              type='button'
              className={`p-1.5 rounded text-[12px] transition-colors ${
                imageCount >= MAX_IMAGES
                  ? 'opacity-50 cursor-not-allowed text-gray-400'
                  : 'cursor-pointer hover:bg-gray-200 text-gray-700'
              }`}
              onClick={imageCount >= MAX_IMAGES ? undefined : triggerImageUpload}
              title={
                imageCount >= MAX_IMAGES
                  ? `Maximum ${MAX_IMAGES} images reached. Remove some images to add more.`
                  : `Insert Image (max 5MB, ${imageCount}/${MAX_IMAGES} images)`
              }
              disabled={imageCount >= MAX_IMAGES}
            >
              Img
            </button>
          )}
          {origin === 'compose-email-modal' && (
            <div className='relative'>
              <button
                type='button'
                className={`p-1.5 rounded transition-colors ${
                  showAttachmentPopover ? 'bg-[#F4EEFF] text-blue-600' : 'hover:bg-gray-200 text-gray-600'
                }`}
                onClick={handleAttachmentPopoverToggle}
                title='Add Attachment'
              >
                <svg className='w-4 h-4' fill='currentColor' viewBox='0 0 20 20'>
                  <path
                    fillRule='evenodd'
                    d='M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z'
                    clipRule='evenodd'
                  />
                </svg>
              </button>

              {showAttachmentPopover && (
                <div
                  ref={attachmentPopoverRef}
                  className='absolute z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-2 -mb-2 left-0 min-w-[180px] bottom-full'
                >
                  <div className='space-y-1'>
                    <button
                      type='button'
                      className='w-full cursor-pointer text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors flex items-center gap-2'
                      onClick={handleSelectExisting}
                    >
                      <svg
                        className='w-4 h-4'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10'
                        />
                      </svg>
                      Select from CRM Library
                    </button>
                    <button
                      type='button'
                      className='w-full cursor-pointer text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors flex items-center gap-2'
                      onClick={handleUploadNew}
                    >
                      <svg
                        className='w-4 h-4'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth={2}
                          d='M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12'
                        />
                      </svg>
                      Upload new file
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className='relative'>
            <button
              ref={emojiButtonRef}
              type='button'
              className='cursor-pointer p-1.5 rounded hover:bg-gray-200 transition-colors text-gray-600'
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              title='Insert Emoji'
            >
              <span role='img' aria-label='emoji'>
                🙂
              </span>
            </button>

            {showEmojiPicker && (
              <div
                ref={emojiPickerRef}
                className='absolute z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-3'
                style={{
                  bottom: '100%',
                  left: 0,
                  marginBottom: '8px'
                }}
              >
                <div className='grid grid-cols-8 gap-1 max-h-48 overflow-y-auto'>
                  {[
                    '😀',
                    '😃',
                    '😄',
                    '😁',
                    '😅',
                    '😂',
                    '🤣',
                    '😊',
                    '😇',
                    '🙂',
                    '🙃',
                    '😉',
                    '😌',
                    '😍',
                    '🥰',
                    '😘',
                    '😗',
                    '😙',
                    '😚',
                    '☺️',
                    '😋',
                    '😛',
                    '😝',
                    '😜',
                    '🤪',
                    '🤨',
                    '🧐',
                    '🤓',
                    '😎',
                    '🥳',
                    '😏',
                    '😒',
                    '👍',
                    '👎',
                    '👏',
                    '🙌',
                    '👐',
                    '🤝',
                    '🙏',
                    '✌️',
                    '❤️',
                    '🧡',
                    '💛',
                    '💚',
                    '💙',
                    '💜',
                    '🖤',
                    '🤍',
                    '💯',
                    '💢',
                    '💥',
                    '💫',
                    '💦',
                    '💨',
                    '🕊️',
                    '🦋',
                    '🌟',
                    '⭐',
                    '🌈',
                    '☀️',
                    '🌙',
                    '⚡',
                    '🔥',
                    '💧'
                  ].map(emoji => (
                    <button
                      key={emoji}
                      type='button'
                      className='cursor-pointer p-1 hover:bg-gray-100 rounded text-lg'
                      onClick={() => insertEmoji(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <input
            type='file'
            accept='image/*'
            ref={fileInputRef}
            onChange={e => {
              const file = e.target.files?.[0]
              if (file) {
                const currentImageCount = countImages()
                if (currentImageCount >= MAX_IMAGES) {
                  toast.error(
                    `Maximum of ${MAX_IMAGES} images allowed. Please remove some images before adding new ones.`
                  )
                  e.target.value = ''
                  return
                }

                const maxSize = 5 * 1024 * 1024
                if (file.size > maxSize) {
                  const fileSizeFormatted = formatFileSize(file.size)
                  const maxSizeFormatted = formatFileSize(maxSize)
                  toast.error(
                    `Image size (${fileSizeFormatted}) exceeds the maximum allowed size of ${maxSizeFormatted}. Please choose a smaller image.`
                  )
                  e.target.value = ''
                  return
                }
                handleImageUpload(file)
              }
              e.target.value = ''
            }}
            style={{ display: 'none' }}
          />
          {origin === 'compose-email-modal' && (
            <input
              type='file'
              multiple
              ref={attachmentInputRef}
              onChange={handleAttachmentChange}
              style={{ display: 'none' }}
            />
          )}
        </div>
      </div>

      {showLinkModal && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
          <div className='bg-white rounded-lg p-6 w-96'>
            <h3 className='text-lg font-semibold mb-4'>Insert Link</h3>
            <div className='space-y-4'>
              <div>
                <label
                  htmlFor='link-text'
                  className='block text-sm font-medium text-gray-700 mb-2'
                >
                  Link Text
                </label>
                <input
                  id='link-text'
                  type='text'
                  value={linkText}
                  onChange={e => setLinkText(e.target.value)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#8D53F8]'
                  placeholder='Enter link text'
                />
              </div>
              <div>
                <label
                  htmlFor='link-url'
                  className='block text-sm font-medium text-gray-700 mb-2'
                >
                  URL
                </label>
                <input
                  id='link-url'
                  type='url'
                  value={linkUrl}
                  onChange={e => setLinkUrl(e.target.value)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#8D53F8]'
                  placeholder='Enter URL'
                />
              </div>
              <div className='flex justify-end gap-2'>
                <button
                  type='button'
                  className='cursor-pointer px-3 py-1 border border-gray-300 rounded text-sm'
                  onClick={() => setShowLinkModal(false)}
                >
                  Cancel
                </button>
                <button
                  type='button'
                  className='cursor-pointer px-3 py-1 bg-[#8D53F8] text-white rounded text-sm disabled:cursor-not-allowed disabled:opacity-50'
                  onClick={insertLink}
                  disabled={!linkUrl || !linkText}
                >
                  Insert
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTableModal && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
          <div className='bg-white rounded-lg p-6 w-96'>
            <h3 className='text-lg font-semibold mb-4'>Insert Table</h3>
            <div className='space-y-4'>
              <div>
                <label
                  htmlFor='table-rows'
                  className='block text-sm font-medium text-gray-700 mb-2'
                >
                  Rows
                </label>
                <input
                  id='table-rows'
                  type='number'
                  min='1'
                  max='20'
                  value={tableRows}
                  onChange={e =>
                    setTableRows(Math.max(1, parseInt(e.target.value || '1', 10)))
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#8D53F8]'
                />
              </div>
              <div>
                <label
                  htmlFor='table-cols'
                  className='block text-sm font-medium text-gray-700 mb-2'
                >
                  Columns
                </label>
                <input
                  id='table-cols'
                  type='number'
                  min='1'
                  max='10'
                  value={tableCols}
                  onChange={e =>
                    setTableCols(Math.max(1, parseInt(e.target.value || '1', 10)))
                  }
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#8D53F8]'
                />
              </div>
              <div className='flex justify-end gap-2'>
                <button
                  type='button'
                  className='cursor-pointer px-3 py-1 border border-gray-300 rounded text-sm'
                  onClick={() => setShowTableModal(false)}
                >
                  Cancel
                </button>
                <button
                  type='button'
                  className='cursor-pointer px-3 py-1 bg-[#8D53F8] text-white rounded text-sm'
                  onClick={insertTable}
                >
                  Insert Table
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CustomQuillEditor
