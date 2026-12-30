"""
Python Quest — Pure Python (Zero-Dependency) Illustrated PDF 1.4 Tome Generator.
Generates creative, multi-page educational revision PDFs directly from Python
without requiring reportlab or fpdf2.
Uses standard PDF Type1 fonts (Helvetica, Helvetica-Bold, Helvetica-Oblique,
Courier, Courier-Bold) and vector drawing commands compressed with zlib.
"""

import textwrap
import zlib

PAGE_W = 595.28  # A4 portrait width (pt)
PAGE_H = 841.89  # A4 portrait height (pt)
MARGIN = 40.0
CONTENT_W = PAGE_W - MARGIN * 2


def _hex_rgb(hex_str: str) -> tuple[float, float, float]:
    h = (hex_str or "#7c3aed").lstrip("#")
    if len(h) != 6:
        return (0.49, 0.23, 0.93)
    return (int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0)


def _pdf_escape(text: str) -> str:
    # Transliterate common Unicode glyphs so PDF WinAnsiEncoding renders crisply
    replacements = {
        "’": "'", "‘": "'", "“": '"', "”": '"',
        "—": "-", "–": "-", "•": "*", "→": "->", "←": "<-",
        "≥": ">=", "≤": "<=", "≠": "!=", "×": "x", "★": "*",
        "✓": "[OK]", "✔": "[OK]", "✨": "*", "…": "...",
    }
    out = str(text or "")
    for k, v in replacements.items():
        out = out.replace(k, v)
    out = out.encode("latin-1", errors="replace").decode("latin-1")
    return out.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _wrap(text: str, width_pt: float, font_size: float, mono: bool = False) -> list[str]:
    char_w = font_size * (0.60 if mono else 0.50)
    max_chars = max(8, int(width_pt / char_w))
    lines = []
    for para in str(text or "").split("\n"):
        if not para.strip():
            lines.append("")
        else:
            lines.extend(textwrap.wrap(para, width=max_chars, break_long_words=True, break_on_hyphens=False) or [""])
    return lines


class _Canvas:
    """Tiny vector PDF page builder using top-down coordinates (y=0 at top)."""

    def __init__(self):
        self.cmds: list[str] = []

    def _y(self, top_y: float) -> float:
        return PAGE_H - top_y

    def rect(self, x: float, y: float, w: float, h: float, fill=None, stroke=None, lw: float = 0.7):
        if fill:
            self.cmds.append(f"{fill[0]:.3f} {fill[1]:.3f} {fill[2]:.3f} rg")
        if stroke:
            self.cmds.append(f"{lw:.2f} w {stroke[0]:.3f} {stroke[1]:.3f} {stroke[2]:.3f} RG")
        op = "B" if (fill and stroke) else ("f" if fill else "S")
        self.cmds.append(f"{x:.2f} {self._y(y + h):.2f} {w:.2f} {h:.2f} re {op}")

    def line(self, x1: float, y1: float, x2: float, y2: float, color=(0.8, 0.8, 0.8), lw: float = 0.6):
        self.cmds.append(f"{lw:.2f} w {color[0]:.3f} {color[1]:.3f} {color[2]:.3f} RG {x1:.2f} {self._y(y1):.2f} m {x2:.2f} {self._y(y2):.2f} l S")

    def circle(self, cx: float, cy: float, r: float, fill=None, stroke=None, lw: float = 0.8):
        k = 0.5522847498 * r
        py = self._y(cy)
        if fill:
            self.cmds.append(f"{fill[0]:.3f} {fill[1]:.3f} {fill[2]:.3f} rg")
        if stroke:
            self.cmds.append(f"{lw:.2f} w {stroke[0]:.3f} {stroke[1]:.3f} {stroke[2]:.3f} RG")
        op = "B" if (fill and stroke) else ("f" if fill else "S")
        self.cmds.append(
            f"{cx + r:.2f} {py:.2f} m "
            f"{cx + r:.2f} {py + k:.2f} {cx + k:.2f} {py + r:.2f} {cx:.2f} {py + r:.2f} c "
            f"{cx - k:.2f} {py + r:.2f} {cx - r:.2f} {py + k:.2f} {cx - r:.2f} {py:.2f} c "
            f"{cx - r:.2f} {py - k:.2f} {cx - k:.2f} {py - r:.2f} {cx:.2f} {py - r:.2f} c "
            f"{cx + k:.2f} {py - r:.2f} {cx + r:.2f} {py - k:.2f} {cx + r:.2f} {py:.2f} c {op}"
        )

    def poly(self, pts: list[tuple[float, float]], fill=None, stroke=None, lw: float = 0.8):
        if not pts:
            return
        if fill:
            self.cmds.append(f"{fill[0]:.3f} {fill[1]:.3f} {fill[2]:.3f} rg")
        if stroke:
            self.cmds.append(f"{lw:.2f} w {stroke[0]:.3f} {stroke[1]:.3f} {stroke[2]:.3f} RG")
        op = "B" if (fill and stroke) else ("f" if fill else "S")
        segs = [f"{pts[0][0]:.2f} {self._y(pts[0][1]):.2f} m"]
        for px, py in pts[1:]:
            segs.append(f"{px:.2f} {self._y(py):.2f} l")
        segs.append(f"h {op}")
        self.cmds.append(" ".join(segs))

    def text(self, x: float, y: float, s: str, font: str = "F1", size: float = 10, color=(0.1, 0.1, 0.1), align: str = "left"):
        esc = _pdf_escape(s)
        mono = font in ("F4", "F5")
        est_w = len(str(s or "").encode("latin-1", errors="replace")) * size * (0.60 if mono else 0.49)
        tx = x
        if align == "center":
            tx = x - est_w / 2.0
        elif align == "right":
            tx = x - est_w
        self.cmds.append(
            f"BT /{font} {size:.2f} Tf {color[0]:.3f} {color[1]:.3f} {color[2]:.3f} rg "
            f"1 0 0 1 {tx:.2f} {self._y(y):.2f} Tm ({esc}) Tj ET"
        )

    def bytes(self) -> bytes:
        return "\n".join(self.cmds).encode("latin-1", errors="replace")


