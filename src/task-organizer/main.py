"""Servicio de tareas por líneas JSON para Electron."""
import json
import sys

from storage import load_tasks, save_tasks


def handle(request):
    action = request.get("action")
    tasks = load_tasks()

    if action == "list":
        return tasks

    if action == "add":
        title = request.get("title")
        description = request.get("description")
        if not isinstance(title, str) or not title.strip() or len(title.strip()) > 180:
            raise ValueError("Escribe una tarea de hasta 180 caracteres.")
        task = {
            "id": max((int(item.get("id", 0)) for item in tasks), default=0) + 1,
            "title": title.strip(),
            "description": description.strip(),
            "done": False,
        }
        tasks.append(task)
        save_tasks(tasks)
        return tasks

    if action == "update":
        task_id = request.get("taskId")
        task = next((item for item in tasks if item.get("id") == task_id), None)
        if task is None:
            raise ValueError("No se encontró la tarea.")
        
        changes = request.get("changes", {})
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


def main():
    for line in sys.stdin:
        try:
            request = json.loads(line)
            result = handle(request)
            response = {"id": request.get("id"), "result": result}
        except Exception as error:
            response = {"id": request.get("id") if "request" in locals() else None, "error": str(error)}
        print(json.dumps(response, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
