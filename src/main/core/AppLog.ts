import type { BrowserWindow } from 'electron'
class AppLog {
  window!: BrowserWindow

  init(win: BrowserWindow) {
    this.window = win
  }

  private log(flag: 'debug' | 'info' | 'error', msg: string) {
    if (!this.window || this.window.isDestroyed()) {
      return
    }
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const time = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    const message = `[${time}] [${flag}] : ${msg}`
    this.window.webContents.send('APP-On-Log', 'APP-On-Log', message)
  }

  debug(msg: string) {
    this.log('debug', msg)
  }

  info(msg: string) {
    this.log('debug', msg)
  }

  error(msg: string) {
    this.log('error', msg)
  }
}

export default new AppLog()