# Color palette constants
DARK_BG = (0.043, 0.031, 0.098)
DARK_BAND = (0.082, 0.055, 0.180)
CARD_DARK = (0.094, 0.071, 0.204)
CODE_BG = (0.071, 0.055, 0.133)
GOLD = (0.961, 0.757, 0.337)
CYAN = (0.220, 0.949, 0.847)
WHITE = (1.0, 1.0, 1.0)
LAVENDER = (0.83, 0.79, 0.95)
INK = (0.14, 0.11, 0.22)
SOFT_BG = (0.96, 0.95, 1.0)
SOFT_ALT = (0.925, 0.905, 0.985)
BORDER_SOFT = (0.82, 0.78, 0.92)


def _draw_emblem(c: _Canvas, cx: float, cy: float, r: float, accent):
    c.circle(cx, cy, r, fill=None, stroke=accent, lw=1.2)
    c.circle(cx, cy, r - 8, fill=None, stroke=GOLD, lw=1.6)
    c.poly([(cx, cy - r + 11), (cx + r * 0.48, cy), (cx, cy + r - 11), (cx - r * 0.48, cy)], fill=DARK_BAND, stroke=accent, lw=1.2)
    c.circle(cx, cy, 10, fill=GOLD)
    c.circle(cx, cy, 4.5, fill=CYAN)


def _draw_corners(c: _Canvas, x: float, y: float, w: float, h: float, s: float = 22):
    c.line(x, y + s, x, y, GOLD, 1.8); c.line(x, y, x + s, y, GOLD, 1.8)
    c.line(x + w - s, y, x + w, y, GOLD, 1.8); c.line(x + w, y, x + w, y + s, GOLD, 1.8)
    c.line(x, y + h - s, x, y + h, GOLD, 1.8); c.line(x, y + h, x + s, y + h, GOLD, 1.8)
    c.line(x + w - s, y + h, x + w, y + h, GOLD, 1.8); c.line(x + w, y + h - s, x + w, y + h, GOLD, 1.8)


def _draw_table(c: _Canvas, x: float, y: float, col_w: list[float], headers: list[str], rows: list[list[str]], accent) -> float:
    total_w = sum(col_w)
    hh = 20.0
    c.rect(x, y, total_w, hh, fill=DARK_BAND, stroke=accent, lw=0.7)
    cx = x
    for i, h in enumerate(headers):
        c.text(cx + 6, y + 13.5, h, "F2", 8.2, GOLD)
        cx += col_w[i]
    y += hh
    for r_idx, row in enumerate(rows):
        rh = 18.0
        c.rect(x, y, total_w, rh, fill=SOFT_BG if r_idx % 2 == 0 else SOFT_ALT, stroke=BORDER_SOFT, lw=0.5)
        rx = x
        for i, cell in enumerate(row):
            font = "F5" if i == 0 else "F1"
            max_chars = max(6, int((col_w[i] - 10) / (7.6 * (0.6 if font == "F5" else 0.5))))
            c.text(rx + 6, y + 12.2, str(cell)[:max_chars], font, 7.6, INK)
            rx += col_w[i]
        y += rh
    return y


