import { useState, useCallback, useEffect } from 'react'
import { ipcRenderer } from 'electron'
import Toolbar from './components/Toolbar'
import PDFViewer from './components/PDFViewer'
import SplitPanel from './components/SplitPanel'
import ScreenshotTool from './components/ScreenshotTool'
import { parsePageRanges } from './utils/validate'

function uint8ArrayToBase64(buffer: Uint8Array) {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < buffer.length; i += chunkSize) {
    const chunk = buffer.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary)
}

function App() {
  const [pdfFile, setPdfFile] = useState<{
    path: string
    name: string
    buffer: Uint8Array
    base64: string
    numPages: number
  } | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [scale, setScale] = useState(1.0)
  const [isSplitPanelOpen, setIsSplitPanelOpen] = useState(false)
  const [isScreenshotMode, setIsScreenshotMode] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const loadPDFFromBuffer = useCallback((filePath: string, fileName: string, buffer: Uint8Array) => {
    // 立即保留一份base64，避免PDF.js渲染时转移/修改Uint8Array后切分无法读取
    const base64 = uint8ArrayToBase64(buffer)
    setPdfFile({
      path: filePath,
      name: fileName,
      buffer,
      base64,
      numPages: 0,
    })
    setCurrentPage(1)
    setIsSplitPanelOpen(false)
    setIsScreenshotMode(false)
  }, [])

  const handleOpenFile = useCallback(async () => {
    const result = await ipcRenderer.invoke('open-file-dialog')
    if (result) {
      const buffer = Uint8Array.from(atob(result.fileBuffer), c => c.charCodeAt(0))
      loadPDFFromBuffer(result.filePath, result.fileName, buffer)
    }
  }, [loadPDFFromBuffer])

  // 拖拽上传支持
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(true)
    }

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      // 只在离开窗口时设为false
      if (e.clientX === 0 && e.clientY === 0) {
        setIsDragging(false)
      }
    }

    const handleDrop = async (e: DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      const files = e.dataTransfer?.files
      if (!files || files.length === 0) return

      const file = files[0]
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        alert('请选择PDF文件')
        return
      }

      const arrayBuffer = await file.arrayBuffer()
      const buffer = new Uint8Array(arrayBuffer)
      loadPDFFromBuffer((file as any).path || file.name, file.name, buffer)
    }

    window.addEventListener('dragover', handleDragOver)
    window.addEventListener('dragleave', handleDragLeave)
    window.addEventListener('drop', handleDrop)

    return () => {
      window.removeEventListener('dragover', handleDragOver)
      window.removeEventListener('dragleave', handleDragLeave)
      window.removeEventListener('drop', handleDrop)
    }
  }, [loadPDFFromBuffer])

  // 快捷键支持
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
        e.preventDefault()
        handleOpenFile()
      }
      if (pdfFile && !isScreenshotMode) {
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          setCurrentPage(p => Math.max(1, p - 1))
        }
        if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          setCurrentPage(p => Math.min(pdfFile.numPages || p, p + 1))
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleOpenFile, pdfFile, isScreenshotMode])

  const handleSplitPDF = useCallback(async (pageRangeStr: string, outputFileName: string) => {
    if (!pdfFile) return

    try {
      const pageRanges = parsePageRanges(pageRangeStr, pdfFile.numPages)
      if (pageRanges.length === 0) {
        throw new Error('无效的页码范围')
      }

      const outputPath = await ipcRenderer.invoke('save-file-dialog', outputFileName, [
        { name: 'PDF Files', extensions: ['pdf'] },
      ])

      if (!outputPath) return

      const source = {
        path: pdfFile.path,
        base64: pdfFile.base64,
      }
      const result = await ipcRenderer.invoke('split-pdf', source, pageRanges, outputPath)
      return result
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }, [pdfFile])

  const handleSaveScreenshot = useCallback(async (base64Data: string, fileName: string) => {
    try {
      const outputPath = await ipcRenderer.invoke('save-file-dialog', fileName, [
        { name: 'PNG Images', extensions: ['png'] },
        { name: 'JPG Images', extensions: ['jpg', 'jpeg'] },
      ])

      if (!outputPath) return

      const result = await ipcRenderer.invoke('save-image', base64Data, outputPath)
      return result
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  }, [])

  const handleDocumentLoad = useCallback((numPages: number) => {
    setPdfFile(prev => prev ? { ...prev, numPages } : null)
  }, [])

  return (
    <div className="flex flex-col h-full bg-gray-100">
      <Toolbar
        onOpenFile={handleOpenFile}
        currentPage={currentPage}
        totalPages={pdfFile?.numPages || 0}
        scale={scale}
        onScaleChange={setScale}
        onPrevPage={() => setCurrentPage(p => Math.max(1, p - 1))}
        onNextPage={() => setCurrentPage(p => Math.min(pdfFile?.numPages || p, p + 1))}
        onJumpToPage={setCurrentPage}
        onOpenSplitPanel={() => setIsSplitPanelOpen(true)}
        onScreenshot={() => setIsScreenshotMode(true)}
        hasPDF={!!pdfFile}
      />

      <div className="flex flex-1 overflow-hidden">
        <PDFViewer
          pdfBuffer={pdfFile?.buffer || null}
          currentPage={currentPage}
          scale={scale}
          onDocumentLoad={handleDocumentLoad}
          isScreenshotMode={isScreenshotMode}
        />

        {isSplitPanelOpen && (
          <SplitPanel
            onClose={() => setIsSplitPanelOpen(false)}
            onSplit={handleSplitPDF}
            totalPages={pdfFile?.numPages || 0}
            defaultFileName={pdfFile?.name.replace('.pdf', '_split.pdf') || 'output.pdf'}
          />
        )}
      </div>

      {isScreenshotMode && (
        <ScreenshotTool
          onClose={() => setIsScreenshotMode(false)}
          onSave={handleSaveScreenshot}
          defaultFileName={
            pdfFile
              ? `${pdfFile.name.replace(/\.pdf$/i, '')}_p${currentPage}.png`
              : `screenshot_${Date.now()}.png`
          }
        />
      )}

      {!pdfFile && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 bg-opacity-90">
          <div className="text-center p-8 bg-white rounded-lg shadow-lg">
            <div className="text-6xl mb-4">📄</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">欢迎使用 PDF Cut</h2>
            <p className="text-gray-600 mb-6">点击下方按钮打开PDF文件，或拖拽PDF文件到此处</p>
            <button
              onClick={handleOpenFile}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              选择PDF文件
            </button>
            <p className="text-xs text-gray-400 mt-4">快捷键：Ctrl/Cmd + O</p>
          </div>
        </div>
      )}

      {/* 拖拽提示遮罩 */}
      {isDragging && (
        <div className="absolute inset-0 bg-blue-500 bg-opacity-20 border-4 border-dashed border-blue-500 z-50 flex items-center justify-center pointer-events-none">
          <div className="text-center p-8 bg-white rounded-lg shadow-2xl">
            <div className="text-6xl mb-4">📥</div>
            <h2 className="text-2xl font-bold text-blue-600">释放以打开PDF文件</h2>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
