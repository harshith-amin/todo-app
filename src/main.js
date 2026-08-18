import './style.css'

// State & Configuration
const STORAGE_KEY = 'deck.tasks.v1'

const CATEGORIES = {
  work: { label: 'Work', badge: 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60' },
  personal: { label: 'Personal', badge: 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60' },
  urgent: { label: 'Urgent', badge: 'bg-amber-500/10 text-amber-400 border-amber-500/30' },
}

let tasks = loadTasks()
let filter = 'all' // all | active | completed
let query = ''
let editingId = null

const app = document.querySelector('#app')

// Persistence & Initialization
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : seedTasks()
  } catch {
    return seedTasks()
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
}

function seedTasks() {
  const now = Date.now()
  return [
    { id: crypto.randomUUID(), title: 'Draft Q3 roadmap notes', category: 'work', dueDate: todayPlus(2), dueTime: '17:00', completed: false, createdAt: now },
    { id: crypto.randomUUID(), title: 'Book dentist appointment', category: 'personal', dueDate: todayPlus(5), dueTime: null, completed: false, createdAt: now - 1000 },
    { id: crypto.randomUUID(), title: 'Renew passport before trip', category: 'urgent', dueDate: todayPlus(1), dueTime: '12:00', completed: false, createdAt: now - 2000 },
    { id: crypto.randomUUID(), title: 'Water the plants', category: 'personal', dueDate: todayPlus(0), dueTime: null, completed: true, createdAt: now - 3000 },
  ]
}

function todayPlus(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Actions
function addTask({ title, category, dueDate, dueTime }) {
  const trimmed = title?.trim()
  if (!trimmed) return
  tasks.unshift({
    id: crypto.randomUUID(),
    title: trimmed,
    category,
    dueDate: dueDate || null,
    dueTime: dueTime || null,
    completed: false,
    createdAt: Date.now(),
  })
  saveTasks()
  render()
}

function updateTask(id, patch) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, ...patch } : t))
  saveTasks()
  render()
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id)
  saveTasks()
  render()
}

function toggleComplete(id) {
  const t = tasks.find((t) => t.id === id)
  if (t) updateTask(id, { completed: !t.completed })
}

// Helpers
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function categoryOptions(selected = 'work') {
  return Object.entries(CATEGORIES)
    .map(([key, item]) => `<option value="${key}" ${key === selected ? 'selected' : ''}>${item.label}</option>`)
    .join('')
}

function parseTime12(time24) {
  if (!time24) return { hour: 12, minute: 0, ampm: 'AM', isSet: false }
  const [h, m] = time24.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return { hour, minute: m || 0, ampm, isSet: true }
}

