import { viewport } from '../config/game'

// Render only the play controls. Read their layout and live values at shutter time,
// before the score, camera, pressed buttons or even the active room can change.
export function drawHud(room: HTMLElement) {
  const layer = document.createElement('canvas')
  Object.assign(layer, viewport)
  const ctx = layer.getContext('2d')!
  const root = document.documentElement
  const rotated = root.dataset.view === 'rotated'
  const bounds = room.getBoundingClientRect()
  const width = rotated ? bounds.height : bounds.width
  ctx.scale(viewport.width / width, viewport.width / width)
  function box(rect: DOMRect) {
    if (!rotated) return [rect.left - bounds.left, rect.top - bounds.top, rect.width, rect.height] as const
    const reverse = root.classList.contains('reverse')
    return [reverse ? bounds.bottom - rect.bottom : rect.top - bounds.top,
      reverse ? rect.left - bounds.left : bounds.right - rect.right, rect.height, rect.width] as const
  }

  function paint(element: Element) {
    const rect = element.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const [x, y, w, h] = box(rect)
    const css = getComputedStyle(element)
    if (element instanceof SVGSVGElement) {
      const view = element.viewBox.baseVal
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(w / view.width, h / view.height)
      ctx.translate(-view.x, -view.y)
      paintIcon(ctx, element)
      ctx.restore()
      return
    }

    const border = parseFloat(css.borderTopWidth)
    ctx.beginPath()
    ctx.roundRect(x + border / 2, y + border / 2, w - border, h - border,
      css.borderRadius.endsWith('%') ? h / 2 : parseFloat(css.borderRadius))
    ctx.fillStyle = css.backgroundColor
    if (element.classList.contains('primary')) {
      const gradient = ctx.createLinearGradient(x, y, x, y + h)
      gradient.addColorStop(0, '#3cae99')
      gradient.addColorStop(1, '#25877e')
      ctx.fillStyle = gradient
    }
    ctx.fill()
    if (border) {
      ctx.strokeStyle = css.borderTopColor
      ctx.lineWidth = border
      ctx.stroke()
    }
    if (element.id === 'time') {
      ctx.fillStyle = css.borderLeftColor
      ctx.fillRect(x, y, parseFloat(css.borderLeftWidth), h)
    }
    for (const child of element.childNodes) {
      if (child instanceof Element) paint(child)
      else if (child instanceof Text && child.data.trim() && parseFloat(css.fontSize)) {
        const range = document.createRange()
        range.selectNode(child)
        const [tx, ty, tw, th] = box(range.getBoundingClientRect())
        ctx.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = css.color
        const max = w - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight)
        ctx.fillText(child.data.trim(), tw > max + 1 ? x + w / 2 : tx + tw / 2, ty + th / 2, Math.min(tw, max))
      }
    }
  }
  room.querySelectorAll('.toolbar, #keys, #pad').forEach(paint)
  return layer
}

// Reuse the inline SVG paths, including the shared paw and fish symbols.
function paintIcon(ctx: CanvasRenderingContext2D, svg: SVGSVGElement) {
  for (const shape of svg.querySelectorAll('path, rect, circle, use')) {
    const css = getComputedStyle(shape)
    const source = shape instanceof SVGUseElement ? document.querySelector(shape.href.baseVal)! : shape
    const parts = source.matches('g') ? source.children : [source]
    for (const part of parts) {
      const path = new Path2D(part.getAttribute('d') ?? '')
      if (part instanceof SVGRectElement) {
        path.roundRect(part.x.baseVal.value, part.y.baseVal.value, part.width.baseVal.value,
          part.height.baseVal.value, part.rx.baseVal.value)
      } else if (part instanceof SVGEllipseElement) {
        path.ellipse(part.cx.baseVal.value, part.cy.baseVal.value, part.rx.baseVal.value, part.ry.baseVal.value, 0, 0, 2 * Math.PI)
      } else if (part instanceof SVGCircleElement) {
        path.arc(part.cx.baseVal.value, part.cy.baseVal.value, part.r.baseVal.value, 0, 2 * Math.PI)
      }
      if (css.fill !== 'none') {
        ctx.fillStyle = css.fill
        ctx.fill(path, part.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero')
      }
      if (css.stroke !== 'none') {
        ctx.strokeStyle = css.stroke
        ctx.lineWidth = parseFloat(css.strokeWidth)
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.stroke(path)
      }
    }
  }
}

export function withHud(frame: CanvasImageSource, layer: CanvasImageSource) {
  const canvas = document.createElement('canvas')
  Object.assign(canvas, viewport)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(frame, 0, 0)
  ctx.drawImage(layer, 0, 0)
  return canvas.toDataURL()
}
