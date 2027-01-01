import { formatDate } from './utils/timeFormat.js';

const form = document.querySelector('#task-form');
const titleInput = document.querySelector('#task-title');
const descriptionInput = document.querySelector('#task-description');
const organizationSelector = document.querySelector('#task-organization-selector');
const list = document.querySelector('#task-list');
const count = document.querySelector('#count');
const status = document.querySelector('#status');
const delete_all_button = document.querySelector('#delete-all');
const tabs = document.querySelector('#organization-tabs');
const organizationDialog = document.querySelector('#organization-dialog');
const organizationForm = document.querySelector('#organization-form');
const organizationName = document.querySelector('#organization-name');
const organizationColor = document.querySelector('#organization-color');
const organizationError = document.querySelector('#organization-error');
const moveDialog = document.querySelector('#move-dialog');
const moveForm = document.querySelector('#move-form');
const moveSelect = document.querySelector('#move-organization');
const moveError = document.querySelector('#move-error');
let tasks = [];
let organizations = [];
let activeOrganization = '';
let draggedTaskId = null;
let movingTaskId = null;

function setStatus(message = '') { status.textContent = message; }

function visibleTaskList() {
  return (activeOrganization
    ? tasks.filter(task => task.organization === activeOrganization)
    : [...tasks]).reverse();
}

function clearDragIndicators() {
  document.querySelectorAll('.dragging, .drag-lifted, .drop-before, .drop-after, .drop-target')
    .forEach(element => element.classList.remove('dragging', 'drag-lifted', 'drop-before', 'drop-after', 'drop-target'));
}

async function reorderTask(taskId, targetId, after) {
  if (taskId === targetId) return;
  const ids = visibleTaskList().map(task => task.id);
  if (!ids.includes(taskId) || !ids.includes(targetId)) return;
  ids.splice(ids.indexOf(taskId), 1);
  ids.splice(ids.indexOf(targetId) + (after ? 1 : 0), 0, taskId);
  try {
    tasks = await window.tasksAPI.reorder(ids, activeOrganization);
    setStatus();
    renderReorderedTasks();
    document.querySelector(`[data-drag-task-id="${taskId}"]`)?.focus();
  } catch (error) { setStatus(error.message); }
}

function renderReorderedTasks() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const previous = new Map(
    [...list.querySelectorAll('.task-row')].map(row => [row.dataset.taskId, row.getBoundingClientRect()])
  );
  render();
  if (reducedMotion) return;

  for (const row of list.querySelectorAll('.task-row')) {
    const before = previous.get(row.dataset.taskId);
    if (!before) continue;
    const after = row.getBoundingClientRect();
    const distance = before.top - after.top;
    if (Math.abs(distance) < 1) continue;
    row.animate(
      [{ transform: `translateY(${distance}px)` }, { transform: 'translateY(0)' }],
      { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    );
  }
}

async function moveTask(taskId, organization) {
  tasks = await window.tasksAPI.update(taskId, { organization });
  setStatus();
  render();
}

function openMoveDialog(task) {
  movingTaskId = task.id;
  moveSelect.replaceChildren();
  for (const org of [{ name: '', label: 'Sin organización' }, ...organizations]) {
    const option = document.createElement('option');
    option.value = org.name;
    option.textContent = org.label || org.name;
    moveSelect.append(option);
  }
  moveSelect.value = task.organization || '';
  moveError.textContent = '';
  moveDialog.showModal();
}