function formatTime(timeStr) {
  if (!timeStr) return ''
  const { hour, minute, ampm, isSet } = parseTime12(timeStr)
  if (!isSet) return ''
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${ampm}`
}

function formatDateDDMMYYYY(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return ''
  return `${d}/${m}/${y}`
}

function formatDueLabel(dueDate, dueTime) {
  if (!dueDate) return null
  const [year, month, day] = dueDate.split('-').map(Number)
  const dateObj = new Date(year, month - 1, day)
  const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return dueTime ? `${dateStr} · ${formatTime(dueTime)}` : dateStr
}

function getCountdown(t) {
  if (!t || !t.dueDate || t.completed) return null

  const [year, month, day] = t.dueDate.split('-').map(Number)
  let hours = 23, minutes = 59, seconds = 59
  if (t.dueTime) {
    const [h, m] = t.dueTime.split(':').map(Number)
    hours = h
    minutes = m
    seconds = 0
  }

  const targetDate = new Date(year, month - 1, day, hours, minutes, seconds)
  const diffSec = Math.floor((targetDate.getTime() - Date.now()) / 1000)

  if (diffSec <= 0) {
    return {
      text: 'OVERDUE',
      isOverdue: true,
    }
  }

  const h = Math.floor(diffSec / 3600)
  const m = Math.floor((diffSec % 3600) / 60)
  const s = diffSec % 60

  return {
    text: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
    isOverdue: false,
  }
}

function getVisibleTasks() {
  const q = query.trim().toLowerCase()
  return tasks
    .filter((t) => {
      if (filter === 'active') return !t.completed
      if (filter === 'completed') return t.completed
      return true
    })
    .filter((t) => !q || t.title.toLowerCase().includes(q))
    .sort((a, b) => (a.completed !== b.completed ? (a.completed ? 1 : -1) : b.createdAt - a.createdAt))
}

function renderDatePicker(dueDate = '') {
  const iso = dueDate || ''
  const display = formatDateDDMMYYYY(iso)

  return `
    <div class="relative date-picker-root inline-block">
      <input type="hidden" name="dueDate" value="${iso}" />
      <div class="flex items-center bg-[#202024] border border-zinc-700/50 rounded-lg px-2.5 py-1.5 focus-within:border-amber-500 transition">
        <button
          type="button"
          data-date-toggle
          class="text-zinc-400 hover:text-amber-400 focus:outline-none transition cursor-pointer mr-1.5 flex items-center"
          title="Open calendar picker"
        >
          <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </button>
        <input
          type="text"
          inputmode="numeric"
          maxlength="10"
          data-date-input
          value="${display}"
          placeholder="dd/mm/yyyy"
          class="font-mono text-xs text-zinc-300 w-[78px] bg-transparent focus:outline-none placeholder:text-zinc-600"
        />
        <input
          type="date"
          data-date-native
          value="${iso}"
          tabindex="-1"
          aria-hidden="true"
          class="absolute opacity-0 w-px h-px pointer-events-none"
        />
      </div>
    </div>
  `
}

function renderTimePicker(dueTime = '') {
  const display = dueTime || ''
  const { hour, minute, ampm } = parseTime12(dueTime)

  return `
    <div class="relative time-picker-root inline-block">
      <input type="hidden" name="dueTime" value="${display}" />
      <div class="flex items-center bg-[#202024] border border-zinc-700/50 rounded-lg px-2.5 py-1.5 focus-within:border-amber-500 transition">
        <button
          type="button"
          data-time-toggle
          class="text-zinc-400 hover:text-amber-400 focus:outline-none transition cursor-pointer mr-1.5 flex items-center"
          title="Open clock picker"
        >
          <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l4 2" />
          </svg>
        </button>
        <input
          type="text"
          inputmode="numeric"
          maxlength="5"
          data-time-input
          value="${display}"
          placeholder="HH:MM"
          class="font-mono text-xs text-zinc-300 w-[38px] bg-transparent focus:outline-none placeholder:text-zinc-600"
        />
      </div>

      <div class="time-popover hidden absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-50 bg-[#18181b] border border-zinc-700 rounded-xl p-3 shadow-2xl space-y-2.5 min-w-[205px] max-w-[calc(100vw-2rem)]">
        <div class="flex items-center justify-between text-[11px] font-medium text-zinc-400">
          <span>Time (12-hour)</span>
        </div>
        <div class="flex items-center gap-1.5 text-xs">
          <select class="time-picker-h bg-[#202024] border border-zinc-700 rounded-md px-2 py-1 text-white focus:outline-none focus:border-amber-500 cursor-pointer">
            ${[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => `<option value="${h}" ${h === hour ? 'selected' : ''}>${String(h).padStart(2, '0')}</option>`).join('')}
          </select>
          <span class="text-zinc-500 font-bold">:</span>
          <select class="time-picker-m bg-[#202024] border border-zinc-700 rounded-md px-2 py-1 text-white focus:outline-none focus:border-amber-500 cursor-pointer">
            ${Array.from({ length: 60 }, (_, i) => `<option value="${i}" ${i === minute ? 'selected' : ''}>${String(i).padStart(2, '0')}</option>`).join('')}
          </select>
          <select class="time-picker-ampm bg-[#202024] border border-zinc-700 rounded-md px-2 py-1 text-white focus:outline-none focus:border-amber-500 cursor-pointer font-medium">
            <option value="AM" ${ampm === 'AM' ? 'selected' : ''}>AM</option>
            <option value="PM" ${ampm === 'PM' ? 'selected' : ''}>PM</option>
          </select>
        </div>
        <div class="flex items-center justify-between pt-1.5 border-t border-zinc-800 text-xs">
          <button type="button" data-time-clear class="text-zinc-400 hover:text-red-400 transition cursor-pointer text-[11px]">Clear</button>
          <button type="button" data-time-apply class="bg-amber-500 hover:bg-amber-400 text-zinc-950 px-2.5 py-1 rounded-md font-medium text-xs transition cursor-pointer">Set</button>
        </div>
      </div>
    </div>
  `
}

// Templates
function renderTask(t) {
  const cat = CATEGORIES[t.category] || CATEGORIES.work
  const dueLabel = formatDueLabel(t.dueDate, t.dueTime)
  const countdown = getCountdown(t)

  if (editingId === t.id) {
    return `
      <div class="bg-[#18181b] border border-amber-500/50 rounded-xl p-3.5 shadow-sm">
        <form data-edit-form="${t.id}" novalidate class="space-y-3">
          <input
            name="title"
            value="${escapeHtml(t.title)}"
            class="w-full bg-[#202024] border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
          />
          <div class="flex flex-wrap sm:flex-nowrap gap-2 items-center justify-between">
            <div class="flex flex-wrap gap-2 items-center">
              <select name="category" class="bg-[#202024] border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-300 cursor-pointer">
                ${categoryOptions(t.category)}
              </select>
              ${renderDatePicker(t.dueDate)}
              ${renderTimePicker(t.dueTime)}
            </div>
            <div class="flex gap-2">
              <button type="submit" class="bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-medium rounded-lg px-3.5 py-1.5 transition cursor-pointer">Save</button>
              <button type="button" data-cancel-edit class="text-zinc-400 hover:text-zinc-200 text-xs px-2.5 py-1.5 transition cursor-pointer">Cancel</button>
            </div>
          </div>
        </form>
      </div>
    `
  }

  return `
    <div class="group relative flex items-center gap-3 bg-[#18181b] border border-zinc-800/80 rounded-xl px-4 py-3 hover:border-zinc-700 transition ${t.completed ? 'opacity-50' : ''}">
      <input
        type="checkbox"
        data-toggle="${t.id}"
        class="task-checkbox"
        ${t.completed ? 'checked' : ''}
        aria-label="Toggle task completion"
      />
      <div class="flex-1 min-w-0">
        <p class="text-sm leading-snug ${t.completed ? 'line-through text-zinc-400' : 'text-zinc-100'} truncate">
          ${escapeHtml(t.title)}
        </p>
        <div class="flex items-center gap-2 mt-1 flex-wrap">
          <span class="inline-flex items-center text-[11px] px-2 py-0.5 rounded border ${cat.badge}">
            ${cat.label}
          </span>
          ${dueLabel ? `
            <span class="text-[11px] text-zinc-400">
              ${dueLabel}
            </span>
          ` : ''}
          ${countdown ? `
            <span
              data-countdown-for="${t.id}"
              class="font-mono text-[11px] px-1.5 py-0.5 rounded ${countdown.isOverdue ? 'text-red-400 bg-red-500/10 font-medium' : 'text-amber-400 bg-amber-500/10 font-medium'}"
            >
              ${countdown.text}
            </span>
          ` : ''}
        </div>
      </div>
      <div class="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition">
        <button data-edit="${t.id}" title="Edit" aria-label="Edit task" class="p-2 sm:p-1.5 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 active:bg-zinc-800 transition cursor-pointer">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        <button data-delete="${t.id}" title="Delete" aria-label="Delete task" class="p-2 sm:p-1.5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-zinc-800 active:bg-zinc-800 transition cursor-pointer">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  `
}

function renderEmptyState() {
  const messages = {
    all: ['No tasks yet', 'Add a task above to keep track of your notes and to-dos.'],
    active: ['All tasks completed', 'You have no open tasks left to do.'],
    completed: ['No completed tasks', 'Tasks you complete will appear here.'],
  }
  const [title, sub] = messages[filter] || messages.all
  return `
    <div class="text-center py-12 px-4 border border-dashed border-zinc-800/80 rounded-xl bg-[#141416]/50">
      <p class="text-sm font-medium text-zinc-300">${title}</p>
      <p class="text-xs text-zinc-500 mt-1">${sub}</p>
    </div>
  `
}

// Render Main View
function render() {
  const visible = getVisibleTasks()
  const total = tasks.length
  const done = tasks.filter((t) => t.completed).length

  app.innerHTML = `
    <main class="max-w-2xl mx-auto py-10 px-4 sm:px-6 space-y-6">
      <!-- Header -->
      <header class="flex items-center justify-between pb-4 border-b border-zinc-800/80">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
            Tasks
          </h1>
          <p class="text-xs text-zinc-400 mt-1">Clean & minimal personal task log</p>
        </div>
        <div class="text-right">
          <span class="text-xs font-medium px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-300">
            <strong class="text-white">${done}</strong> of ${total} completed
          </span>
        </div>
      </header>

      <!-- Add Task Form -->
      <form id="add-form" novalidate class="bg-[#18181b] border border-zinc-800/90 rounded-xl p-3.5 space-y-3 shadow-sm">
        <div>
          <input
            name="title"
            type="text"
            placeholder="Add a new task..."
            class="w-full bg-[#202024] border border-zinc-700/50 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/80 transition"
          />
          <p id="title-error" class="hidden text-xs text-red-400 mt-1.5 font-medium">Please enter a task title</p>
        </div>
        <div class="flex flex-wrap sm:flex-nowrap gap-2.5 items-center justify-between">
          <div class="flex flex-wrap gap-2 items-center flex-1">
            <select name="category" class="bg-[#202024] border border-zinc-700/50 rounded-lg px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-amber-500 transition cursor-pointer">
              ${categoryOptions('work')}
            </select>
            ${renderDatePicker('')}
            ${renderTimePicker('')}
          </div>
          <button type="submit" class="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 text-zinc-950 font-medium text-xs rounded-lg px-4 py-2 transition active:scale-[0.98] whitespace-nowrap cursor-pointer">
            Add Task
          </button>
        </div>
      </form>

      <!-- Search + Filter Controls -->
      <div class="flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
        <div class="relative flex-1">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
          </svg>
          <input
            id="search"
            type="text"
            value="${escapeHtml(query)}"
            placeholder="Search tasks..."
            class="w-full bg-[#18181b] border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600 transition"
          />
        </div>
        <div class="flex gap-1 bg-[#18181b] border border-zinc-800 rounded-lg p-1 w-fit">
          ${['all', 'active', 'completed'].map((f) => `
            <button
              data-filter="${f}"
              class="px-3 py-1 rounded-md text-xs font-medium capitalize transition cursor-pointer ${filter === f ? 'bg-zinc-800 text-white shadow-xs' : 'text-zinc-400 hover:text-zinc-200'}"
            >
              ${f}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Task List -->
      <div class="space-y-2">
        ${visible.length ? visible.map(renderTask).join('') : renderEmptyState()}
      </div>
    </main>
  `
}

function updateCountdowns() {
  document.querySelectorAll('[data-countdown-for]').forEach((el) => {
    const id = el.dataset.countdownFor
    const t = tasks.find((item) => item.id === id)
    if (!t) return
    const countdown = getCountdown(t)
    if (countdown) {
      el.textContent = countdown.text
      el.className = `font-mono text-[11px] px-1.5 py-0.5 rounded ${countdown.isOverdue ? 'text-red-400 bg-red-500/10 font-medium' : 'text-amber-400 bg-amber-500/10 font-medium'}`
    } else {
      el.remove()
    }
  })
}

// Global Event Delegation (Attached Once)
function initEvents() {
  app.addEventListener('submit', (e) => {
    e.preventDefault()
    if (e.target.id === 'add-form') {
      const data = new FormData(e.target)
      const title = data.get('title')?.trim()
      const errorEl = e.target.querySelector('#title-error')
      if (!title) {
        errorEl?.classList.remove('hidden')
        e.target.querySelector('input[name="title"]')?.focus()
        return
      }
      errorEl?.classList.add('hidden')
      addTask({
        title,
        category: data.get('category'),
        dueDate: data.get('dueDate'),
        dueTime: data.get('dueTime'),
      })
    } else if (e.target.dataset.editForm) {
      const id = e.target.dataset.editForm
      const data = new FormData(e.target)
      const title = data.get('title')?.trim()
      if (!title) return
      updateTask(id, {
        title,
        category: data.get('category'),
        dueDate: data.get('dueDate') || null,
        dueTime: data.get('dueTime') || null,
      })
      editingId = null
    }
  })

  app.addEventListener('click', (e) => {
    // Date picker toggle (calendar icon)
    const dateToggleBtn = e.target.closest('[data-date-toggle]')
    if (dateToggleBtn) {
      const root = dateToggleBtn.closest('.date-picker-root')
      const nativeInput = root?.querySelector('[data-date-native]')
      if (nativeInput) {
        if (typeof nativeInput.showPicker === 'function') {
          try {
            nativeInput.showPicker()
          } catch {
            nativeInput.focus()
          }
        } else {
          nativeInput.focus()
          nativeInput.click()
        }
      }
      return
    }

    // Time picker toggle
    const toggleBtn = e.target.closest('[data-time-toggle]')
    if (toggleBtn) {
      const root = toggleBtn.closest('.time-picker-root')
      const popover = root?.querySelector('.time-popover')
      const isHidden = popover?.classList.contains('hidden')
      document.querySelectorAll('.time-popover').forEach((p) => p.classList.add('hidden'))
      if (isHidden) popover?.classList.remove('hidden')
      return
    }

    // Time picker Apply
    const applyBtn = e.target.closest('[data-time-apply]')
    if (applyBtn) {
      const root = applyBtn.closest('.time-picker-root')
      const popover = root?.querySelector('.time-popover')
      const hVal = Number(popover?.querySelector('.time-picker-h')?.value || 12)
      const mVal = Number(popover?.querySelector('.time-picker-m')?.value || 0)
      const ampmVal = popover?.querySelector('.time-picker-ampm')?.value || 'AM'

      let h24 = hVal
      if (ampmVal === 'PM' && hVal < 12) h24 += 12
      if (ampmVal === 'AM' && hVal === 12) h24 = 0

      const hStr = String(h24).padStart(2, '0')
      const mStr = String(mVal).padStart(2, '0')
      const time24 = `${hStr}:${mStr}`

      const hiddenInput = root?.querySelector('input[name="dueTime"]')
      const textInput = root?.querySelector('[data-time-input]')

      if (hiddenInput) hiddenInput.value = time24
      if (textInput) textInput.value = time24

      popover?.classList.add('hidden')
      return
    }

    // Time picker Clear
    const clearBtn = e.target.closest('[data-time-clear]')
    if (clearBtn) {
      const root = clearBtn.closest('.time-picker-root')
      const popover = root?.querySelector('.time-popover')
      const hiddenInput = root?.querySelector('input[name="dueTime"]')
      const textInput = root?.querySelector('[data-time-input]')

      if (hiddenInput) hiddenInput.value = ''
      if (textInput) textInput.value = ''

      popover?.classList.add('hidden')
      return
    }

    // Close open time popovers if clicking outside
    if (!e.target.closest('.time-picker-root')) {
      document.querySelectorAll('.time-popover').forEach((p) => p.classList.add('hidden'))
    }

    const filterBtn = e.target.closest('[data-filter]')
    if (filterBtn) {
      filter = filterBtn.dataset.filter
      render()
      return
    }

    const editBtn = e.target.closest('[data-edit]')
    if (editBtn) {
      editingId = editBtn.dataset.edit
      render()
      app.querySelector(`[data-edit-form="${editingId}"] input[name="title"]`)?.focus()
      return
    }

    if (e.target.closest('[data-cancel-edit]')) {
      editingId = null
      render()
      return
    }

    const deleteBtn = e.target.closest('[data-delete]')
    if (deleteBtn) {
      deleteTask(deleteBtn.dataset.delete)
      return
    }
  })

  app.addEventListener('input', (e) => {
    if (e.target.name === 'title' && e.target.closest('#add-form')) {
      const errorEl = e.target.closest('#add-form')?.querySelector('#title-error')
      errorEl?.classList.add('hidden')
    }

    if (e.target.id === 'search') {
      const cursor = e.target.selectionStart
      query = e.target.value
      render()
      const input = app.querySelector('#search')
      input?.focus()
      input?.setSelectionRange(cursor, cursor)
      return
    }

    if (e.target.matches('[data-time-input]')) {
      // Allow only digits and colon; auto-insert colon after 2 digits
      const digits = e.target.value.replace(/\D/g, '').slice(0, 4)
      if (digits.length <= 2) {
        e.target.value = digits
      } else {
        e.target.value = `${digits.slice(0, 2)}:${digits.slice(2)}`
      }
      // Clamp hours in real-time once we have 2+ digits
      if (digits.length >= 2 && parseInt(digits.slice(0, 2), 10) > 23) {
        e.target.value = `23${digits.length > 2 ? ':' + digits.slice(2) : ''}`
      }
    }

    if (e.target.matches('[data-date-input]')) {
      // Allow only digits; auto-insert "/" after DD and after MM
      const digits = e.target.value.replace(/\D/g, '').slice(0, 8)
      if (digits.length <= 2) {
        e.target.value = digits
      } else if (digits.length <= 4) {
        e.target.value = `${digits.slice(0, 2)}/${digits.slice(2)}`
      } else {
        e.target.value = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
      }
    }
  })

  // On blur: validate, normalize typed date to dd/mm/yyyy, sync hidden + native inputs
  app.addEventListener('focusout', (e) => {
    if (e.target.matches('[data-date-input]')) {
      const root = e.target.closest('.date-picker-root')
      const hiddenInput = root?.querySelector('input[name="dueDate"]')
      const nativeInput = root?.querySelector('[data-date-native]')

      const digits = e.target.value.replace(/\D/g, '')

      const clear = () => {
        e.target.value = ''
        if (hiddenInput) hiddenInput.value = ''
        if (nativeInput) nativeInput.value = ''
      }

      if (!digits) {
        clear()
        return
      }

      if (digits.length < 8) {
        // Incomplete date typed - discard rather than store something invalid
        clear()
        return
      }

      const dd = digits.slice(0, 2)
      const mm = digits.slice(2, 4)
      const yyyy = digits.slice(4, 8)
      const day = parseInt(dd, 10)
      const month = parseInt(mm, 10)
      const year = parseInt(yyyy, 10)

      const daysInMonth = month >= 1 && month <= 12 ? new Date(year, month, 0).getDate() : 0
      if (month < 1 || month > 12 || day < 1 || day > daysInMonth || year < 1000) {
        clear()
        return
      }

      const iso = `${yyyy}-${mm}-${dd}`
      e.target.value = `${dd}/${mm}/${yyyy}`
      if (hiddenInput) hiddenInput.value = iso
      if (nativeInput) nativeInput.value = iso
      return
    }

    if (!e.target.matches('[data-time-input]')) return
    const root = e.target.closest('.time-picker-root')
    const hiddenInput = root?.querySelector('input[name="dueTime"]')
    const popover = root?.querySelector('.time-popover')

    const digits = e.target.value.replace(/\D/g, '')
    if (!digits || digits === '0000') {
      e.target.value = ''
      if (hiddenInput) hiddenInput.value = ''
      return
    }

    const hNum = parseInt(digits.slice(0, 2), 10)
    const mNum = digits.length >= 3 ? parseInt(digits.slice(2).padEnd(2, '0'), 10) : 0
    if (hNum > 23 || mNum > 59) {
      e.target.value = ''
      if (hiddenInput) hiddenInput.value = ''
      return
    }

    const time24 = `${String(hNum).padStart(2, '0')}:${String(mNum).padStart(2, '0')}`
    e.target.value = time24
    if (hiddenInput) hiddenInput.value = time24

    // Sync the picker dropdowns to the typed value
    if (popover) {
      const ampm = hNum >= 12 ? 'PM' : 'AM'
      const h12 = hNum % 12 || 12
      const hSelect = popover.querySelector('.time-picker-h')
      const mSelect = popover.querySelector('.time-picker-m')
      const ampmSelect = popover.querySelector('.time-picker-ampm')
      if (hSelect) hSelect.value = h12
      if (mSelect) mSelect.value = mNum
      if (ampmSelect) ampmSelect.value = ampm
    }
  })

  app.addEventListener('change', (e) => {
    if (e.target.dataset.toggle) {
      toggleComplete(e.target.dataset.toggle)
    }

    if (e.target.matches('[data-date-native]')) {
      const root = e.target.closest('.date-picker-root')
      const hiddenInput = root?.querySelector('input[name="dueDate"]')
      const textInput = root?.querySelector('[data-date-input]')
      const iso = e.target.value

      if (hiddenInput) hiddenInput.value = iso
      if (textInput) textInput.value = formatDateDDMMYYYY(iso)
    }
  })
}

// Initial Boot & Auto-Refresh Interval
initEvents()
render()
setInterval(updateCountdowns, 1000)