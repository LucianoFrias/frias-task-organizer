from dataclasses import dataclass, field

from utils.time_utils import local_timestamp


@dataclass
class Task:
    id:int
    title:str
    description:str = ""
    done:bool = False
    organization: str = ""
    created_at: str = field(default_factory=local_timestamp)