def _compile_pdf(pages: list[_Canvas]) -> bytes:
    """Assemble standard PDF 1.4 binary with compressed content streams & Type1 fonts."""
    objs: list[bytes] = []

    def add_obj(data: bytes) -> int:
        objs.append(data)
        return len(objs)

    # 1: Catalog (placeholder), 2: Pages (placeholder)
    add_obj(b"")
    add_obj(b"")
    # 3..7: Standard Type1 Fonts
    f1 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    f2 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
    f3 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>")
    f4 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>")
    f5 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>")

    page_ids = []
    font_dict = f"<< /F1 {f1} 0 R /F2 {f2} 0 R /F3 {f3} 0 R /F4 {f4} 0 R /F5 {f5} 0 R >>".encode("ascii")

    for canvas in pages:
        raw = canvas.bytes()
        comp = zlib.compress(raw, level=6)
        content_id = add_obj(
            f"<< /Length {len(comp)} /Filter /FlateDecode >>\nstream\n".encode("ascii")
            + comp
            + b"\nendstream"
        )
        page_id = add_obj(
            (
                f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {PAGE_W:.2f} {PAGE_H:.2f}] "
                f"/Resources << /Font "
            ).encode("ascii")
            + font_dict
            + f" >> /Contents {content_id} 0 R >>".encode("ascii")
        )
        page_ids.append(page_id)

    kids = " ".join(f"{pid} 0 R" for pid in page_ids)
    objs[0] = b"<< /Type /Catalog /Pages 2 0 R >>"
    objs[1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")

    out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]
    for i, obj in enumerate(objs, start=1):
        offsets.append(len(out))
        out.extend(f"{i} 0 obj\n".encode("ascii"))
        out.extend(obj)
        out.extend(b"\nendobj\n")

    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objs) + 1}\n".encode("ascii"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("ascii"))

    out.extend(
        f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(out)


def _draw_blueprint_page(kingdom: dict, milestone: dict, accent) -> _Canvas:
    c = _Canvas()
    c.rect(0, 0, PAGE_W, 68, fill=DARK_BAND)
    c.rect(0, 68, PAGE_W, 4, fill=accent)
    c.text(MARGIN, 28, "VISUAL CONCEPT BLUEPRINT & REFERENCE MAP", "F2", 8.5, GOLD)
    c.text(MARGIN, 52, f"{kingdom['name']} - {milestone['title']}", "F2", 16, WHITE)

    y = 96.0
    kid = kingdom["id"]
    midx = milestone["index"]

    if kid == "python-village" and midx == 1:
        c.text(MARGIN, y, "1. The 5 Python Tokens (Smallest Individual Units)", "F2", 11, DARK_BAND)
        y += 12
        tokens = [
            ("Keyword", "33 reserved\nTrue/False/None"),
            ("Identifier", "Names: var,\nfunc, class"),
            ("Literal", "Constant data:\n5, 'Hi', None"),
            ("Operator", "Unary & Binary:\n+ - ~ not"),
            ("Punctuator", "Separators:\n, ; () {} []"),
        ]
        bw = (CONTENT_W - 24) / 5
        for i, (title, sub) in enumerate(tokens):
            bx = MARGIN + i * (bw + 6)
            c.rect(bx, y, bw, 56, fill=SOFT_BG, stroke=accent, lw=0.9)
            c.rect(bx, y, bw, 18, fill=accent)
            c.text(bx + bw / 2, y + 12.5, title, "F2", 8.2, WHITE, "center")
            for li, line in enumerate(sub.split("\n")):
                c.text(bx + bw / 2, y + 32 + li * 12, line, "F1", 7.3, INK, "center")
        y += 80

        c.text(MARGIN, y, "2. All 8 Escape Sequence Characters (Chapter 2)", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [75, 130, CONTENT_W - 205],
            ["Escape", "Name", "Effect / Example"],
            [
                ["\\\\", "Backslash", "Prints a single literal backslash"],
                ["\\'", "Single Quote", "Prints ' inside single-quoted string"],
                ['\\"', "Double Quote", 'Prints " inside double-quoted string'],
                ["\\a", "ASCII Bell", "Triggers system bell/alert"],
                ["\\b", "Backspace", "Moves cursor back one position"],
                ["\\f", "ASCII Formfeed", "Advances to next page/form"],
                ["\\n", "New Line", "Starts output on the next line"],
                ["\\t", "Horizontal Tab", "Inserts horizontal tab spacing"],
            ],
            accent,
        ) + 28

        c.text(MARGIN, y, "3. Interactive Mode vs Script Mode", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [115, 200, CONTENT_W - 315],
            ["Feature", "Interactive Mode (>>>)", "Script Mode (.py)"],
            [
                ["Saved to file?", "No - shell execution", "Yes - .py extension"],
                ["Prompt / Run", ">>> prompt shows ready", "IDLE: Run -> Run Module"],
                ["Best suited for", "Small code snippets", "Reusable full programs"],
                ["CLI command", "Type expression directly", 'exec(open("f.py").read())'],
            ],
            accent,
        ) + 28

        c.text(MARGIN, y, "4. Python Literals Hierarchy", "F2", 11, DARK_BAND)
        y += 12
        c.rect(MARGIN, y, CONTENT_W, 82, fill=CARD_DARK, stroke=GOLD, lw=1.0)
        c.text(PAGE_W / 2, y + 20, "LITERAL (Constant Data Values - Numeric literals are Immutable)", "F2", 9.5, GOLD, "center")
        lits = [("Numeric", "int / float / complex"), ("String", "'Aman', '12345'"), ("Boolean", "True / False"), ("Special", "None"), ("Collections", "List, Tuple, Dict")]
        lw = (CONTENT_W - 36) / 5
        for i, (lt, ld) in enumerate(lits):
            lx = MARGIN + 10 + i * (lw + 4)
            c.rect(lx, y + 32, lw, 38, fill=DARK_BAND, stroke=CYAN, lw=0.8)
            c.text(lx + lw / 2, y + 48, lt, "F2", 8.2, WHITE, "center")
            c.text(lx + lw / 2, y + 61, ld, "F1", 6.8, LAVENDER, "center")

    elif kid == "python-village" and midx == 2:
        c.text(MARGIN, y, "1. Mantissa & Exponent Form - Valid vs Invalid", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [110, 115, CONTENT_W - 225],
            ["Valid Form", "Invalid Form", "Reason Invalid"],
            [
                ["123E05", "2.3E", "No digit specified for exponent"],
                ["1.23E07", "0.24E3.2", "Exponent cannot have fractional part"],
                ["-0.123E-3", "23,455E03", "No comma allowed in numeric literal"],
                ["163.E4 / .34E-2", "4.E+2.1", "Exponent must strictly be an integer"],
            ],
            accent,
        ) + 28

        c.text(MARGIN, y, "2. Lvalue / Rvalue Evaluation Flow (Chapter 2)", "F2", 11, DARK_BAND)
        y += 12
        c.rect(MARGIN, y, CONTENT_W, 86, fill=CARD_DARK, stroke=GOLD, lw=1.0)
        steps = [
            ("STEP 1: READ RHS", "p+1, q+2, r-1", "(old: 5, 10, 7)"),
            ("STEP 2: COMPUTE", "Left to Right", "-> (6, 12, 6)"),
            ("STEP 3: ASSIGN LHS", "q=6, r=12, p=6", "print -> 6 6 12"),
        ]
        for i, (h, l1, l2) in enumerate(steps):
            bx = MARGIN + 16 + i * 168
            c.rect(bx, y + 18, 146, 52, fill=DARK_BAND, stroke=GOLD, lw=0.9)
            c.text(bx + 73, y + 34, h, "F2", 8.0, GOLD, "center")
            c.text(bx + 73, y + 48, l1, "F4", 7.8, WHITE, "center")
            c.text(bx + 73, y + 61, l2, "F4", 7.8, CYAN, "center")
            if i < 2:
                c.text(bx + 157, y + 46, "->", "F2", 12, CYAN, "center")
        y += 110

        c.text(MARGIN, y, "3. Inspection, Casting & print() Reference", "F2", 11, DARK_BAND)
        y += 10
        _draw_table(
            c, MARGIN, y, [110, 175, CONTENT_W - 285],
            ["Built-in", "Purpose", "Sample Result"],
            [
                ["type(x)", "Returns class/type of object", "type(6) -> <class 'int'>"],
                ["id(x)", "Returns memory address", "id(b) == id(5) -> True"],
                ["del x, y", "Deletes variable bindings", "Unbinds names from scope"],
                ["input()", "Reads user input (ALWAYS str)", "int(input('Num: '))"],
                ["int(2.8)", "Truncates float to integer", "2 (does NOT round)"],
                ["float('4.2')", "Converts string/int to float", "4.2"],
                ["str(3.0)", "Converts value to string", "'3.0'"],
                ["print(sep,end)", "Custom separator & ending", "10@20@30 (end=' ')"],
            ],
            accent,
        )

    elif kid == "python-village" and midx == 3:
        c.text(MARGIN, y, "1. Mutable vs Immutable Data Types (Chapter 3)", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [100, 210, CONTENT_W - 310],
            ["Category", "Same Memory Address Rule", "Examples"],
            [
                ["Mutable", "Changeable in SAME memory address", "List, Set, Dictionary"],
                ["Immutable", "Unchangeable at same address", "int, float, Boolean, str, tuple"],
            ],
            accent,
        ) + 26

        c.text(MARGIN, y, "2. Bitwise (a=10, b=4) & Short-Circuit Logical Table", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [108, 175, CONTENT_W - 283],
            ["Operator", "Meaning / Rule", "Example Output"],
            [
                ["a & b / a | b", "Bitwise AND / OR", "0 / 14"],
                ["~a / a ^ b", "Bitwise NOT / XOR", "-11 / 14"],
                ["a >> 2 / a << 2", "Right / Left shift by 2 bits", "2 / 40"],
                ["X and Y", "Falsy X -> X, else Y", "0 and 6 -> 0 | 'a' and 'n' -> 'n'"],
                ["X or Y", "Truthy X -> X, else Y", "0 or 6 -> 6 | 'a' or 'n' -> 'a'"],
                ["is / is not", "Memory identity test", "[1,2] is [1,2] -> False"],
                ["in / not in", "Sequence / dict KEY test", "3 in {3:'a'} -> True"],
            ],
            accent,
        ) + 26

        c.text(MARGIN, y, "3. Operator Precedence Ladder (Highest -> Lowest)", "F2", 11, DARK_BAND)
        y += 10
        _draw_table(
            c, MARGIN, y, [120, 275, CONTENT_W - 395],
            ["Operators", "Description", "Associativity"],
            [
                ["( ), { }", "Parentheses grouping", "Left to Right"],
                ["f(), x[a:b], x[i]", "Call, Slicing, Subscription", "Left to Right"],
                ["**", "Exponentiation", "RIGHT TO LEFT"],
                ["~x, +x, -x", "Bitwise NOT, Unary +/-", "Left to Right"],
                ["*, /, //, %", "Product, Division, Floor, Mod", "Left to Right"],
                ["+, -", "Addition, Subtraction", "Left to Right"],
                ["<<, >>, &, ^, |", "Bitwise shifts & ops", "Left to Right"],
                ["<=, <, >, >=, ==, !=", "Comparisons & equality", "Left to Right"],
                ["is, in", "Identity & Membership", "-"],
                ["not -> and -> or", "Boolean NOT, AND, OR", "Left to Right"],
            ],
            accent,
        )

    elif kid == "list-kingdom" and midx == 1:
        c.text(MARGIN, y, "1. Data Structure Separators (Slide 3)", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [120, 100, CONTENT_W - 220],
            ["Data Structure", "Separator", "Core Trait"],
            [
                ["List", "[   ]", "Ordered, Mutable, Heterogeneous, Indexed"],
                ["Tuple", "(   )", "Ordered, Immutable sequence"],
                ["Set", "{   }", "Unordered unique elements"],
                ["Dictionary", "{ : }", "Key : Value mapping"],
            ],
            accent,
        ) + 28

        c.text(MARGIN, y, "2. Positive & Negative Indexing Memory Diagram (Figs 8.1 & 8.2)", "F2", 11, DARK_BAND)
        y += 16
        vals = ["10", "20", "30", "40", "50", "60"]
        pos = ["0", "1", "2", "3", "4", "5"]
        neg = ["-6", "-5", "-4", "-3", "-2", "-1"]
        cw = 74.0
        sx = MARGIN + 48.0
        c.text(MARGIN, y + 10, "Pos +", "F2", 9, (0.06, 0.46, 0.43))
        for i, p in enumerate(pos):
            c.text(sx + i * cw + cw / 2, y + 10, p, "F2", 9.5, (0.06, 0.46, 0.43), "center")
        y += 16
        for i, v in enumerate(vals):
            c.rect(sx + i * cw, y, cw, 38, fill=CARD_DARK, stroke=accent, lw=1.3)
            c.text(sx + i * cw + cw / 2, y + 23.5, v, "F5", 13, GOLD, "center")
        y += 42
        c.text(MARGIN, y + 12, "Neg -", "F2", 9, (0.75, 0.07, 0.24))
        for i, n in enumerate(neg):
            c.text(sx + i * cw + cw / 2, y + 12, n, "F2", 9.5, (0.75, 0.07, 0.24), "center")
        y += 38

        c.text(MARGIN, y, "3. List Slicing & Operator Quick Card (Slides 14-22)", "F2", 11, DARK_BAND)
        y += 10
        _draw_table(
            c, MARGIN, y, [120, 145, CONTENT_W - 265],
            ["Expression", "Action", "Result"],
            [
                ["num[2:6]", "Slice indices 2..5", "[12, 48, 29, 38]"],
                ["num[2:] / num[:5]", "To end / From start", "Stops cleanly at bounds"],
                ["MyList1[0:6:2]", "Step size 2", "Every 2nd element"],
                ["MyList1[::-1]", "Full reverse copy", "[4, 3, 2, 1]"],
                ["MyList1[-1:0:-1]", "Reverse excl. index 0", "[4, 3, 2]"],
                ["+ / +=", "Concatenate / In-place", "[1,2]+[3,4] -> [1,2,3,4]"],
                ["*", "Replication", "['A']*3 -> ['A','A','A']"],
                ["in / not in", "Case-sensitive search", "'O' in metals -> True"],
            ],
            accent,
        )

    elif kid == "list-kingdom" and midx == 2:
        c.text(MARGIN, y, "1. Built-in List Functions (Slide 32)", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [108, 190, CONTENT_W - 298],
            ["Function", "Purpose", "On [7,2,5,8,6,4,3]"],
            [
                ["len(num)", "Count total elements", "7"],
                ["max(num)", "Highest value item", "8"],
                ["min(num)", "Lowest value item", "2"],
                ["sum(num)", "Sum numeric items", "35"],
                ["sorted(num)", "Return NEW sorted list", "[2,3,4,5,6,7,8]"],
                ["list(x)", "Convert iterable to list", "list('Python')"],
                ["any() / all()", "Truthy tests", "True if any / all truthy"],
            ],
            accent,
        ) + 24

        c.text(MARGIN, y, "2. All 9 Built-in List Methods (Slide 35)", "F2", 11, DARK_BAND)
        y += 10
        y = _draw_table(
            c, MARGIN, y, [110, 215, CONTENT_W - 325],
            ["Method", "Action", "Returns"],
            [
                ["append(x)", "Add single item at end", "None (in place)"],
                ["insert(i, x)", "Insert item at index i", "None (in place)"],
                ["remove(val)", "Remove FIRST match", "None (ValueError if absent)"],
                ["pop([i])", "Remove item (default last)", "Removed element"],
                ["clear()", "Remove all items -> []", "None (in place)"],
                ["index(val)", "First position of val", "Integer index"],
                ["count(val)", "Count occurrences", "Integer count (0 if absent)"],
                ["sort()", "Sort ascending in place", "None (in place)"],
                ["reverse()", "Mirror order in place", "None (in place)"],
            ],
            accent,
        ) + 24

        c.text(MARGIN, y, "3. The 8 Ways to Clone or Copy a List (Slide 24)", "F2", 11, DARK_BAND)
        y += 12
        c.rect(MARGIN, y, CONTENT_W, 56, fill=SOFT_BG, stroke=accent, lw=0.9)
        ways = ["1. Slicing [:]", "2. extend()", "3. Assignment = (alias)", "4. Shallow Copy",
                "5. List Comprehension", "6. append() loop", "7. copy() method", "8. Deep Copy"]
        for i, wtxt in enumerate(ways):
            col = i % 4
            row = i // 4
            c.text(MARGIN + 12 + col * 126, y + 22 + row * 20, wtxt, "F2", 8.0, DARK_BAND)

    else:
        c.text(MARGIN, y, "Milestone Roadmap & Key Concepts Overview", "F2", 11, DARK_BAND)
        y += 10
        rows = [[f"Lv {l['number']}", l["title"], l["difficulty"]] for l in milestone["levels"]]
        y = _draw_table(c, MARGIN, y, [60, CONTENT_W - 150, 90], ["Level", "Core Concept", "Difficulty"], rows, accent) + 24
        c.rect(MARGIN, y, CONTENT_W, 64, fill=CARD_DARK, stroke=GOLD, lw=0.9)
        c.text(MARGIN + 16, y + 22, "STUDY STRATEGY FOR THIS TOME", "F2", 9.5, GOLD)
        for li, line in enumerate(_wrap("Trace every code example line-by-line, predict the output BEFORE checking it, and experiment live inside the Arcane Coding Arena!", CONTENT_W - 32, 8.6)):
            c.text(MARGIN + 16, y + 38 + li * 12, line, "F1", 8.6, LAVENDER)

    return c


def generate_milestone_pdf_bytes(kingdom: dict, milestone: dict, player_name: str, rank_title: str, completed_at: str) -> bytes:
    accent = _hex_rgb(kingdom.get("accent", "#7c3aed"))
    pages: list[_Canvas] = []

    # ---- PAGE 1: ORNATE RPG COVER PAGE ----
    cover = _Canvas()
    cover.rect(0, 0, PAGE_W, PAGE_H, fill=DARK_BG)
    cover.rect(0, 108, PAGE_W, 260, fill=DARK_BAND)
    cover.rect(0, 0, PAGE_W, 14, fill=accent)
    cover.rect(0, PAGE_H - 14, PAGE_W, 14, fill=accent)
    cover.rect(32, 36, PAGE_W - 64, PAGE_H - 72, stroke=GOLD, lw=1.6)
    cover.rect(39, 43, PAGE_W - 78, PAGE_H - 86, stroke=accent, lw=0.8)
    _draw_corners(cover, 32, 36, PAGE_W - 64, PAGE_H - 72)
    _draw_emblem(cover, PAGE_W / 2, 165, 44, accent)

    cover.text(PAGE_W / 2, 240, "PYTHON QUEST  *  ROYAL ARCHIVE OF KNOWLEDGE", "F2", 10.5, GOLD, "center")
    cover.text(PAGE_W / 2, 286, kingdom["name"].upper(), "F2", 31, WHITE, "center")
    cover.text(PAGE_W / 2, 318, milestone["title"].upper(), "F2", 15, accent, "center")
    cover.text(PAGE_W / 2, 344, kingdom.get("subtitle", f"Revision Tome - Levels {milestone['startLevel']}-{milestone['endLevel']}"), "F3", 10.5, LAVENDER, "center")

    # Verified Mastery Plaque
    cover.rect(82, 404, PAGE_W - 164, 102, fill=CARD_DARK, stroke=GOLD, lw=1.5)
    cover.text(PAGE_W / 2, 432, "*  EXAMINATION MASTERY VERIFIED - 10 / 10  *", "F2", 10.5, CYAN, "center")
    cover.text(PAGE_W / 2, 460, f"Awarded to: {player_name}   *   Title: {rank_title}", "F2", 11, WHITE, "center")
    cover.text(PAGE_W / 2, 484, f"Date Earned: {completed_at}   *   Generated by Python 3 Backend", "F1", 8.8, LAVENDER, "center")

    # Stats Row
    ex_count = sum(len(l.get("scroll", {}).get("examples", [])) for l in milestone["levels"])
    stats = [
        (str(len(milestone["levels"])), "CHAPTERS"),
        (str(ex_count), "EXAMPLES"),
        (str(len(milestone.get("examQuestions", []))), "EXAM Qs"),
        ("100%", "SCORE"),
    ]
    sw = (PAGE_W - 164) / 4
    for i, (num, lbl) in enumerate(stats):
        sx = 82 + i * sw
        cover.rect(sx + 4, 526, sw - 8, 52, fill=DARK_BAND, stroke=accent, lw=0.8)
        cover.text(sx + sw / 2, 551, num, "F2", 15, GOLD, "center")
        cover.text(sx + sw / 2, 567, lbl, "F2", 7.2, LAVENDER, "center")

    # 2-Column Chapter Index
    cover.text(PAGE_W / 2, 616, "CHAPTERS INCLUDED IN THIS TOME", "F2", 10.5, GOLD, "center")
    half = (len(milestone["levels"]) + 1) // 2
    for i, lvl in enumerate(milestone["levels"]):
        col = 0 if i < half else 1
        row = i if col == 0 else i - half
        tx = 64 if col == 0 else PAGE_W / 2 + 12
        ty = 644 + row * 20
        title_line = f"Lv {lvl['number']}: {lvl['title']}"[:38]
        cover.text(tx, ty, title_line, "F1", 8.6, LAVENDER)

    pages.append(cover)

    # ---- PAGE 2: VISUAL BLUEPRINT ----
    pages.append(_draw_blueprint_page(kingdom, milestone, accent))

    # ---- PAGES 3+: RICH ILLUSTRATED CHAPTERS ----
    c = _Canvas()
    pages.append(c)
    y = 48.0

    def ensure(needed: float):
        nonlocal c, y
        if y + needed > PAGE_H - 56:
            c = _Canvas()
            pages.append(c)
            y = 48.0

    for idx, lvl in enumerate(milestone["levels"]):
        if idx > 0:
            ensure(155)

        # Level Header Bar
        c.rect(MARGIN, y, CONTENT_W, 34, fill=DARK_BAND)
        c.rect(MARGIN, y, 64, 34, fill=accent)
        c.text(MARGIN + 32, y + 21.5, f"LV {lvl['number']}", "F2", 10.5, DARK_BG, "center")
        c.text(MARGIN + 76, y + 21.5, lvl["title"][:44], "F2", 11.5, WHITE)
        xp_total = int(lvl.get("xp", 50)) + len(lvl.get("questions", [])) * 25
        c.text(PAGE_W - MARGIN - 10, y + 20.5, f"{lvl['difficulty'].upper()}  *  +{xp_total} XP", "F2", 7.6, GOLD, "right")
        y += 42

        # Objective box
        obj_lines = _wrap(lvl["objective"], CONTENT_W - 72, 8.8)
        oh = len(obj_lines) * 12 + 14
        ensure(oh + 8)
        c.rect(MARGIN, y, CONTENT_W, oh, fill=SOFT_ALT, stroke=accent, lw=0.7)
        c.text(MARGIN + 10, y + 14, "OBJECTIVE", "F2", 7.4, (0.31, 0.16, 0.62))
        for li, line in enumerate(obj_lines):
            c.text(MARGIN + 62, y + 14 + li * 12, line, "F3", 8.8, INK)
        y += oh + 10

        scroll = lvl.get("scroll", {})
        for sec in scroll.get("sections", []):
            ensure(26)
            if sec.get("heading"):
                c.text(MARGIN, y + 10, sec["heading"], "F2", 9.4, DARK_BAND)
                y += 15
            for line in _wrap(sec.get("body", ""), CONTENT_W, 8.8):
                ensure(13)
                c.text(MARGIN, y + 9, line, "F1", 8.8, INK)
                y += 12.2
            y += 5

        if scroll.get("syntax"):
            syn_lines = _wrap(scroll["syntax"], CONTENT_W - 28, 8.2, mono=True)
            bh = len(syn_lines) * 11.5 + 24
            ensure(bh + 8)
            c.rect(MARGIN, y, CONTENT_W, bh, fill=SOFT_BG, stroke=(0.49, 0.23, 0.93), lw=0.8)
            c.rect(MARGIN, y, 5, bh, fill=(0.49, 0.23, 0.93))
            c.text(MARGIN + 14, y + 13, "SYNTAX BLUEPRINT", "F2", 7.4, (0.43, 0.16, 0.85))
            for li, line in enumerate(syn_lines):
                c.text(MARGIN + 14, y + 26 + li * 11.5, line, "F4", 8.2, DARK_BAND)
            y += bh + 9

        for ex in scroll.get("examples", []):
            code_lines = str(ex.get("code", "")).split("\n")
            out_lines = str(ex.get("output", "")).split("\n") if ex.get("output") else []
            bh = 24 + len(code_lines) * 11.5 + (18 + len(out_lines) * 11 if out_lines else 0) + 8
            ensure(bh + 8)
            c.rect(MARGIN, y, CONTENT_W, bh, fill=CODE_BG)
            c.circle(MARGIN + 12, y + 11, 3, fill=(0.98, 0.44, 0.52))
            c.circle(MARGIN + 22, y + 11, 3, fill=GOLD)
            c.circle(MARGIN + 32, y + 11, 3, fill=CYAN)
            c.text(MARGIN + 44, y + 14, ex.get("title", "CODE EXAMPLE"), "F2", 7.6, GOLD)
            cy = y + 28
            for li, cl in enumerate(code_lines, start=1):
                c.text(MARGIN + 10, cy, f"{li:2d}", "F4", 7.4, (0.52, 0.46, 0.66))
                c.text(MARGIN + 28, cy, cl[:78], "F4", 8.1, (0.93, 0.91, 1.0))
                cy += 11.5
            if out_lines:
                c.line(MARGIN + 10, cy - 4, PAGE_W - MARGIN - 10, cy - 4, (0.30, 0.25, 0.45), 0.5)
                c.text(MARGIN + 12, cy + 8, "OUTPUT:", "F2", 7.2, CYAN)
                for li, ol in enumerate(out_lines):
                    c.text(MARGIN + 52, cy + 8 + li * 11, ol[:72], "F4", 7.9, (0.60, 0.96, 0.89))
            y += bh + 9

        # Callouts
        for label, key, bg, brd, fg in [
            ("Common Mistake", "pitfall", (1.0, 0.945, 0.95), (0.88, 0.11, 0.28), (0.53, 0.07, 0.21)),
            ("Pro Tip", "proTip", (1.0, 0.984, 0.92), (0.85, 0.47, 0.02), (0.47, 0.21, 0.06)),
            ("Real-World Use", "realWorld", (0.94, 0.992, 0.98), (0.05, 0.58, 0.53), (0.07, 0.37, 0.35)),
        ]:
            val = scroll.get(key)
            if val:
                lines = _wrap(f"{label}: {val}", CONTENT_W - 22, 8.2)
                ch = len(lines) * 11.4 + 12
                ensure(ch + 6)
                c.rect(MARGIN, y, CONTENT_W, ch, fill=bg, stroke=brd, lw=0.6)
                for li, line in enumerate(lines):
                    c.text(MARGIN + 10, y + 13 + li * 11.4, line, "F1", 8.2, fg)
                y += ch + 6

        if scroll.get("takeaways"):
            ensure(32)
            c.text(MARGIN, y + 10, "KEY REVISION TAKEAWAYS", "F2", 8.0, (0.06, 0.46, 0.43))
            y += 16
            for t in scroll["takeaways"]:
                for line in _wrap(f"[OK] {t}", CONTENT_W - 14, 8.2):
                    ensure(12)
                    c.text(MARGIN + 6, y + 8, line, "F1", 8.2, INK)
                    y += 11.2
            y += 12

        if idx < len(milestone["levels"]) - 1:
            ensure(18)
            c.line(MARGIN + 40, y, PAGE_W - MARGIN - 40, y, BORDER_SOFT, 0.7)
            y += 14

    # ---- RAPID REVISION CHEAT SHEET + ANNOTATED EXAM ----
    c = _Canvas()
    pages.append(c)
    c.rect(0, 0, PAGE_W, 54, fill=DARK_BAND)
    c.rect(0, 54, PAGE_W, 3.5, fill=GOLD)
    c.text(MARGIN, 35, "ONE-PAGE RAPID REVISION CHEAT SHEET", "F2", 13.5, GOLD)
    rows = [
        [f"Lv {l['number']}", l["title"], (l.get("scroll", {}).get("takeaways") or [l["objective"]])[0]]
        for l in milestone["levels"]
    ]
    y = _draw_table(c, MARGIN, 74, [42, 165, CONTENT_W - 207], ["Lv", "Topic", "Golden Rule"], rows, accent) + 28

    if y > PAGE_H - 180:
        c = _Canvas()
        pages.append(c)
        y = 48.0

    c.rect(MARGIN, y, CONTENT_W, 30, fill=DARK_BAND)
    c.text(MARGIN + 12, y + 19.5, "MILESTONE PRACTICE EXAM & ANNOTATED ANSWER KEY", "F2", 10.5, GOLD)
    y += 42

    for idx, q in enumerate(milestone.get("examQuestions", []), start=1):
        qlines = _wrap(f"Q{idx}. {q['question']}", CONTENT_W - 22, 8.6)
        letter = ["A", "B", "C", "D"][q["correctIndex"]]
        elines = _wrap(f"Answer {letter}: {q['explanation']}", CONTENT_W - 24, 8.0)
        est_h = 12 + len(qlines) * 11.4 + len(q["options"]) * 10.6 + len(elines) * 10.6 + 10
        ensure(est_h + 8)
        c.rect(MARGIN, y, CONTENT_W, est_h, fill=SOFT_BG, stroke=BORDER_SOFT, lw=0.6)
        qy = y + 14
        for ql in qlines:
            c.text(MARGIN + 10, qy, ql, "F2", 8.6, DARK_BAND)
            qy += 11.4
        qy += 2
        for oi, opt in enumerate(q["options"]):
            ol = f"{['A','B','C','D'][oi]}) {opt}"[:86]
            c.text(MARGIN + 14, qy, ol, "F1", 8.0, INK)
            qy += 10.6
        qy += 2
        for el in elines:
            c.text(MARGIN + 12, qy, el, "F2", 8.0, (0.06, 0.46, 0.43))
            qy += 10.6
        y += est_h + 9

    # ---- FINAL PAGE: ROYAL MASTERY CERTIFICATE ----
    cert = _Canvas()
    cert.rect(0, 0, PAGE_W, PAGE_H, fill=DARK_BG)
    cert.rect(40, 118, PAGE_W - 80, PAGE_H - 236, stroke=GOLD, lw=2.6)
    cert.rect(50, 128, PAGE_W - 100, PAGE_H - 256, stroke=accent, lw=1.0)
    _draw_corners(cert, 40, 118, PAGE_W - 80, PAGE_H - 236, 28)
    _draw_emblem(cert, PAGE_W / 2, 222, 40, accent)

    cert.text(PAGE_W / 2, 306, "CERTIFICATE OF MASTERY", "F2", 12, GOLD, "center")
    cert.text(PAGE_W / 2, 358, player_name, "F2", 26, WHITE, "center")
    cert.text(PAGE_W / 2, 382, f"({rank_title})", "F1", 12, LAVENDER, "center")
    cert.text(PAGE_W / 2, 426, "has successfully studied every Knowledge Scroll and scored a flawless", "F1", 11, LAVENDER, "center")
    cert.text(PAGE_W / 2, 466, "10 / 10", "F2", 24, CYAN, "center")
    cert.text(PAGE_W / 2, 502, f"in {kingdom['name']} - {milestone['title']}", "F2", 12, WHITE, "center")
    cert.line(150, 594, PAGE_W - 150, 594, GOLD, 1.2)
    cert.text(PAGE_W / 2, 616, "The Royal Academy of Pythoria  *  Python Quest", "F3", 10.5, GOLD, "center")
    cert.text(PAGE_W / 2, 638, f"Issued: {completed_at}  *  Rendered in Pure Python 3", "F1", 8.8, LAVENDER, "center")
    pages.append(cert)

    # Running footers on interior pages (skip Cover & Certificate)
    interior_count = len(pages) - 2
    for idx in range(1, len(pages) - 1):
        pc = pages[idx]
        pc.line(MARGIN, PAGE_H - 38, PAGE_W - MARGIN, PAGE_H - 38, BORDER_SOFT, 0.6)
        pc.text(MARGIN, PAGE_H - 24, "PYTHON QUEST * ROYAL ACADEMY", "F2", 7.6, accent)
        pc.text(PAGE_W / 2, PAGE_H - 24, f"{kingdom['name']}  -  {milestone['title']}", "F1", 7.6, (0.43, 0.39, 0.51), "center")
        pc.text(PAGE_W - MARGIN, PAGE_H - 24, f"Page {idx} of {interior_count}", "F1", 7.6, (0.43, 0.39, 0.51), "right")

    return _compile_pdf(pages)
