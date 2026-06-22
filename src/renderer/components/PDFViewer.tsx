import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

interface PDFViewerProps {
  pdfBuffer: Uint8Array | null
  currentPage: number
  scale: number
  onDocumentLoad: (numPages: number) => void
  isScreenshotMode: boolean
}

function PDFViewer({ pdfBuffer, currentPage, scale, onDocumentLoad, isScreenshotMode }: PDFViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null)

  useEffect(() => {
    if (!pdfBuffer) {
      pdfDocRef.current = null
      return
    }

    setLoading(true)
    setError(null)

    const loadPDF = async () => {
      try {
        // PDF.js可能会转移/接管传入的TypedArray，这里传副本以保护App中保存的原始文件数据
        const pdfData = new Uint8Array(pdfBuffer)
        const pdf = await pdfjsLib.getDocument({ data: pdfData }).promise
        pdfDocRef.current = pdf
        onDocumentLoad(pdf.numPages)
        renderPage(currentPage)
      } catch (err) {
        console.error('Failed to load PDF:', err)
        setError('PDF加载失败，请检查文件是否损坏')
      } finally {
        setLoading(false)
      }
    }

    loadPDF()
  }, [pdfBuffer, onDocumentLoad])

  useEffect(() => {
    if (pdfDocRef.current) {
      renderPage(currentPage)
    }
  }, [currentPage, scale])

  const renderPage = async (pageNumber: number) => {
    if (!pdfDocRef.current || !canvasRef.current) return

    setLoading(true)
    try {
      const page = await pdfDocRef.current.getPage(pageNumber)
      const viewport = page.getViewport({ scale })

      const canvas = canvasRef.current
      const context = canvas.getContext('2d')
      if (!context) return

      // 高DPI渲染：按设备像素比放大canvas实际尺寸，CSS尺寸保持viewport大小
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.floor(viewport.width * dpr)
      canvas.height = Math.floor(viewport.height * dpr)
      canvas.style.width = `${Math.floor(viewport.width)}px`
      canvas.style.height = `${Math.floor(viewport.height)}px`

      const transform = dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined

      const renderContext = {
        canvas: canvas,
        canvasContext: context,
        viewport: viewport,
        transform,
      }

      await page.render(renderContext as any).promise
    } catch (err) {
      console.error('Failed to render page:', err)
      setError('页面渲染失败')
    } finally {
      setLoading(false)
    }
  }

  if (!pdfBuffer) {
    return null
  }

  return (
    <div className="flex-1 overflow-auto bg-gray-200 flex justify-center p-4">
      <div className={`relative bg-white shadow-lg ${isScreenshotMode ? 'border-4 border-purple-500' : ''}`}>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 z-10">
            <div className="text-center p-4">
              <div className="text-red-500 text-xl mb-2">❌</div>
              <p className="text-red-600">{error}</p>
            </div>
          </div>
        )}

        <canvas
          ref={canvasRef}
          className="max-w-full"
          style={{
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
          }}
        />
      </div>
    </div>
  )
}

export default PDFViewer
