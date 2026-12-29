from storage import load_tasks, save_tasks
from dataclasses import asdict
from models.Task import Task


def list_tasks():
    return load_tasks()

def add_task(title, description):
    tasks = load_tasks()
    
    if not isinstance(title, str) or not title.strip() or len(title.strip()) > 180:
        raise ValueError("Escribe una tarea de hasta 180 caracteres.")
    
    if not isinstance(description, str):
        raise ValueError("La descripción no es válida.")
    
    
    task = Task(
        id=max((t["id"] for t in tasks), default=0) + 1,
        title=title.strip(),
        description=description.strip()
    )
    
    tasks.append(asdict(task))
    save_tasks(tasks)
    return tasks


def update_task(task_id, changes):
    tasks = load_tasks()
    task = next((item for item in tasks if item.get("id") == task_id), None)
    if task is None:
        raise ValueError("No se encontró la tarea.")
            
    if not isinstance(changes, dict):
        raise ValueError("Los cambios enviados no son válidos.")
            
    title = changes.get("title")
    if isinstance(title, str) and title.strip():
        task["title"] = title.strip()[:180]
            
    description = changes.get("description")
    if isinstance(description, str):
        task["description"] = description.strip()[:500]
            
    done = changes.get("done")
    if isinstance(done, bool):
        task["done"] = done
    save_tasks(tasks)
    return tasks


def handle(request):
    action = request.get("action")
    tasks = load_tasks()
    
    if action == "list":
        return list_tasks()
    
    if action == "add":
        return add_task(
            request.get("title"),
            request.get("description", "")
        )
    
    if action == "update":
        return update_task(
            request.get("taskId"),
            request.get("changes", {})
        )
    
    if action == "delete":
        task_id = request.get("taskId")
        updated = [item for item in tasks if item.get("id") != task_id]
        if len(updated) == len(tasks):
            raise ValueError("No se encontró la tarea.")
        save_tasks(updated)
        return updated
    
    if action == "delete_all":
        save_tasks([])
        return []
    
    raise ValueError("La operación solicitada no existe.")