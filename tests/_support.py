"""Shared setup for running the Python service tests with unittest."""
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

SERVICE_DIR = Path(__file__).resolve().parents[1] / "src" / "task-organizer"
sys.path.insert(0, str(SERVICE_DIR))

import storage


class TemporaryStorageTestCase(TestCase):
    def setUp(self):
        super().setUp()
        temporary_directory = TemporaryDirectory()
        self.addCleanup(temporary_directory.cleanup)
        root = Path(temporary_directory.name)
        for name, filename in (("DATA_FILE", "tasks.json"),
                               ("ORGANIZATIONS_FILE", "organizations.json")):
            patcher = patch.object(storage, name, root / filename)
            patcher.start()
            self.addCleanup(patcher.stop)