function contrastingText(hex) {
  const channels = [1, 3, 5].map(index => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.179 ? '#172033' : '#ffffff';
}

function populateOrganizationSelector(){
  organizationSelector.replaceChildren();

  const placeholder = new Option('Elige una organización', '', true, true);
  placeholder.disabled = true;
  organizationSelector.append(placeholder);

  for (const org of organizations) {
      organizationSelector.append(new Option(org.name, org.name));
  }
}

function renderOrganizations() {
  tabs.replaceChildren();
  function addTab(label, name, color) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'organization-tab';
    tab.textContent = label;
    tab.setAttribute('aria-pressed', String(activeOrganization === name));
    const tabColor = color || '#4568e8';
    tab.style.setProperty('--org-color', tabColor);
    tab.style.setProperty('--org-ink', contrastingText(tabColor));
    tab.addEventListener('click', () => {
      activeOrganization = name;
      renderOrganizations();
      render();
    });
    if (name) {
      tab.addEventListener('dragover', event => {
        if (draggedTaskId === null) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        tab.classList.add('drop-target');
      });
      tab.addEventListener('dragleave', () => tab.classList.remove('drop-target'));
      tab.addEventListener('drop', async event => {
        if (draggedTaskId === null) return;
        event.preventDefault();
        const id = draggedTaskId;
        draggedTaskId = null;
        clearDragIndicators();
        try { await moveTask(id, name); }
        catch (error) { setStatus(error.message); }
      });
    }
    if (name && activeOrganization === name) {
      const group = document.createElement('div');
      group.className = 'organization-tab-group';
      group.style.setProperty('--org-color', tabColor);
      group.style.setProperty('--org-ink', contrastingText(tabColor));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'organization-remove';
      remove.textContent = '×';
      remove.title = `Eliminar ${name}`;
      remove.setAttribute('aria-label', `Eliminar organización ${name}`);
      remove.addEventListener('click', () => deleteOrganization(name, remove));
      group.append(tab, remove);
      tabs.append(group);
    } else {
      tabs.append(tab);
    }
    populateOrganizationSelector();
    organizationSelector.value = activeOrganization;
  }
  addTab('Todas', '', null);
  for (const organization of organizations) {
    addTab(organization.name, organization.name, organization.color);
  }
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'organization-tab';
  add.textContent = '+ Nueva';
  add.addEventListener('click', () => {
    organizationForm.reset();
    organizationError.textContent = '';
    organizationDialog.showModal();
    organizationName.focus();
  });
  tabs.append(add);
}

async function deleteOrganization(name, buttonElement) {
  if (!window.confirm(`¿Eliminar ${name}? Sus tareas se conservarán sin organización.`)) return;
  buttonElement.disabled = true;
  try {
    organizations = await window.tasksAPI.deleteOrganization(name);
    tasks = tasks.map(task => task.organization === name ? { ...task, organization: '' } : task);
    activeOrganization = '';
    setStatus();
    renderOrganizations();
    render();
  } catch (error) {
    setStatus(error.message);
    buttonElement.disabled = false;
  }
}

function button(label, className, onClick) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = `button ${className}`;
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}

function iconButton(label, className, iconPath, onClick) {
  const element = button('', `${className} icon-button`, onClick);
  element.setAttribute('aria-label', label);
  element.title = label;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [name, value] of Object.entries({
    width: '18', height: '18', viewBox: '0 0 24 24', fill: 'none',
    stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round',
    'stroke-linejoin': 'round', 'aria-hidden': 'true'
  })) svg.setAttribute(name, value);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', iconPath);
  svg.append(path);
  element.append(svg);
  return element;
}

