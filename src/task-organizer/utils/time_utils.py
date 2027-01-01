from datetime import datetime

# Gets the local time using your OS clock
def local_timestamp() -> str:
    return datetime.now().astimezone().isoformat()