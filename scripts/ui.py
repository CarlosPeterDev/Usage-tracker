#!/usr/bin/env python3
"""Tiny uiautomator helper for the screenshot capture.

  ui.py find WINDOW.xml TEXT [N]   print "x y" of the N-th node whose text/content-desc contains TEXT (exit 1 if none)
  ui.py has  WINDOW.xml TEXT       exit 0 if such a node exists
  ui.py list WINDOW.xml            print every non-empty text/content-desc with its bounds (debug aid)
"""
import re
import sys
import xml.etree.ElementTree as ET


def nodes(path):
    try:
        root = ET.parse(path).getroot()
    except ET.ParseError:
        return
    for node in root.iter("node"):
        label = " | ".join(v for v in (node.get("text"), node.get("content-desc")) if v)
        m = re.findall(r"\d+", node.get("bounds", ""))
        if len(m) == 4:
            yield label, tuple(map(int, m))


def main():
    cmd, path = sys.argv[1], sys.argv[2]
    if cmd == "list":
        for label, b in nodes(path):
            if label:
                print(b, label.replace("\n", " / ")[:160])
        return 0
    needle = sys.argv[3]
    index = int(sys.argv[4]) if len(sys.argv) > 4 else 0
    hits = [b for label, b in nodes(path) if needle in label and b[2] > b[0] and b[3] > b[1]]
    if cmd == "has":
        return 0 if hits else 1
    if cmd == "find":
        if len(hits) <= index:
            return 1
        l, t, r, b = hits[index]
        print((l + r) // 2, (t + b) // 2)
        return 0
    return 2


sys.exit(main())
