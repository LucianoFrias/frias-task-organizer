"""Tests for task operations, organizations and JSON persistence."""
import io
import json
from datetime import datetime
from unittest.mock import patch

from _support import TemporaryStorageTestCase
import storage
import services
import main as task_main


class TaskServiceTests(TemporaryStorageTestCase):
    def test_empty_storage(self):
        self.assertEqual(services.list_tasks(), [])
        self.assertEqual(services.list_organizations(), [])

    def test_add_task_persists_trimmed_fields_and_ids(self):
        services.add_organization("FarmTime", "#4568e8")
        services.add_task("  Review  ", "  Notes  ", "FarmTime")
        tasks = services.add_task("Second", "")
        first = dict(tasks[0])
        self.assertIsNotNone(datetime.fromisoformat(first.pop("created_at")).utcoffset())
        self.assertEqual(first, {
            "id": 1, "title": "Review", "description": "Notes", "done": False,
            "organization": "FarmTime",
        })
        self.assertEqual(tasks[1]["id"], 2)
        self.assertEqual(storage.load_tasks(), tasks)

    def test_invalid_task_is_not_saved(self):
        for title, description, organization in (
            (" ", "", ""), ("x" * 181, "", ""),
            ("Title", None, ""), ("Title", "", "Missing"),
        ):
            with self.subTest(title=title, organization=organization):
                with self.assertRaises(ValueError):
                    services.add_task(title, description, organization)
        self.assertEqual(services.list_tasks(), [])

    def test_update_and_clear_description(self):
        services.add_task("Title", "Old")
        services.add_organization("GEOME", "#22aa44")
        tasks = services.update_task(1, {
            "title": " Updated ", "description": "", "done": True,
            "organization": "GEOME",
        })
        updated = dict(tasks[0])
        self.assertIn("created_at", updated)
        updated.pop("created_at")
        self.assertEqual(updated, {
            "id": 1, "title": "Updated", "description": "", "done": True,
            "organization": "GEOME",
        })
        self.assertEqual(services.list_tasks(), tasks)

    def test_update_rejects_missing_task_and_invalid_changes(self):
        services.add_task("Title", "")
        with self.assertRaises(ValueError):
            services.update_task(99, {})
        with self.assertRaises(ValueError):
            services.update_task(1, [])
        with self.assertRaises(ValueError):
            services.update_task(1, {"organization": "Missing"})
        self.assertEqual(services.list_tasks()[0]["title"], "Title")

    def test_delete_one_and_all_tasks(self):
        services.add_task("First", "")
        services.add_task("Second", "")
        self.assertEqual([t["id"] for t in services.delete_task(1)], [2])
        with self.assertRaises(ValueError):
            services.delete_task(1)
        self.assertEqual(services.delete_all_tasks(), [])
        self.assertEqual(services.list_tasks(), [])

    def test_organization_validation_and_duplicates(self):
        services.add_organization(" FarmTime ", "#4568e8")
        for name, color in (("farmtime", "#ffffff"), ("", "#ffffff"),
                            ("Other", "invalid")):
            with self.subTest(name=name, color=color):
                with self.assertRaises(ValueError):
                    services.add_organization(name, color)
        self.assertEqual(services.list_organizations(), [
            {"name": "FarmTime", "color": "#4568e8"},
        ])

    def test_delete_organization_preserves_tasks(self):
        services.add_organization("A", "#123456")
        services.add_organization("B", "#abcdef")
        services.add_task("First", "", "A")
        services.add_task("Second", "", "B")
        self.assertEqual(services.delete_organization("A"), [
            {"name": "B", "color": "#abcdef"},
        ])
        self.assertEqual([t["organization"] for t in services.list_tasks()], ["", "B"])
        with self.assertRaises(ValueError):
            services.delete_organization("A")

    def test_reorder_filtered_list_preserves_other_tasks(self):
        services.add_organization("A", "#123456")
        services.add_organization("B", "#abcdef")
        services.add_task("First", "", "A")
        services.add_task("Other", "", "B")
        services.add_task("Last", "", "A")
        # The UI supplies visible IDs in top-to-bottom order.
        result = services.reorder_tasks([1, 3], "A")
        self.assertEqual([task["id"] for task in result], [3, 2, 1])
        self.assertEqual(services.list_tasks(), result)
        with self.assertRaises(ValueError):
            services.reorder_tasks([1, 2], "A")
        self.assertEqual(services.list_tasks(), result)

    def test_reorder_all_and_move_task(self):
        services.add_organization("A", "#123456")
        services.add_task("First", "")
        services.add_task("Second", "")
        result = services.reorder_tasks([1, 2])
        self.assertEqual([task["id"] for task in result], [2, 1])
        moved = services.update_task(1, {"organization": "A"})
        self.assertEqual(next(t for t in moved if t["id"] == 1)["organization"], "A")

    def test_dispatch_and_unknown_action(self):
        tasks = services.handle_request({"action": "add", "title": "Example"})
        self.assertEqual(services.handle_request({"action": "list"}), tasks)
        with self.assertRaises(ValueError):
            services.handle_request({"action": "unknown"})

    def test_json_line_protocol(self):
        incoming = io.StringIO('{"id":1,"action":"add","title":"Example"}\n'
                               '{"id":2,"action":"list"}\n'
                               '{"id":3,"action":"unknown"}\n')
        outgoing = io.StringIO()
        with patch.object(task_main.sys, "stdin", incoming), patch.object(task_main.sys, "stdout", outgoing):
            task_main.main()
        responses = [json.loads(line) for line in outgoing.getvalue().splitlines()]
        self.assertEqual([response["id"] for response in responses], [1, 2, 3])
        self.assertEqual(responses[0]["result"], responses[1]["result"])
        self.assertIn("error", responses[2])
