const form = document.querySelector('#task-form');
const titleInput = document.querySelector('#task-title');
const descriptionInput = document.querySelector('#task-description');
const list = document.querySelector('#task-list');
const count = document.querySelector('#count');
const status = document.querySelector('#status');
const delete_all_button = document.querySelector('#delete-all');
let tasks = [];

function setStatus(message = '') { status.textContent = message; }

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
  count.textContent = `${tasks.filter(task => !task.done).length} pendientes`;
  if (!tasks.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Todavía no hay tareas. Añade la primera.';
    list.append(empty);
    return;
  }
  // Tasks list. Shows all current tasks. Newer tasks are put at the top of the list.
  for (const task of [...tasks].reverse()) {
    const row = document.createElement('li');
    row.className = `task-row${task.done ? ' is-done' : ''}`;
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

    const description = document.createElement('span');
    description.className = 'task-description'
    description.textContent = task.description || '';

    content.append(title, description)

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.append(
      iconButton('Editar tarea', 'button-muted', 'M12 20h9M16 4l4 4M4 20l4-1 13-13-4-4L4 15z', () => editTask(row, task)),
      iconButton('Borrar tarea', 'button-delete', 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6', () => deleteTask(task))
    );
    row.append(check, content, actions);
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
  try { tasks = await 
    window.tasksAPI.add(title, description);
    titleInput.value = ''; 
    descriptionInput.value = '';
    setStatus(); render();
    titleInput.focus(); 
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


window.tasksAPI.list().then(data => { tasks = data; render(); })
  .catch(error => setStatus(`No se pudieron cargar las tareas: ${error.message}`));
