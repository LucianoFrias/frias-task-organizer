"""Servicio de tareas por líneas JSON para Electron."""
import json
import sys


from services import handle_request



def main():
    for line in sys.stdin:
        try:
            request = json.loads(line)
            result = handle_request(request)
            response = {"id": request.get("id"), "result": result}
        except Exception as error:
            response = {"id": request.get("id") if "request" in locals() else None, "error": str(error)}
        print(json.dumps(response, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
