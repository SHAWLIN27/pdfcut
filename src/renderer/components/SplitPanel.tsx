import { useState } from 'react'
import { validateFileName } from '../utils/validate'

interface SplitPanelProps {
  onClose: () => void
  onSplit: (pageRange: string, outputFileName: string) => Promise<{ success: boolean; error?: string }>
  totalPages: number
  defaultFileName: string
}

function SplitPanel({ onClose, onSplit, totalPages, defaultFileName }: SplitPanelProps) {
  const [pageRange, setPageRange] = useState('')
  const [outputFileName, setOutputFileName] = useState(defaultFileName)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSplit = async () => {
    if (!pageRange.trim()) {
      setError('请输入页码范围')
      return
    }

    if (!validateFileName(outputFileName)) {
      setError('文件名包含非法字符，请重新输入')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const result = await onSplit(pageRange, outputFileName)
      if (result.success) {
        setSuccess('PDF切分成功！文件已保存')
        setPageRange('')
      } else {
        setError(result.error || '切分失败，请重试')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-80 bg-white border-l border-gray-200 shadow-lg flex flex-col">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">✂️ PDF切分</h3>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700 text-xl"
        >
          ×
        </button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              页码范围
            </label>
            <input
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="例如：1-5,7,10-12"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              支持格式：单个页码（3）、范围（1-5）、逗号分隔多个范围<br />
              总页数：{totalPages}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              输出文件名
            </label>
            <input
              type="text"
              value={outputFileName}
              onChange={(e) => setOutputFileName(e.target.value)}
              placeholder="请输入输出文件名"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
              ❌ {error}
            </div>
          )}

          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded text-green-600 text-sm">
              ✅ {success}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-gray-200">
        <button
          onClick={handleSplit}
          disabled={loading || totalPages === 0}
          className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>切分中...</span>
            </>
          ) : (
            <>
              <span>✂️</span>
              <span>开始切分</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default SplitPanel
