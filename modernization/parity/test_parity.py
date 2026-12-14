import unittest
from parity import diff_response


class ParityDiffTests(unittest.TestCase):
    def test_equal_status_body_and_allowlisted_headers(self):
        left = {"status": 200, "body": '{"ok":true}', "headers": {"content-type": "application/json"}}
        right = {"status": 200, "body": '{"ok":true}', "headers": {"content-type": "application/json"}}
        self.assertEqual(diff_response(left, right), {})

    def test_detects_status_and_body_difference(self):
        left = {"status": 200, "body": '{"ok":true}', "headers": {}}
        right = {"status": 409, "body": '{"message":"conflict"}', "headers": {}}
        diff = diff_response(left, right)
        self.assertEqual(diff["status"], [200, 409])
        self.assertIn("body", diff)

    def test_ignores_unallowlisted_headers(self):
        left = {"status": 200, "body": "{}", "headers": {"date": "Mon"}}
        right = {"status": 200, "body": "{}", "headers": {"date": "Tue"}}
        self.assertEqual(diff_response(left, right), {})


if __name__ == "__main__":
    unittest.main()
