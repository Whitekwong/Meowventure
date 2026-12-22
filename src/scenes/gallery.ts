import type { Textures } from 'phaser'
import { cats, type Cat } from '../config/cats'
import { drawPhoto, photos, type Photo } from '../entities/photos'
import { career } from '../systems/career'
import { readSnapshots, removeSnapshot, type Snapshot } from '../systems/snapshots'

type Print = { card: HTMLButtonElement } & ({ id: Photo } | { shot: Snapshot; url: string })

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
  const scenes = get('scenes-tab')
  const shots = get('shots-tab')
  const remove = get('delete-photo') as HTMLButtonElement
  const newer = get('newer-shots') as HTMLButtonElement
  const older = get('older-shots') as HTMLButtonElement
  const events = new AbortController()
  const options = { signal: events.signal }
  let cat: Cat
  let entries: Print[] = []
  let index = 0
  let page = 0
  let generation = 0

  function clear() {
    generation++
    for (const entry of entries) {
      if ('url' in entry) URL.revokeObjectURL(entry.url)
    }
    entries = []
    prints.replaceChildren()
  }

  function choose(model: Cat) {
    cat = model
    models.querySelectorAll('button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(cats[i] === cat))
    })
    for (const entry of entries) {
      if (!('id' in entry)) continue
      const { id, card } = entry
      if (id === 'home' && card.firstElementChild) continue
      card.firstElementChild?.remove()
      card.prepend(drawPhoto(textures, id, cat, .25))
    }
  }

  function show(i: number) {
    index = (i + entries.length) % entries.length
    const entry = entries[index]!
    remove.hidden = !('shot' in entry)
    if ('shot' in entry) {
      image.src = entry.url
      image.alt = entry.shot.title
    } else {
      image.src = drawPhoto(textures, entry.id, cat).toDataURL()
      image.alt = photos[entry.id]
    }
    get('photo-title').textContent = image.alt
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
      entries[index]!.card.focus()
      return
    }
    gallery.hidden = true
    home.inert = false
    clear()
    open.focus()
  }

  function selectTab(personal: boolean) {
    clear()
    scenes.setAttribute('aria-pressed', String(!personal))
    shots.setAttribute('aria-pressed', String(personal))
    models.hidden = get('album-tip').hidden = personal
    get('shot-pages').hidden = !personal
  }

  function makeCard(title: string) {
    const card = document.createElement('button')
    card.textContent = title
    const i = entries.length
    card.onclick = () => show(i)
    prints.append(card)
    return card
  }

  function showScenes() {
    selectTab(false)
    const ending = !!career().records.store
    for (const id of Object.keys(photos) as Photo[]) {
      if (id === 'ending' && !ending) makeCard('通关第五关解锁').disabled = true
      else entries.push({ card: makeCard(photos[id]), id })
    }
    choose(cat)
  }

  async function showShots(requested: number) {
    selectTab(true)
    const current = generation
    const status = get('shot-count')
    status.textContent = '读取中…'
    newer.disabled = older.disabled = true
    const result = await readSnapshots(requested)
    if (current !== generation) return
    page = result.page
    newer.disabled = page === 0
    older.disabled = page + 1 >= result.pages
    status.textContent = (result.readable ? '本机相册' : '无法读取本机相册') + ' · ' + (page + 1) + ' / ' + result.pages
    if (!result.shots.length) {
      const hint = document.createElement('p')
      hint.textContent = '还没有抓拍，游戏中点相机或按 P 拍一张吧！'
      prints.append(hint)
    }
    for (const shot of result.shots) {
      const time = new Date(shot.taken)
      const stamp = time.toLocaleTimeString('zh-CN', { hour12: false })
      const label = shot.id < 0 ? '仅本页' : (time.getMonth() + 1) + '月' + time.getDate() + '日'
      const card = makeCard(label + ' ' + stamp)
      const thumb = document.createElement('img')
      thumb.alt = shot.title
      thumb.src = URL.createObjectURL(shot.png)
      card.prepend(thumb)
      entries.push({ card, shot, url: thumb.src })
    }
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
    cat = selected()
    showScenes()
    home.inert = true
    gallery.hidden = false
    close.focus()
  }, options)
  scenes.addEventListener('click', showScenes, options)
  shots.addEventListener('click', () => showShots(0), options)
  newer.addEventListener('click', () => showShots(page - 1), options)
  older.addEventListener('click', () => showShots(page + 1), options)
  remove.addEventListener('click', async () => {
    const entry = entries[index]!
    if (!('shot' in entry) || !window.confirm('删除这张抓拍？删除后无法恢复。')) return
    const current = generation
    remove.disabled = true
    try {
      await removeSnapshot(entry.shot.id)
      if (generation !== current) return
      if (!viewer.hidden) {
        if (tools.hidden) toggleTools()
        back()
      }
      shots.focus()
      await showShots(page)
    } catch {
      if (current === generation) window.alert('删除失败，请稍后重试。')
    } finally {
      remove.disabled = false
    }
  }, options)
  close.addEventListener('click', back, options)
  get('to-album').addEventListener('click', back, options)
  get('clean-photo').addEventListener('click', toggleTools, options)
  get('prev-photo').addEventListener('click', () => show(index - 1), options)
  get('next-photo').addEventListener('click', () => show(index + 1), options)
  get('save-photo').addEventListener('click', () => {
    const link = document.createElement('a')
    const entry = entries[index]!
    const suffix = 'shot' in entry ? '-' + entry.shot.taken : entry.id === 'home' ? '' : '-' + cat.label
    link.download = image.alt + suffix + '.png'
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
    clear()
    models.replaceChildren()
  }
}
