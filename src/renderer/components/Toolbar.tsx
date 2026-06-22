import { useState, useEffect } from 'react'

interface ToolbarProps {
  onOpenFile: () => void
  currentPage: number
  totalPages: number
  scale: number
  onScaleChange: (scale: number) => void
  onPrevPage: () => void
  onNextPage: () => void
  onJumpToPage: (page: number) => void
  onOpenSplitPanel: () => void
  onScreenshot: () => void
  hasPDF: boolean
}

function Toolbar({
  onOpenFile,
  currentPage,
  totalPages,
  scale,
  onScaleChange,
  onPrevPage,
  onNextPage,
  onJumpToPage,
  onOpenSplitPanel,
  onScreenshot,
  hasPDF,
}: ToolbarProps) {
  const [jumpPage, setJumpPage] = useState(currentPage.toString())

  // 当外部currentPage变化时（翻页/快捷键），同步更新输入框显示
  useEffect(() => {
    setJumpPage(currentPage.toString())
  }, [currentPage])

  const handleJump = () => {
    const page = parseInt(jumpPage)
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      onJumpToPage(page)
    }
    setJumpPage(currentPage.toString())
  }

  const scaleOptions = [
    { label: '50%', value: 0.5 },
    { label: '75%', value: 0.75 },
    { label: '100%', value: 1.0 },
    { label: '125%', value: 1.25 },
    { label: '150%', value: 1.5 },
    { label: '200%', value: 2.0 },
  ]

  return (
    <div className="bg-white shadow-md px-4 py-2 flex items-center justify-between gap-4 border-b border-gray-200">
      {/* 左侧：文件操作 */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenFile}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors font-medium flex items-center gap-2"
        >
          <span>📂</span>
          <span>打开PDF</span>
        </button>

        <button
          onClick={onOpenSplitPanel}
          disabled={!hasPDF}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors font-medium flex items-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          <span>✂️</span>
          <span>切分PDF</span>
        </button>

        <button
          onClick={onScreenshot}
          disabled={!hasPDF}
          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors font-medium flex items-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          <span>📸</span>
          <span>截图</span>
        </button>
      </div>

      {/* 中间：PDF控制 */}
      {hasPDF && (
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={onPrevPage}
              disabled={currentPage <= 1}
              className="px-3 py-1.5 bg-gray-200 rounded hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ←
            </button>

            <div className="flex items-center gap-1">
              <input
                type="text"
                value={jumpPage}
                onChange={(e) => setJumpPage(e.target.value)}
                onBlur={handleJump}
                onKeyDown={(e) => e.key === 'Enter' && handleJump()}
                className="w-12 px-2 py-1 border border-gray-300 rounded text-center"
              />
              <span className="text-gray-600">/ {totalPages}</span>
            </div>

            <button
              onClick={onNextPage}
              disabled={currentPage >= totalPages}
              className="px-3 py-1.5 bg-gray-200 rounded hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              →
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={scale}
              onChange={(e) => onScaleChange(parseFloat(e.target.value))}
              className="px-2 py-1.5 border border-gray-300 rounded bg-white"
            >
              {scaleOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* 右侧：占位 */}
      <div className="flex items-center gap-2">
        <span className="text-gray-500 text-sm">PDF Cut v1.0.0</span>
      </div>
    </div>
  )
}

export default Toolbar