function render() {
  list.replaceChildren();
  const visibleTasks = visibleTaskList();
  count.textContent = `${visibleTasks.filter(task => !task.done).length} pendientes`;
  if (!visibleTasks.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Todavía no hay tareas. Añade la primera.';
    list.append(empty);
    return;
  }
  // Tasks list. Shows all current tasks. Newer tasks are put at the top of the list.
  for (const task of visibleTasks) {
    const row = document.createElement('li');
    row.className = `task-row${task.done ? ' is-done' : ''}`;
    row.dataset.taskId = task.id;
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'task-drag-handle';
    handle.textContent = '⠿';
    handle.draggable = true;
    handle.dataset.dragTaskId = task.id;
    handle.title = 'Arrastra para mover o usa las flechas para reordenar';
    handle.setAttribute('aria-label', `Reordenar ${task.title}. Usa las flechas arriba y abajo.`);
    handle.addEventListener('pointerdown', event => {
      if (event.button === 0) row.classList.add('drag-lifted');
    });
    handle.addEventListener('pointerup', () => row.classList.remove('drag-lifted'));
    handle.addEventListener('pointercancel', () => row.classList.remove('drag-lifted'));
    handle.addEventListener('dragstart', event => {
      draggedTaskId = task.id;
      event.dataTransfer.setData('application/x-task-id', String(task.id));
      event.dataTransfer.effectAllowed = 'move';
      row.classList.add('drag-lifted');
      const rect = row.getBoundingClientRect();
      event.dataTransfer.setDragImage(row, Math.max(0, event.clientX - rect.left), Math.max(0, event.clientY - rect.top));
      requestAnimationFrame(() => {
        if (draggedTaskId === task.id) {
          row.classList.remove('drag-lifted');
          row.classList.add('dragging');
        }
      });
    });
    handle.addEventListener('dragend', () => {
      draggedTaskId = null;
      clearDragIndicators();
    });
    handle.addEventListener('keydown', event => {
      if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const index = visibleTasks.findIndex(item => item.id === task.id);
      const down = event.key === 'ArrowDown';
      const target = visibleTasks[index + (down ? 1 : -1)];
      if (target) reorderTask(task.id, target.id, down);
    });
    row.addEventListener('dragover', event => {
      if (draggedTaskId === null || draggedTaskId === task.id) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      const rect = row.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      row.classList.toggle('drop-before', !after);
      row.classList.toggle('drop-after', after);
    });
    row.addEventListener('dragleave', event => {
      if (!row.contains(event.relatedTarget)) row.classList.remove('drop-before', 'drop-after');
    });
    row.addEventListener('drop', event => {
      if (draggedTaskId === null || draggedTaskId === task.id) return;
      event.preventDefault();
      const id = draggedTaskId;
      const rect = row.getBoundingClientRect();
      const after = event.clientY > rect.top + rect.height / 2;
      draggedTaskId = null;
      clearDragIndicators();
      reorderTask(id, task.id, after);
    });
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'task-check';
    check.checked = task.done;
    check.setAttribute('aria-label', `Marcar ${task.title} como completada`);
    check.addEventListener('change', async () => {
      try { tasks = await window.tasksAPI.update(task.id, { done: check.checked }); render(); }
      catch (error) { setStatus(error.message); }
    });

    const content = document.createElement('div');
    content.className = 'task-content';

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    const titleLine = document.createElement('div');
    titleLine.className = 'task-title-line';
    titleLine.append(title);

    const organization = organizations.find(org => org.name === task.organization);
    if (organization) {
      const badge = document.createElement('span');
      badge.className = 'organization-badge';
      badge.textContent = organization.name;
      badge.style.setProperty('--org-color', organization.color);
      titleLine.append(badge);
    }

    const date = document.createElement('span');
    date.className = 'task-date';
    date.textContent = task.created_at ? formatDate(task.created_at) : '';
    titleLine.append(date);

    const description = document.createElement('span');
    description.className = 'task-description'
    description.textContent = task.description || '';

    content.append(titleLine, description);


    const actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.append(
      iconButton('Mover tarea', 'button-muted', 'M3 12h17M14 6l6 6-6 6', () => openMoveDialog(task)),
      iconButton('Editar tarea', 'button-muted', 'M12 20h9M16 4l4 4M4 20l4-1 13-13-4-4L4 15z', () => editTask(row, task)),
      iconButton('Borrar tarea', 'button-delete', 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6', () => deleteTask(task))
    );
    row.append(handle, check, content, actions);
    list.append(row);
  }
}

function editTask(row, task) {
  const titleEditor = document.createElement('input');
  titleEditor.id = `edit-title-${task.id}`;
  titleEditor.className = 'edit-input';
  titleEditor.maxLength = 180;
  titleEditor.value = task.title;

  const descriptionEditor = document.createElement('textarea');
  descriptionEditor.id = `edit-description-${task.id}`;
  descriptionEditor.className = 'edit-input';
  descriptionEditor.value = task.description || '';
  descriptionEditor.maxLength = 500;

  const fields = document.createElement('div');
  fields.className = 'task-edit-fields';
  const titleLabel = document.createElement('label');
  titleLabel.htmlFor = titleEditor.id;
  titleLabel.textContent = 'Título';
  const descriptionLabel = document.createElement('label');
  descriptionLabel.htmlFor = descriptionEditor.id;
  descriptionLabel.textContent = 'Descripción';
  fields.append(titleLabel, titleEditor, descriptionLabel, descriptionEditor);

  const save = button('Guardar', 'button-primary', async () => {
    if (!titleEditor.value.trim()) { titleEditor.focus(); return; }
    try { tasks = await window.tasksAPI.update(task.id, { title: titleEditor.value.trim(), description: descriptionEditor.value.trim() }); setStatus(); render(); }
    catch (error) { setStatus(error.message); }
  });
  const cancel = button('Cancelar', 'button-muted button-cancel', render);
  const actions = document.createElement('div');
  actions.className = 'task-actions';
  actions.append(save, cancel);
  row.replaceChildren(fields, actions);
  titleEditor.addEventListener('keydown', event => {
    if (event.key === 'Enter') save.click();
    if (event.key === 'Escape') render();
  });
  descriptionEditor.addEventListener('keydown', event => {
    if (event.key === 'Enter') save.click();
    if (event.key === 'Escape') render();
  });
  titleEditor.focus();
  titleEditor.select();
}

async function deleteTask(task) {
  if (!window.confirm(`¿Borrar «${task.title}»?`)) return;
  try { tasks = await window.tasksAPI.delete(task.id); setStatus(); render(); }
  catch (error) { setStatus(error.message); }
}

async function deleteAllTasks(){
  if (!window.confirm(`¿Borrar todas las tareas?`)) return;
  try { tasks = await window.tasksAPI.delete_all(); setStatus(); render(); }
  catch (error) { setStatus(error.message); }

}


form.addEventListener('submit', async event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  if (!title) return;
  const organization = organizationSelector.value || activeOrganization;
  try { tasks = await window.tasksAPI.add(title, description, organization);
    titleInput.value = ''; 
    descriptionInput.value = '';
    setStatus(); render();
    titleInput.focus();
    organizationSelector.selectedIndex = 0;
  }
  catch (error) { setStatus(error.message); }
});

