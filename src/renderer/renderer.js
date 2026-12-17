const form = document.querySelector('#task-form');
const input = document.querySelector('#task-input');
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
  for (const task of tasks) {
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
    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;
    const actions = document.createElement('div');
    actions.className = 'task-actions';
    actions.append(
      button('Editar', 'button-muted', () => editTask(row, task)),
      button('Borrar', 'button-delete', () => deleteTask(task))
    );
    row.append(check, title, actions);
    list.append(row);
  }
}

function editTask(row, task) {
  const editor = document.createElement('input');
  editor.className = 'edit-input';
  editor.maxLength = 180;
  editor.value = task.title;
  const save = button('Guardar', 'button-primary', async () => {
    if (!editor.value.trim()) { editor.focus(); return; }
    try { tasks = await window.tasksAPI.update(task.id, { title: editor.value.trim() }); setStatus(); render(); }
    catch (error) { setStatus(error.message); }
  });
  const cancel = button('Cancelar', 'button-muted', render);
  const actions = document.createElement('div');
  actions.className = 'task-actions';
  actions.append(save, cancel);
  row.replaceChildren(editor, actions);
  editor.addEventListener('keydown', event => {
    if (event.key === 'Enter') save.click();
    if (event.key === 'Escape') render();
  });
  editor.focus();
  editor.select();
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
  const title = input.value.trim();
  if (!title) return;
  try { tasks = await window.tasksAPI.add(title); input.value = ''; setStatus(); render(); input.focus(); }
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
