import importlib.util
import unittest
from pathlib import Path
from unittest.mock import Mock, patch


spec = importlib.util.spec_from_file_location(
    "review_graphs", Path(__file__).resolve().parents[1] / "review_graphs.py"
)
review_graphs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review_graphs)


class GitDiffTests(unittest.TestCase):
    def test_added_file_already_in_git_is_not_appended_twice(self):
        path = "apps/backend/app/models/category.ts"
        expected = f"diff --git a/{path} b/{path}\n--- /dev/null\n+++ b/{path}\n@@ -0,0 +1 @@\n+model\n"
        output = Mock(spec=Path)

        def git(*args, **_kwargs):
            return "" if args[0] == "ls-files" else expected

        with (
            patch.object(review_graphs, "git", side_effect=git),
            patch.object(review_graphs, "read_untracked_text", return_value="model\n") as read,
            patch.object(Path, "exists", return_value=True),
        ):
            review_graphs.write_git_diff("base", None, [{"status": "A", "path": path}], output)

        output.write_text.assert_called_once_with(expected, encoding="utf-8")
        read.assert_not_called()

    def test_untracked_file_is_still_included_once(self):
        path = "apps/backend/tests/unit/category_migration.spec.ts"
        output = Mock(spec=Path)

        def git(*args, **_kwargs):
            return path + "\0" if args[0] == "ls-files" else ""

        with (
            patch.object(review_graphs, "git", side_effect=git),
            patch.object(review_graphs, "read_untracked_text", return_value="test\n"),
            patch.object(Path, "exists", return_value=True),
        ):
            review_graphs.write_git_diff("base", None, [{"status": "A", "path": path}], output)

        content = output.write_text.call_args.args[0]
        self.assertEqual(content.count(f"+++ b/{path}"), 1)
        self.assertIn("+test\n", content)

    def test_historical_diff_includes_file_absent_from_current_checkout(self):
        path = "apps/backend/app/models/historical.ts"
        expected = f"diff --git a/{path} b/{path}\n--- /dev/null\n+++ b/{path}\n@@ -0,0 +1 @@\n+model\n"
        output = Mock(spec=Path)

        with (
            patch.object(review_graphs, "git", return_value=expected) as git,
            patch.object(Path, "exists", return_value=False),
        ):
            review_graphs.write_git_diff("base", "target", [{"status": "A", "path": path}], output)

        git.assert_called_once()
        output.write_text.assert_called_once_with(expected, encoding="utf-8")


if __name__ == "__main__":
    unittest.main()
