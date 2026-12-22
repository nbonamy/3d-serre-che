import './lunch.css'

const dishes = [
  'Tartiflette', 'Tartare de bœuf', 'Pièce du boucher au poivre',
  'Linguines aux morilles', 'Salade de l’Échaillon', 'Tarte aux myrtilles',
]

export function lunchTable(resume, served) {
  const view = document.querySelector('#lunch')
  const board = view.querySelector('#ardoise')
  const menu = view.querySelector('#order')
  const plate = view.querySelector('#dish')
  let selected
  function show(visible) {
    board.hidden = !visible
    view.querySelector('#menu-links').hidden = !visible
    menu.setAttribute('aria-expanded', String(visible))
    menu.textContent = visible ? 'See the view' : 'Menu'
    view.classList.toggle('choosing', visible)
  }
  function order(i) {
    plate.hidden = false
    plate.style.backgroundPosition = (i % 2) * 100 + '% ' + Math.floor(i / 2) * 50 + '%'
    plate.ariaLabel = dishes[i]
    view.querySelector('#dish-name').textContent = dishes[i]
    if (selected) selected.setAttribute('aria-pressed', 'false')
    selected = board.children[i]
    selected.setAttribute('aria-pressed', 'true')
    show(false)
    served()
    menu.focus({ preventScroll: true })
  }
  dishes.forEach((name, i) => {
    const item = document.createElement('button')
    item.ariaLabel = name
    item.setAttribute('aria-pressed', 'false')
    item.style.top = (26.2 + i * 9.94) + '%'
    item.onclick = () => order(i)
    board.append(item)
  })
  menu.onclick = () => show(board.hidden)
  view.querySelector('#leave-table').onclick = resume
  view.oncancel = e => { e.preventDefault(); resume() }
  view.onkeydown = e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'KeyE') resume()
    else if (e.code === 'KeyM') show(board.hidden)
    else if (/^[1-6]$/.test(e.key)) order(Number(e.key) - 1)
  }
  return (open, night) => {
    if (!!open === view.open) return
    if (!open) return view.close()
    view.classList.toggle('evening', night)
    if (selected) selected.setAttribute('aria-pressed', 'false')
    selected = null
    plate.hidden = true
    view.querySelector('#dish-name').textContent = ''
    show(true)
    view.showModal()
    board.children[0].blur()
  }
}
