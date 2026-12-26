import type { Textures } from 'phaser'
import type { Cat } from '../config/cats'
import { viewport } from '../config/game'
import { frames as lounge } from './room'
import { frames as kitchen } from './kitchen'
import { frames as balcony } from './balcony'
import { frames as garden } from './garden'
import { frames as store } from './store'
import { frames as christmas } from './christmas'
import { streetFrames } from './street'
import { washFrames } from './suds'
import { dispatchFrames } from './homecoming'

export const photos = {
  home: '毛线球的诱惑',
  lounge: '沙发上的午后',
  kitchen: '面粉大作战',
  balcony: '阳台晒太阳',
  garden: '纸箱里的秘密',
  store: '深夜收银员',
  clinic: '今天不用打针',
  roof: '窗边等你',
  market: '灯火里的烤鱼',
  suds: '泡泡上的猫',
  parcel: '搭车去兜风',
  christmas: '平安夜响叮当',
  ending: '今晚吃罐头',
}
export type Photo = keyof typeof photos

// Draw directly from Home's preloaded sheets, even before the first room registers its frames.
export function drawPhoto(textures: Textures.TextureManager, id: Photo, cat: Cat, scale = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width * scale
  canvas.height = viewport.height * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.imageSmoothingQuality = 'high'
  const image = (key: string) => textures.get(key).getSourceImage() as HTMLImageElement
  const prop = (key: string, [sx, sy, w, h]: [number, number, number, number], x: number, y: number, size = 1) =>
    ctx.drawImage(image(key), sx, sy, w, h, x, y, w * size, h * size)
  function shadow(x: number, y: number, radius: number) {
    ctx.fillStyle = '#58252342'
    ctx.beginPath()
    ctx.ellipse(x, y, radius, radius * .13, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  function pose(x: number, y: number, size: number) {
    shadow(x, y, 45 * size)
    const part = (sx: number, w: number, offset: number) =>
      prop('cat', [sx, cat.row * 84, w, 84], x + offset * size, y - 84 * size, size)
    part(116, 44, -62)
    for (const paw of [-10, 23, -21, 11]) part(160, 24, paw - 12)
    part(0, 116, -56)
  }

  const offsets = { balcony: 410, garden: 780, store: 810, christmas: 580 }
  if (id === 'parcel') {
    prop('dispatch', dispatchFrames.street, -260, 0)
  } else if (id === 'balcony' || id === 'garden' || id === 'store' || id === 'christmas') {
    ctx.drawImage(image(id), -offsets[id], 0)
  } else {
    ctx.drawImage(image(id === 'ending' ? 'lounge' : id), 0, 0, viewport.width, viewport.height)
  }
  switch (id) {
    case 'lounge':
      shadow(627, 626, 470)
      ctx.drawImage(image('sofa'), 118, 362, 1044, 284)
      pose(550, 390, 3.1)
      prop('props', lounge.cup, 801, 290, 1.85)
      break
    case 'kitchen':
      prop('cookware', kitchen.island, 229, 321, 2.14)
      pose(510, 342, 2.85)
      prop('cookware', kitchen.flour, 740, 144, 1.92)
      for (let i = 0; i < 4; i++) prop('cookware', kitchen.print, 670 + i * 83, 525 + i % 2 * 42, 1.08)
      break
    case 'balcony':
      shadow(710, 635, 285)
      prop('laundry', balcony.bench, 466, 286, 2.1)
      pose(682, 310, 2.82)
      prop('laundry', balcony.basket, 132, 496, 1.9)
      prop('laundry', balcony.pot, 895, 484, 1.78)
      break
    case 'garden':
      shadow(700, 627, 310)
      prop('outdoors', garden.open, 405, 354, 2.15)
      pose(664, 394, 3.18)
      prop('outdoors', garden.ball, 177, 480, 2.1)
      break
    case 'store':
      prop('goods', store.counter, 100, 481, 2)
      pose(460, 495, 3.5)
      prop('goods', store.register, 782, 222, 1.82)
      prop('props', lounge.dinner, 628, 374, 1.25)
      break
    case 'clinic':
      prop('street', streetFrames.nurse, 750, 155, 2)
      prop('street', streetFrames.cage, 139, 342, 1.62)
      pose(569, 601, 3.4)
      prop('street', streetFrames.toy, 690, 502, 1.4)
      break
    case 'roof':
      ctx.drawImage(image('hug'), 290, 103, 525, 560)
      pose(660, 584, 3)
      prop('props', lounge.dinner, 836, 516, 1.5)
      break
    case 'market':
      prop('street', streetFrames.cart, 740, 188, 1.8)
      prop('street', streetFrames.crate, 190, 427, 1.54)
      pose(381, 444, 3.2)
      prop('street', streetFrames.grill, 442, 457, 1.69)
      break
    case 'suds':
      prop('wash', washFrames.washer, 88, 299)
      prop('wash', washFrames.basket, 844, 464)
      prop('wash', washFrames.bubble, 460, 341, 1.74)
      pose(633, 382, 3.2)
      for (const [x, y, size] of [[124, 173, .45], [300, 230, .3], [831, 159, .7], [1019, 262, .39]] as const) {
        prop('wash', washFrames.bubble, x, y, size)
      }
      break
    case 'parcel':
      shadow(640, 607, 435)
      pose(474, 370, 3.15)
      prop('dispatch', dispatchFrames.truck, 240, 287)
      for (const x of [141, 640]) prop('dispatch', dispatchFrames.wheel, 240 + x - 70, 476)
      for (let i = 0; i < 9; i++) {
        prop('dispatch', dispatchFrames.bubble, 37 + i * 141, i === 3 ? 50 : 213 + 128 * Math.sin(i * 2), .32 + i % 3 * .23)
      }
      break
    case 'christmas':
      prop('festive', christmas.tree, 755, 46, 1.1)
      prop('festive', christmas.sleigh, 128, 448, 1.92)
      pose(463, 467, 3.25)
      prop('festive', christmas.bell, 598, 377)
      ctx.fillStyle = '#fffefaab'
      for (let i = 0; i < 110; i++) {
        ctx.beginPath()
        ctx.arc(i * 137 % viewport.width, i * 79 % viewport.height, 1 + i % 4, 0, 2 * Math.PI)
        ctx.fill()
      }
      break
    case 'ending':
      prop('props', lounge.rug, 146, 448, 2.8)
      pose(411, 506, 2.6)
      prop('props', lounge.dinner, 569, 394, 1.32)
      prop('goods', store.bowl, 719, 421)
      prop('goods', store.carton, 957, 316)
      break
  }
  return canvas
}
