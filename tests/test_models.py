"""Tests for the task model."""
from dataclasses import asdict
from unittest import TestCase

import _support  # Adds the Python service directory to the import path.
from models.Task import Task


class TaskModelTests(TestCase):
    def test_defaults(self):
        task = Task(id=1, title="Study")
        self.assertEqual(asdict(task), {
            "id": 1, "title": "Study", "description": "", "done": False,
            "organization": "",
        })

    def test_custom_fields(self):
        task = Task(id=2, title="Review", description="Notes", done=True,
                    organization="FarmTime")
        self.assertEqual(task.organization, "FarmTime")
        self.assertTrue(task.done)
        self.assertEqual(asdict(task)["description"], "Notes")
