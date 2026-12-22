import type { Textures } from 'phaser'
import { cats, type Cat } from '../config/cats'
import { drawPhoto, photos, type Photo } from '../entities/photos'
import { career } from '../systems/career'

export function bindGallery(home: HTMLElement, textures: Textures.TextureManager, selected: () => Cat) {
  const open = home.querySelector<HTMLButtonElement>('#open-gallery')!
  const gallery = document.querySelector<HTMLElement>('#gallery')!
  const get = (id: string) => gallery.querySelector<HTMLElement>('#' + id)!
  const album = get('album')
  const models = get('models')
  const prints = get('prints')
  const viewer = get('viewer')
  const tools = get('photo-tools')
  const photo = get('photo')
  const image = photo.querySelector('img')!
  const close = get('close-gallery')
  const events = new AbortController()
  const options = { signal: events.signal }
  let cat: Cat
  let available: Photo[]
  let cards: HTMLButtonElement[]
  let index = 0

  function choose(model: Cat) {
    cat = model
    models.querySelectorAll('button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(cats[i] === cat))
    })
    available.forEach((id, i) => {
      const card = cards[i]!
      if (id === 'home' && card.firstElementChild) return
      card.firstElementChild?.remove()
      card.prepend(drawPhoto(textures, id, cat, .25))
    })
  }

  function show(i: number) {
    index = (i + available.length) % available.length
    const id = available[index]!
    image.src = drawPhoto(textures, id, cat).toDataURL()
    image.alt = photos[id]
    get('photo-title').textContent = photos[id]
    if (viewer.hidden) {
      album.hidden = true
      viewer.hidden = false
      photo.focus()
    }
  }

  function toggleTools() {
    tools.hidden = !tools.hidden
    photo.focus()
  }

  function back() {
    if (tools.hidden) return toggleTools()
    if (!viewer.hidden) {
      viewer.hidden = true
      image.removeAttribute('src')
      album.hidden = false
      cards[index]!.focus()
      return
    }
    gallery.hidden = true
    home.inert = false
    prints.replaceChildren()
    cards = []
    open.focus()
  }

  models.style.setProperty('--cat-count', String(cats.length))
  models.replaceChildren(...cats.map(model => {
    const button = document.createElement('button')
    button.className = 'portrait'
    button.style.backgroundPositionY = 100 * model.row / (cats.length - 1) + '%'
    button.setAttribute('aria-label', model.label)
    button.onclick = () => choose(model)
    return button
  }))
  open.addEventListener('click', () => {
    const ending = !!career().records.store
    const ids = Object.keys(photos) as Photo[]
    available = []
    cards = []
    prints.replaceChildren(...ids.map(id => {
      const card = document.createElement('button')
      card.disabled = id === 'ending' && !ending
      card.textContent = card.disabled ? '通关第五关解锁' : photos[id]
      if (!card.disabled) {
        const i = available.length
        available.push(id)
        cards.push(card)
        card.onclick = () => show(i)
      }
      return card
    }))
    choose(selected())
    home.inert = true
    gallery.hidden = false
    close.focus()
  }, options)
  close.addEventListener('click', back, options)
  get('to-album').addEventListener('click', back, options)
  get('clean-photo').addEventListener('click', toggleTools, options)
  get('prev-photo').addEventListener('click', () => show(index - 1), options)
  get('next-photo').addEventListener('click', () => show(index + 1), options)
  get('save-photo').addEventListener('click', () => {
    const link = document.createElement('a')
    link.download = image.alt + (available[index] === 'home' ? '' : '-' + cat.label) + '.png'
    link.href = image.src
    link.click()
  }, options)

  // Project the swipe onto the local horizontal axis in manual landscape too.
  let start = 0
  function position(event: Touch) {
    const root = document.documentElement
    if (root.dataset.view !== 'rotated') return event.clientX
    return root.classList.contains('reverse') ? -event.clientY : event.clientY
  }
  photo.addEventListener('touchstart', event => {
    start = position(event.touches[0]!)
  }, options)
  photo.addEventListener('touchend', event => {
    const distance = position(event.changedTouches[0]!) - start
    if (Math.abs(distance) <= 48) return
    event.preventDefault()
    show(index - Math.sign(distance))
  }, options)
  photo.addEventListener('click', toggleTools, options)
  gallery.addEventListener('keydown', event => {
    if (event.key === 'Escape') back()
    else if (!viewer.hidden && event.key === 'ArrowLeft') show(index - 1)
    else if (!viewer.hidden && event.key === 'ArrowRight') show(index + 1)
    else return
    event.preventDefault()
  }, options)

  return () => {
    events.abort()
    gallery.hidden = viewer.hidden = true
    home.inert = album.hidden = tools.hidden = false
    image.removeAttribute('src')
    prints.replaceChildren()
    models.replaceChildren()
  }
}
