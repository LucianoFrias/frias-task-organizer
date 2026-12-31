from storage import load_tasks, save_tasks, load_organizations, save_organizations
from dataclasses import asdict
from models.Task import Task
import re


def list_organizations():
    return load_organizations()


def add_organization(name, color):
    if not isinstance(name, str) or not name.strip() or len(name.strip()) > 40:
        raise ValueError("Escribe un nombre de hasta 40 caracteres.")
    if not isinstance(color, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
        raise ValueError("Selecciona un color válido.")
    organizations = load_organizations()
    name = name.strip()
    if any(org["name"].casefold() == name.casefold() for org in organizations):
        raise ValueError("Ya existe una organización con ese nombre.")
    organizations.append({"name": name, "color": color})
    save_organizations(organizations)
    return organizations


def delete_organization(name):
    organizations = load_organizations()
    if not isinstance(name, str) or not any(org["name"] == name for org in organizations):
        raise ValueError("La organización no existe.")

    tasks = load_tasks()
    for task in tasks:
        if task.get("organization") == name:
            task["organization"] = ""

    updated = [org for org in organizations if org["name"] != name]
    save_tasks(tasks)
    save_organizations(updated)
    return updated


def validate_organization(name):
    if name in (None, ""):
        return ""
    if not isinstance(name, str) or not any(org["name"] == name for org in load_organizations()):
        raise ValueError("La organización seleccionada no existe.")
    return name


def list_tasks():
    return load_tasks()

def add_task(title, description, organization=""):
    tasks = load_tasks()
    
    if not isinstance(title, str) or not title.strip() or len(title.strip()) > 180:
        raise ValueError("Escribe una tarea de hasta 180 caracteres.")
    
    if not isinstance(description, str):
        raise ValueError("La descripción no es válida.")
    
    
    task = Task(
        id=max((t["id"] for t in tasks), default=0) + 1,
        title=title.strip(),
        description=description.strip()[:500],
        organization=validate_organization(organization)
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
    if "organization" in changes:
        task["organization"] = validate_organization(changes["organization"])
    save_tasks(tasks)
    return tasks

def delete_task(task_id):
    updated = [item for item in list_tasks() if item.get("id") != task_id]
    if len(updated) == len(list_tasks()):
        raise ValueError("No se encontró la tarea.")
    save_tasks(updated)
    return updated

def delete_all_tasks():
    save_tasks([])
    return []


def reorder_tasks(task_ids, organization=""):
    organization = validate_organization(organization)
    tasks = load_tasks()
    visible = [task for task in tasks if not organization or task.get("organization") == organization]
    if (not isinstance(task_ids, list)
            or any(type(task_id) is not int for task_id in task_ids)
            or len(task_ids) != len(visible)
            or set(task_ids) != {task["id"] for task in visible}):
        raise ValueError("El orden enviado no coincide con las tareas visibles.")

    # La interfaz muestra primero el último elemento del archivo.
    by_id = {task["id"]: task for task in visible}
    ordered = iter(by_id[task_id] for task_id in reversed(task_ids))
    result = [next(ordered) if not organization or task.get("organization") == organization
              else task for task in tasks]
    save_tasks(result)
    return result

def handle_request(request):
    action = request.get("action")
    tasks = load_tasks()
    
    if action == "list":
        return list_tasks()
    
    if action == "add":
        return add_task(
            request.get("title"),
            request.get("description", ""),
            request.get("organization", ""))

    if action == "list_organizations":
        return list_organizations()

    if action == "add_organization":
        return add_organization(
            request.get("name"), 
            request.get("color"))

    if action == "delete_organization":
        return delete_organization(
            request.get("name"))
    
    if action == "update":
        return update_task(
            request.get("taskId"),
            request.get("changes", {}))

    if action == "reorder":
        return reorder_tasks(
            request.get("taskIds"), 
            request.get("organization", ""))
    
    if action == "delete":
        return delete_task(
            request.get("taskId"))
    
    if action == "delete_all":
        return delete_all_tasks()
    
    raise ValueError("La operación solicitada no existe.")
