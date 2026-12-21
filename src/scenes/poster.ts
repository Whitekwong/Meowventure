import QRCode from 'qrcode'
import { cats } from '../config/cats'
import { clock } from '../systems/run'
import { modeTitle, total, type Ticket } from '../systems/tournament'

async function artwork(path: string) {
  const image = new Image()
  image.src = new URL(import.meta.env.BASE_URL + 'assets/' + path, document.baseURI).href
  await image.decode()
  return image
}

export async function makePoster(ticket: Ticket, url: string) {
  const [home, portraits] = await Promise.all([
    artwork('backgrounds/home.webp'), artwork('characters/cat-parts.svg'), document.fonts.ready,
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1200
  const ctx = canvas.getContext('2d')!
  const teal = '#12645e', ink = '#582f24', cream = '#fff8df'
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  function label(text: string, x: number, y: number, size: number, color: string, width: number, family = 'system-ui') {
    ctx.font = `bold ${size}px ${family}, sans-serif`
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x, y, width)
  }
  ctx.fillStyle = teal
  ctx.fillRect(0, 0, 900, 1200)
  ctx.drawImage(home, 0, 0, 900, 507)
  box(106, 112, 290, 59, 30, teal)
  label('猫猫大冒险', 251, 142, 40, cream, 258, 'Kuaile')
  label('好友挑战', 244, 242, 85, ink, 377, 'Kuaile')
  label('这次能赢我吗？', 244, 323, 39, '#a44028', 342)
  box(36, 457, 828, 697, 42, '#eaa34b')
  box(36, 446, 828, 697, 42, cream)
  const cat = cats.find(c => c.id === ticket.by?.cat)
  if (cat) ctx.drawImage(portraits, 184, cat.row * 84, 84, 84, 76, 475, 100, 100)
  label(ticket.by?.name ?? '匿名猫猫', 312, 528, 43, ink, 264)
  box(470, 488, 362, 76, 38, '#ffe2a1')
  label(modeTitle(ticket.mode), 651, 526, 34, ink, 322)
  const score = total(ticket.scores)
  label('★ ' + score.stars + ' 星', 237, 665, 82, '#c15123', 310)
  label(clock(score.ms) + '.' + String(score.ms % 1000).padStart(3, '0'), 625, 665, 64, teal, 400, 'monospace')
  ctx.setLineDash([12, 12])
  ctx.lineWidth = 4
  ctx.strokeStyle = '#d89965'
  ctx.beginPath()
  ctx.moveTo(69, 749)
  ctx.lineTo(831, 749)
  ctx.stroke()
  label('扫码来应战', 255, 875, 58, teal, 349, 'Kuaile')
  label('先比星数，再比用时', 255, 958, 33, ink, 364)
  label('微信长按识别二维码', 255, 1028, 29, '#925035', 345)

  // Whole pixels per module and a four-module quiet zone survive image resampling.
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules
  const unit = Math.floor(360 / (qr.size + 8))
  const start = Math.round(qr.size * unit / 2)
  box(465, 769, 360, 360, 12, '#fff')
  ctx.fillStyle = '#142421'
  for (let row = 0; row < qr.size; row++) {
    for (let col = 0; col < qr.size; col++) {
      if (qr.get(row, col)) ctx.fillRect(645 - start + col * unit, 949 - start + row * unit, unit, unit)
    }
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error()), 'image/png'))
}
