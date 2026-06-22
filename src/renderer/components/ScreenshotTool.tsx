import { useState, useRef, useEffect } from 'react'
import html2canvas from 'html2canvas'

interface ScreenshotToolProps {
  onClose: () => void
  onSave: (base64Data: string, fileName: string) => Promise<{ success: boolean; error?: string } | undefined>
  defaultFileName?: string
}

interface SelectionArea {
  startX: number
  startY: number
  endX: number
  endY: number
}

function ScreenshotTool({ onClose, onSave, defaultFileName }: ScreenshotToolProps) {
  const [isSelecting, setIsSelecting] = useState(false)
  const [selection, setSelection] = useState<SelectionArea | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [fileName, setFileName] = useState(defaultFileName || `screenshot_${Date.now()}.png`)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewImage) {
          setPreviewImage(null)
          setSelection(null)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose, previewImage])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (previewImage) return

    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return

    setIsSelecting(true)
    setSelection({
      startX: e.clientX - rect.left,
      startY: e.clientY - rect.top,
      endX: e.clientX - rect.left,
      endY: e.clientY - rect.top,
    })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isSelecting || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    setSelection(prev => {
      if (!prev) return null
      return {
        ...prev,
        endX: Math.max(0, Math.min(e.clientX - rect.left, rect.width)),
        endY: Math.max(0, Math.min(e.clientY - rect.top, rect.height)),
      }
    })
  }

  const handleMouseUp = async () => {
    if (!isSelecting || !selection) return
    setIsSelecting(false)

    // 检查选择区域是否有效
    const width = Math.abs(selection.endX - selection.startX)
    const height = Math.abs(selection.endY - selection.startY)
    if (width < 10 || height < 10) {
      setSelection(null)
      return
    }

    // 截取选中区域
    setLoading(true)

    // 截图前隐藏遮罩层和提示，避免被截入
    const overlay = containerRef.current
    const prevDisplay = overlay?.style.display
    if (overlay) overlay.style.display = 'none'

    try {
      // 等待一帧让DOM更新
      await new Promise(resolve => requestAnimationFrame(resolve))

      const canvas = await html2canvas(document.body, {
        x: Math.min(selection.startX, selection.endX),
        y: Math.min(selection.startY, selection.endY),
        width: width,
        height: height,
        useCORS: true,
        scale: window.devicePixelRatio,
        backgroundColor: '#ffffff',
      })

      const dataUrl = canvas.toDataURL('image/png')
      setPreviewImage(dataUrl)
    } catch (err) {
      console.error('Screenshot failed:', err)
      setError('截图失败，请重试')
    } finally {
      // 恢复遮罩显示
      if (overlay) overlay.style.display = prevDisplay || ''
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!previewImage) return

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const result = await onSave(previewImage, fileName)
      if (!result) {
        // 用户取消保存
        return
      }
      if (result.success) {
        setSuccess('截图保存成功！')
        setTimeout(() => {
          onClose()
        }, 1500)
      } else {
        setError(result.error || '保存失败，请重试')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setPreviewImage(null)
    setSelection(null)
    setError(null)
    setSuccess(null)
  }

  const getSelectionStyle = () => {
    if (!selection) return {}

    const left = Math.min(selection.startX, selection.endX)
    const top = Math.min(selection.startY, selection.endY)
    const width = Math.abs(selection.endX - selection.startX)
    const height = Math.abs(selection.endY - selection.startY)

    return {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    }
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 bg-black bg-opacity-50 z-50 cursor-crosshair"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* 选择区域遮罩 */}
      {selection && !previewImage && (
        <>
          <div
            className="absolute bg-purple-500 border-2 border-purple-300 opacity-50"
            style={getSelectionStyle()}
          />
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white px-4 py-2 rounded-lg shadow-lg text-sm">
            拖动选择要截取的区域，按ESC取消
          </div>
        </>
      )}

      {/* 加载状态 */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70 z-60">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p>处理中...</p>
          </div>
        </div>
      )}

      {/* 预览弹窗 */}
      {previewImage && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-80 z-60">
          <div className="bg-white rounded-lg shadow-2xl max-w-[90%] max-h-[90%] overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">📸 截图预览</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleReset}
                  className="px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors text-sm"
                >
                  重新截取
                </button>
                <button
                  onClick={onClose}
                  className="text-gray-500 hover:text-gray-700 text-xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <img
                  src={previewImage}
                  alt="Screenshot preview"
                  className="max-w-full max-h-[50vh] border border-gray-200 rounded shadow"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  文件名
                </label>
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                  ❌ {error}
                </div>
              )}

              {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-green-600 text-sm">
                  ✅ {success}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  onClick={handleReset}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors font-medium"
                >
                  取消
                </button>
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  保存图片
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 顶部提示 */}
      {!selection && !previewImage && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white px-6 py-3 rounded-lg shadow-lg text-center">
          <p className="text-gray-800 font-medium">📸 截图模式</p>
          <p className="text-sm text-gray-600 mt-1">拖动鼠标选择要截取的区域，按ESC退出</p>
        </div>
      )}
    </div>
  )
}

export default ScreenshotTool