delete_all_button.addEventListener('click', async() => {
  if (!tasks.length) return;
  if (!window.confirm('¿Borrar todas las tareas?')) return;

  try {
    tasks = await window.tasksAPI.delete_all();
    setStatus();
    render();
  } catch (error) {
    setStatus(error.message);
}})


document.querySelector('#cancel-organization').addEventListener('click', () => organizationDialog.close());
document.querySelector('#cancel-move').addEventListener('click', () => moveDialog.close());
moveDialog.addEventListener('close', () => { movingTaskId = null; });
moveForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (movingTaskId === null) return;
  try {
    await moveTask(movingTaskId, moveSelect.value);
    moveDialog.close();
  } catch (error) { moveError.textContent = error.message; }
});
organizationForm.addEventListener('submit', async event => {
  event.preventDefault();
  const name = organizationName.value.trim();
  if (!name) return;
  try {
    organizations = await window.tasksAPI.addOrganization(name, organizationColor.value);
    activeOrganization = name;
    renderOrganizations();
    render();
    organizationDialog.close();
  } catch (error) {
    organizationError.textContent = error.message;
  }
});

Promise.all([window.tasksAPI.list(), window.tasksAPI.listOrganizations()])
  .then(([taskData, organizationData]) => {
    tasks = taskData;
    organizations = organizationData;
    renderOrganizations();
    render();
  })
  .catch(error => setStatus(`No se pudieron cargar las tareas: ${error.message}`));
