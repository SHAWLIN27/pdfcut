import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { PDFDocument } from 'pdf-lib'

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
// │
process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = app.isPackaged
  ? process.env.DIST
  : path.join(process.env.DIST, '../public')

let win: BrowserWindow | null

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'PDF Cut - PDF快捷切分工具',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    // Open devTool if the app is not packaged
    // win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(process.env.DIST!, 'index.html'))
  }

  win.on('closed', () => {
    win = null
  })
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(createWindow)

// IPC handlers
ipcMain.handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
  })
  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0]
    const fileBuffer = fs.readFileSync(filePath)
    return {
      filePath,
      fileName: path.basename(filePath),
      fileSize: fileBuffer.length,
      fileBuffer: fileBuffer.toString('base64'),
    }
  }
  return null
})

ipcMain.handle('save-file-dialog', async (_, defaultFileName: string, filters: any[]) => {
  const result = await dialog.showSaveDialog({
    defaultPath: defaultFileName,
    filters: filters || [
      { name: 'PDF Files', extensions: ['pdf'] },
      { name: 'PNG Images', extensions: ['png'] },
      { name: 'JPG Images', extensions: ['jpg', 'jpeg'] },
    ],
  })
  return result.canceled ? null : result.filePath
})

ipcMain.handle(
  'split-pdf',
  async (_, source: { path?: string; base64?: string }, pageRanges: number[], outputPath: string) => {
    try {
      const pdfBuffer = source.path && fs.existsSync(source.path)
        ? fs.readFileSync(source.path)
        : Buffer.from(source.base64 || '', 'base64')

      if (pdfBuffer.length === 0) {
        throw new Error('PDF源文件读取失败')
      }

      const pdfDoc = await PDFDocument.load(pdfBuffer)
      const newPdfDoc = await PDFDocument.create()

      // Copy selected pages (page numbers are 0-indexed in pdf-lib)
      const pages = await newPdfDoc.copyPages(pdfDoc, pageRanges.map(p => p - 1))
      pages.forEach(page => {
        newPdfDoc.addPage(page)
      })

      const pdfBytes = await newPdfDoc.save()
      fs.writeFileSync(outputPath, pdfBytes)

      return { success: true, path: outputPath }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  },
)

ipcMain.handle('save-image', async (_, base64Data: string, outputPath: string) => {
  try {
    // base64Data 格式: "data:image/png;base64,xxxx" 或纯 base64
    const base64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data
    const buffer = Buffer.from(base64, 'base64')
    fs.writeFileSync(outputPath, buffer)
    return { success: true, path: outputPath }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})
