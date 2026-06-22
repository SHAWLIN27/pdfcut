/**
 * 解析页码范围字符串
 * 支持格式：1-5,7,10-12
 * @param rangeStr 页码范围字符串
 * @param maxPage 最大页码
 * @returns 页码数组（从1开始）
 */
export function parsePageRanges(rangeStr: string, maxPage: number): number[] {
  if (!rangeStr.trim()) {
    throw new Error('页码范围不能为空')
  }

  const ranges = rangeStr.split(',').map(r => r.trim())
  const pages = new Set<number>()

  for (const range of ranges) {
    if (range.includes('-')) {
      // 范围格式：1-5
      const [startStr, endStr] = range.split('-').map(s => s.trim())
      const start = parseInt(startStr)
      const end = parseInt(endStr)

      if (isNaN(start) || isNaN(end)) {
        throw new Error(`无效的页码范围：${range}`)
      }

      if (start < 1 || end > maxPage || start > end) {
        throw new Error(`页码范围超出有效范围：${range}（有效范围 1-${maxPage}）`)
      }

      for (let i = start; i <= end; i++) {
        pages.add(i)
      }
    } else {
      // 单个页码
      const page = parseInt(range)
      if (isNaN(page)) {
        throw new Error(`无效的页码：${range}`)
      }

      if (page < 1 || page > maxPage) {
        throw new Error(`页码超出有效范围：${page}（有效范围 1-${maxPage}）`)
      }

      pages.add(page)
    }
  }

  const sortedPages = Array.from(pages).sort((a, b) => a - b)

  if (sortedPages.length === 0) {
    throw new Error('未选择任何有效页码')
  }

  return sortedPages
}

/**
 * 验证文件名是否合法
 */
export function validateFileName(fileName: string): boolean {
  if (!fileName.trim()) {
    return false
  }
  // 检查是否包含非法字符
  const invalidChars = /[<>:"/\\|?*\x00-\x1F]/
  return !invalidChars.test(fileName)
}
