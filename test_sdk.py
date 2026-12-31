"""Check packaged data and helper validation on a small generated inventory."""
from pathlib import Path
import tempfile
import unittest

from generate import check_sdk, generate


class PackagedJvm(unittest.TestCase):
    def test_distribution(self):
        check_sdk()
        with tempfile.TemporaryDirectory(prefix='jvm-sdk-') as directory:
            root = Path(directory)
            files = generate([], [('Test#X', 'int', 1)], {})
            for name, data in files.items():
                (root / name).write_bytes(data)
            with self.assertRaises(FileNotFoundError):
                check_sdk(root)
            (root / 'calendar.c').touch()
            check_sdk(root)
            for name, offset in [('tables.bin', 0), ('tables.bin', 10), ('tables.bin', -1), ('version.h', -4)]:
                with self.subTest(name=name, offset=offset):
                    changed = bytearray(files[name])
                    changed[offset] ^= 1
                    (root / name).write_bytes(changed)
                    with self.assertRaises(ValueError):
                        check_sdk(root)
                    (root / name).write_bytes(files[name])


if __name__ == '__main__':
    unittest.main()
