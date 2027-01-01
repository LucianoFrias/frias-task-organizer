"""Tests for the task model."""
from dataclasses import asdict
from datetime import datetime
from unittest import TestCase

import _support  # Adds the Python service directory to the import path.
from models.Task import Task


class TaskModelTests(TestCase):
    def test_defaults(self):
        task = Task(id=1, title="Study")
        data = asdict(task)
        created_at = datetime.fromisoformat(data.pop("created_at"))
        self.assertIsNotNone(created_at.utcoffset())
        self.assertEqual(data, {
            "id": 1, "title": "Study", "description": "", "done": False,
            "organization": "",
        })

    def test_creation_time_is_generated_for_each_task(self):
        before = datetime.now().astimezone()
        task = Task(id=1, title="Study")
        after = datetime.now().astimezone()
        self.assertLessEqual(before, datetime.fromisoformat(task.created_at))
        self.assertLessEqual(datetime.fromisoformat(task.created_at), after)

    def test_custom_fields(self):
        task = Task(id=2, title="Review", description="Notes", done=True,
                    organization="FarmTime")
        self.assertEqual(task.organization, "FarmTime")
        self.assertTrue(task.done)
        self.assertEqual(asdict(task)["description"], "Notes")
