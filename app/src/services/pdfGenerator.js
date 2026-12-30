// Creative, Illustrated & Highly Informative Client-Side PDF Tome Generator (jsPDF)
// Produces rich Python Quest study guides with vector heraldry, concept mind-maps,
// memory diagrams, escape/operator/method tables, line-numbered code blocks,
// pro tips, real-world uses, cheat sheet, annotated exam key, and a Mastery Certificate!

import { jsPDF } from 'jspdf';

function hexToRgb(hex) {
  const clean = (hex || '#7c3aed').replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function drawArcaneEmblem(doc, cx, cy, r, accent) {
  const [ar, ag, ab] = accent;
  // Outer dotted-look halo ring
  doc.setDrawColor(ar, ag, ab);
  doc.setLineWidth(0.5);
  doc.circle(cx, cy, r, 'S');
  doc.setDrawColor(245, 193, 86);
  doc.setLineWidth(0.9);
  doc.circle(cx, cy, r - 3.5, 'S');
  // Diamond star inside
  doc.setFillColor(28, 19, 58);
  doc.triangle(cx, cy - r + 5, cx - r * 0.55, cy, cx + r * 0.55, cy, 'FD');
  doc.triangle(cx, cy + r - 5, cx - r * 0.55, cy, cx + r * 0.55, cy, 'FD');
  doc.setFillColor(245, 193, 86);
  doc.circle(cx, cy, 4.2, 'F');
  doc.setFillColor(56, 242, 216);
  doc.circle(cx, cy, 1.9, 'F');
}

function drawCornerFlourishes(doc, x, y, w, h) {
  doc.setDrawColor(245, 193, 86);
  doc.setLineWidth(0.9);
  const s = 8;
  // TL
  doc.line(x, y + s, x, y); doc.line(x, y, x + s, y);
  // TR
  doc.line(x + w - s, y, x + w, y); doc.line(x + w, y, x + w, y + s);
  // BL
  doc.line(x, y + h - s, x, y + h); doc.line(x, y + h, x + s, y + h);
  // BR
  doc.line(x + w - s, y + h, x + w, y + h); doc.line(x + w, y + h - s, x + w, y + h);
}

function drawMiniTable(doc, startX, startY, colWidths, headers, rows, accent) {
  const [ar, ag, ab] = accent;
  const totalW = colWidths.reduce((a, b) => a + b, 0);
  let y = startY;
  // Header row
  doc.setFillColor(26, 18, 52);
  doc.rect(startX, y, totalW, 7.2, 'F');
  doc.setDrawColor(ar, ag, ab);
  doc.setLineWidth(0.3);
  doc.rect(startX, y, totalW, 7.2, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(245, 193, 86);
  let cx = startX;
  headers.forEach((h, i) => {
    doc.text(String(h), cx + 2.5, y + 4.9);
    cx += colWidths[i];
  });
  y += 7.2;

  // Data rows
  rows.forEach((row, rIdx) => {
    doc.setFillColor(rIdx % 2 === 0 ? 248 : 239, rIdx % 2 === 0 ? 246 : 234, rIdx % 2 === 0 ? 255 : 252);
    doc.rect(startX, y, totalW, 6.4, 'F');
    doc.setDrawColor(218, 208, 240);
    doc.rect(startX, y, totalW, 6.4, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(35, 26, 56);
    let rx = startX;
    row.forEach((cell, i) => {
      if (i === 0) doc.setFont('courier', 'bold');
      else doc.setFont('helvetica', 'normal');
      const txt = doc.splitTextToSize(String(cell), colWidths[i] - 4)[0] || '';
      doc.text(txt, rx + 2.5, y + 4.4);
      rx += colWidths[i];
    });
    y += 6.4;
  });
  return y;
}

function drawBlueprintPage(doc, kingdom, milestone, accent) {
  const W = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxW = W - margin * 2;
  const [ar, ag, ab] = accent;

  doc.addPage();
  // Header ribbon
  doc.setFillColor(18, 12, 40);
  doc.rect(0, 0, W, 24, 'F');
  doc.setFillColor(ar, ag, ab);
  doc.rect(0, 24, W, 1.8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(245, 193, 86);
  doc.text('VISUAL CONCEPT BLUEPRINT & REFERENCE MAP', margin, 10);
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(`${kingdom.name} — ${milestone.title}`, margin, 18.5);

  let y = 34;

  // Kingdom & Milestone-specific rich visual diagrams!
  if (kingdom.id === 'python-village' && milestone.index === 1) {
    // 5 Tokens Diagram
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('1. The 5 Python Tokens (Smallest Units of a Program)', margin, y); y += 5;
    const tokens = [
      ['Keyword', '33 reserved\nTrue/False/None'],
      ['Identifier', 'Names: var,\nfunc, class'],
      ['Literal', 'Constant values:\n5, "Hi", None'],
      ['Operator', 'Unary & Binary:\n+ - ~ not'],
      ['Punctuator', 'Separators:\n, ; () {} []'],
    ];
    const bw = (maxW - 8) / 5;
    tokens.forEach(([t, sub], i) => {
      const bx = margin + i * (bw + 2);
      doc.setFillColor(240, 235, 255);
      doc.setDrawColor(ar, ag, ab);
      doc.roundedRect(bx, y, bw, 20, 2, 2, 'FD');
      doc.setFillColor(ar, ag, ab);
      doc.roundedRect(bx, y, bw, 6.2, 1.5, 1.5, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(255, 255, 255);
      doc.text(t, bx + bw / 2, y + 4.3, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(45, 32, 72);
      doc.text(sub.split('\n'), bx + bw / 2, y + 11.2, { align: 'center' });
    });
    y += 28;

    // 8 Escape Sequences Table
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('2. All 8 Escape Sequence Characters (Chapter 2)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [30, 55, 95],
      ['Escape', 'Name', 'Effect / Example'],
      [
        ['\\\\', 'Backslash', 'Prints a single literal backslash (\\)'],
        ["\\'", 'Single Quote', "Allows ' inside single-quoted strings"],
        ['\\"', 'Double Quote', 'Allows " inside double-quoted strings'],
        ['\\a', 'ASCII Bell', 'Triggers system alert / bell sound'],
        ['\\b', 'Backspace', 'Moves cursor one character back'],
        ['\\f', 'ASCII Formfeed', 'Advances output to next form page'],
        ['\\n', 'New Line', 'Moves output to the start of next line'],
        ['\\t', 'Horizontal Tab', 'Inserts a horizontal tab space'],
      ],
      accent
    );
    y += 10;

    // Two Execution Modes Box Comparison
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('3. Interactive Mode vs Script Mode', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [42, 69, 69],
      ['Feature', 'Interactive Mode (>>>)', 'Script Mode (.py)'],
      [
        ['File saved?', 'No — immediate shell commands', 'Yes — stored in .py file'],
        ['Prompt / Run', '>>> prompt shows ready state', 'IDLE: Run -> Run Module'],
        ['Best for', 'Small snippets & quick testing', 'Complete reusable programs'],
        ['Cmd line run', 'Direct expression typing', 'exec(open("file.py").read())'],
      ],
      accent
    );
    y += 10;

    // Literal Tree Box
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('4. Python Literals Hierarchy', margin, y); y += 5;
    doc.setFillColor(24, 17, 50);
    doc.roundedRect(margin, y, maxW, 28, 3, 3, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.8); doc.setTextColor(245, 193, 86);
    doc.text('LITERAL (Immutable Constant Values)', W / 2, y + 6.5, { align: 'center' });
    const lits = ['Numeric\n(int, float, complex)', 'String\n("Aman", \'123\')', 'Boolean\n(True, False)', 'Special\n(None)', 'Collections\n(List, Tuple, Dict)'];
    const lw = (maxW - 14) / 5;
    lits.forEach((txt, i) => {
      const lx = margin + 3 + i * (lw + 2);
      doc.setFillColor(42, 30, 82);
      doc.setDrawColor(56, 242, 216);
      doc.roundedRect(lx, y + 10.5, lw, 14, 1.5, 1.5, 'FD');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6.9); doc.setTextColor(235, 245, 255);
      doc.text(txt.split('\n'), lx + lw / 2, y + 16, { align: 'center' });
    });
  } else if (kingdom.id === 'python-village' && milestone.index === 2) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('1. Mantissa & Exponent Form — Valid vs Invalid', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [42, 52, 86],
      ['Valid Form', 'Invalid Form', 'Why Invalid?'],
      [
        ['123E05', '2.3E', 'No digit specified for exponent'],
        ['1.23E07', '0.24E3.2', 'Exponent cannot have fractional part'],
        ['-0.123E-3', '23,455E03', 'No comma allowed in numeric literal'],
        ['163.E4 / .34E-2', '4.E+2.1', 'Exponent must strictly be an integer'],
      ],
      accent
    );
    y += 10;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('2. Lvalue / Rvalue Evaluation Flow Diagram', margin, y); y += 5;
    doc.setFillColor(24, 17, 50);
    doc.roundedRect(margin, y, maxW, 30, 3, 3, 'F');
    const boxes = [
      ['STEP 1: READ RHS', 'p+1, q+2, r-1\n(old: 5, 10, 7)'],
      ['STEP 2: COMPUTE', 'Left-to-Right\n-> (6, 12, 6)'],
      ['STEP 3: ASSIGN LHS', 'q=6, r=12, p=6\nprint(p,q,r) -> 6 6 12'],
    ];
    boxes.forEach(([h, b], i) => {
      const bx = margin + 6 + i * 58;
      doc.setFillColor(46, 32, 88);
      doc.setDrawColor(245, 193, 86);
      doc.roundedRect(bx, y + 6, 51, 18, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.2); doc.setTextColor(245, 193, 86);
      doc.text(h, bx + 25.5, y + 11.2, { align: 'center' });
      doc.setFont('courier', 'normal'); doc.setFontSize(6.6); doc.setTextColor(235, 248, 255);
      doc.text(b.split('\n'), bx + 25.5, y + 16.5, { align: 'center' });
      if (i < 2) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(56, 242, 216);
        doc.text('->', bx + 54.5, y + 16.5, { align: 'center' });
      }
    });
    y += 38;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('3. Essential Built-ins & Type Casting Functions', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [38, 60, 82],
      ['Function', 'Purpose', 'Example Output'],
      [
        ['type(x)', 'Returns data type class', "type(6) -> <class 'int'>"],
        ['id(x)', 'Returns object memory address', 'id(b) == id(5) -> True'],
        ['del x, y', 'Deletes variable bindings', 'Removes names from memory'],
        ['input()', 'Reads user input (ALWAYS str)', 'x = int(input("Num: "))'],
        ['int(2.8)', 'Truncates toward zero', '2 (NOT 3)'],
        ['float("4.2")', 'Converts to decimal float', '4.2'],
        ['str(3.0)', 'Converts value to string', "'3.0'"],
        ['print(sep,end)', 'Custom separator & ending', 'print(1,2,sep="@",end=" ") -> 1@2 '],
      ],
      accent
    );
  } else if (kingdom.id === 'python-village' && milestone.index === 3) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('1. Mutable vs Immutable Data Types (Chapter 3)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [38, 70, 72],
      ['Category', 'Memory Address Rule', 'Examples'],
      [
        ['Mutable', 'Changeable at SAME memory address', 'List, Set, Dictionary'],
        ['Immutable', 'Unchangeable at same address', 'int, float, Boolean, str, tuple'],
      ],
      accent
    );
    y += 9;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('2. Quick Operator Reference (Bitwise a=10, b=4 & Logical)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [36, 62, 82],
      ['Operator', 'Rule / Meaning', 'Sample Output'],
      [
        ['a & b / a | b', 'Bitwise AND / OR', '0 / 14'],
        ['~a / a ^ b', 'Bitwise NOT / XOR', '-11 / 14'],
        ['a >> 2 / a << 2', 'Right / Left shift by 2 bits', '2 / 40'],
        ['X and Y', 'Falsy X -> X, else Y', "0 and 6 -> 0 | 'a' and 'n' -> 'n'"],
        ['X or Y', 'Truthy X -> X, else Y', "0 or 6 -> 6 | 'a' or 'n' -> 'a'"],
        ['is / is not', 'Compares memory identity', '[1,2] is [1,2] -> False'],
        ['in / not in', 'Tests sequence / dict KEYS', "3 in {3:'a'} -> True | 'a' in {3:'a'} -> False"],
      ],
      accent
    );
    y += 9;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('3. Operator Precedence Ladder (Highest -> Lowest)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [44, 96, 40],
      ['Operators', 'Description', 'Associativity'],
      [
        ['( ), { }', 'Parentheses grouping', 'Left to Right'],
        ['f(), x[a:b], x[i]', 'Call, Slicing, Subscription', 'Left to Right'],
        ['**', 'Exponentiation', 'RIGHT TO LEFT!'],
        ['~x, +x, -x', 'Bitwise NOT, Unary plus/minus', 'Left to Right'],
        ['*, /, //, %', 'Multiply, Division, Floor, Mod', 'Left to Right'],
        ['+, -', 'Addition, Subtraction', 'Left to Right'],
        ['<<, >>, &, ^, |', 'Bitwise shifts & logical bits', 'Left to Right'],
        ['<, <=, >, >=, ==, !=', 'Comparisons & equality', 'Left to Right'],
        ['is, in', 'Identity & Membership', '—'],
        ['not -> and -> or', 'Boolean NOT, AND, OR', 'Left to Right'],
      ],
      accent
    );
  } else if (kingdom.id === 'list-kingdom' && milestone.index === 1) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('1. Data Structure Separators (Slide 3)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [45, 45, 90],
      ['Data Structure', 'Separator', 'Core Note'],
      [
        ['List', '[   ]', 'Ordered, Mutable, Heterogeneous, Indexed'],
        ['Tuple', '(   )', 'Ordered, Immutable sequence'],
        ['Set', '{   }', 'Unordered unique elements'],
        ['Dictionary', '{ : }', 'Key : Value mapping'],
      ],
      accent
    );
    y += 10;

    // Visual Memory Diagram for List1 = [10,20,30,40,50,60]
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('2. Positive & Negative Indexing Memory Diagram (Figures 8.1 & 8.2)', margin, y); y += 5;
    const vals = ['10', '20', '30', '40', '50', '60'];
    const pos = ['0', '1', '2', '3', '4', '5'];
    const neg = ['-6', '-5', '-4', '-3', '-2', '-1'];
    const cw = 26;
    const sx = margin + 12;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(20, 120, 108);
    doc.text('Pos +', margin, y + 4.5);
    vals.forEach((_, i) => {
      doc.text(pos[i], sx + i * cw + cw / 2, y + 4.5, { align: 'center' });
    });
    y += 7;

    vals.forEach((v, i) => {
      doc.setFillColor(24, 17, 50);
      doc.setDrawColor(ar, ag, ab);
      doc.setLineWidth(0.6);
      doc.rect(sx + i * cw, y, cw, 14, 'FD');
      doc.setFont('courier', 'bold'); doc.setFontSize(11); doc.setTextColor(245, 193, 86);
      doc.text(v, sx + i * cw + cw / 2, y + 9, { align: 'center' });
    });
    y += 18;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(190, 18, 60);
    doc.text('Neg -', margin, y + 2);
    vals.forEach((_, i) => {
      doc.text(neg[i], sx + i * cw + cw / 2, y + 2, { align: 'center' });
    });
    y += 12;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('3. List Operators & Slicing Cheat Card (Slides 14–22)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [42, 48, 90],
      ['Operator / Slice', 'Action', 'Example Result'],
      [
        ['num[2:6]', 'Slice indices 2..5', '[12, 48, 29, 38]'],
        ['num[2:] / num[:5]', 'To end / From start', 'Stops cleanly at bounds'],
        ['L[0:6:2]', 'Step size 2', 'Selects every 2nd element'],
        ['L[::-1]', 'Reverse full list', '[4, 3, 2, 1]'],
        ['L[-1:0:-1]', 'Reverse, stop before 0', '[4, 3, 2]'],
        ['+  /  +=', 'Concatenate / In-place', '[1,2]+[3,4] -> [1,2,3,4]'],
        ['*', 'Replication', "['A'] * 3 -> ['A','A','A']"],
        ['in / not in', 'Case-sensitive search', "'O' in metals -> True"],
      ],
      accent
    );
  } else if (kingdom.id === 'list-kingdom' && milestone.index === 2) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('1. Built-in List Functions (Slide 32)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [38, 66, 76],
      ['Function', 'Purpose', 'Example on [7,2,5,8,6,4,3]'],
      [
        ['len(num)', 'Count total elements', '7'],
        ['max(num)', 'Highest value item', '8'],
        ['min(num)', 'Lowest value item', '2'],
        ['sum(num)', 'Sum all numeric items', '35'],
        ['sorted(num)', 'Return NEW sorted list', '[2, 3, 4, 5, 6, 7, 8]'],
        ['list(x)', 'Convert iterable to list', "list('Python') -> ['P','y',...]"],
        ['any() / all()', 'Truthy checks', 'True if any / all truthy'],
      ],
      accent
    );
    y += 9;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('2. All 9 Built-in List Methods (Slide 35)', margin, y); y += 4;
    y = drawMiniTable(
      doc, margin, y, [40, 74, 66],
      ['Method', 'Action', 'Returns'],
      [
        ['append(x)', 'Add single item at end', 'None (in place)'],
        ['insert(i, x)', 'Insert item at index i', 'None (in place)'],
        ['remove(val)', 'Delete FIRST matching value', 'None (ValueError if missing)'],
        ['pop([i])', 'Remove item at i (default last)', 'Removed item'],
        ['clear()', 'Remove all items -> []', 'None (in place)'],
        ['index(val)', 'First position of val', 'Integer index'],
        ['count(val)', 'Count occurrences of val', 'Integer count (0 if absent)'],
        ['sort()', 'Sort ascending in place', 'None (in place)'],
        ['reverse()', 'Mirror current order in place', 'None (in place)'],
      ],
      accent
    );
    y += 9;

    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('3. The 8 Ways to Clone or Copy a List (Slide 24)', margin, y); y += 5;
    const ways = ['1. Slicing [:]', '2. extend()', '3. Assignment = (alias!)', '4. Shallow Copy', '5. List Comprehension', '6. append() loop', '7. copy() method', '8. Deep Copy'];
    doc.setFillColor(242, 238, 255);
    doc.setDrawColor(ar, ag, ab);
    doc.roundedRect(margin, y, maxW, 20, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.2); doc.setTextColor(45, 28, 78);
    ways.forEach((w, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      doc.text(w, margin + 4 + col * 44, y + 7 + row * 8);
    });
  } else {
    // Generic creative visual overview card for Tuple / Dict / Set Kingdoms
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(40, 24, 78);
    doc.text('Milestone Roadmap & Key Concepts Overview', margin, y); y += 5;
    const rows = milestone.levels.map((l) => [`Lv ${l.number}`, l.title, l.difficulty]);
    y = drawMiniTable(doc, margin, y, [22, 122, 36], ['Level', 'Core Concept', 'Tier'], rows, accent);
    y += 10;
    doc.setFillColor(24, 17, 50);
    doc.roundedRect(margin, y, maxW, 24, 3, 3, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(245, 193, 86);
    doc.text('STUDY TIP: HOW TO MASTER THIS TOME', margin + 6, y + 8);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.4); doc.setTextColor(232, 226, 255);
    doc.text('Trace every code example line-by-line, predict the output BEFORE reading it, and practice modifying examples in the Arcane Coding Arena!', margin + 6, y + 15.5, { maxWidth: maxW - 12 });
  }
}

export function generateMilestonePDF({ kingdom, milestone, playerName, rankTitle, completedAt }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxW = W - margin * 2;
  const accent = hexToRgb(kingdom.accent || '#7c3aed');
  const [ar, ag, ab] = accent;

  const drawFooter = (pageNum, totalPages) => {
    doc.setDrawColor(210, 200, 232);
    doc.setLineWidth(0.35);
    doc.line(margin, H - 13, W - margin, H - 13);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(ar, ag, ab);
    doc.text('PYTHON QUEST • ROYAL ACADEMY', margin, H - 8.2);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 100, 130);
    doc.text(`${kingdom.name}  •  ${milestone.title}`, W / 2, H - 8.2, { align: 'center' });
    doc.text(`Page ${pageNum} of ${totalPages}`, W - margin, H - 8.2, { align: 'right' });
  };

  // ==================== PAGE 1: CREATIVE RPG COVER PAGE ====================
  doc.setFillColor(10, 7, 24);
  doc.rect(0, 0, W, H, 'F');

  // Subtle decorative horizontal bands
  doc.setFillColor(19, 13, 44);
  doc.rect(0, 38, W, 94, 'F');
  doc.setFillColor(ar, ag, ab);
  doc.rect(0, 0, W, 5.5, 'F');
  doc.rect(0, H - 5.5, W, 5.5, 'F');

  // Double ornate frame + corner flourishes
  doc.setDrawColor(245, 193, 86);
  doc.setLineWidth(0.65);
  doc.rect(11, 13, W - 22, H - 26);
  doc.setDrawColor(ar, ag, ab);
  doc.setLineWidth(0.35);
  doc.rect(13.5, 15.5, W - 27, H - 31);
  drawCornerFlourishes(doc, 11, 13, W - 22, H - 26);

  // Emblem
  drawArcaneEmblem(doc, W / 2, 58, 17, accent);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(245, 193, 86);
  doc.text('PYTHON QUEST  •  ROYAL ARCHIVE OF KNOWLEDGE', W / 2, 86, { align: 'center' });

  doc.setFontSize(33);
  doc.setTextColor(248, 244, 255);
  doc.text(kingdom.name.toUpperCase(), W / 2, 104, { align: 'center' });

  doc.setFontSize(15.5);
  doc.setTextColor(ar, ag, ab);
  doc.text(milestone.title.toUpperCase(), W / 2, 116, { align: 'center' });

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor(200, 190, 224);
  doc.text(kingdom.subtitle || `Illustrated Revision Tome • Levels ${milestone.startLevel}–${milestone.endLevel}`, W / 2, 125, { align: 'center' });

  // Verified Mastery Plaque
  doc.setFillColor(24, 17, 48);
  doc.setDrawColor(245, 193, 86);
  doc.setLineWidth(0.65);
  doc.roundedRect(30, 142, W - 60, 38, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(56, 242, 216);
  doc.text('★  EXAMINATION MASTERY VERIFIED — 10 / 10  ★', W / 2, 154, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(245, 240, 255);
  doc.text(`Awarded to: ${playerName || 'Adventurer'}   •   Title: ${rankTitle || 'Villager'}`, W / 2, 164, { align: 'center' });

  doc.setFontSize(8.8);
  doc.setTextColor(180, 170, 206);
  doc.text(`Date Earned: ${completedAt || new Date().toLocaleDateString()}   •   Edition: Complete Study Tome`, W / 2, 172.5, { align: 'center' });

  // Stats strip inside cover
  const stats = [
    [`${milestone.levels.length}`, 'CHAPTERS'],
    [`${milestone.levels.reduce((s, l) => s + (l.scroll.examples?.length || 0), 0)}`, 'EXAMPLES'],
    [`${milestone.examQuestions?.length || 10}`, 'EXAM Qs'],
    ['100%', 'SCORE'],
  ];
  const sw = (W - 60) / 4;
  stats.forEach(([num, lbl], i) => {
    const sx = 30 + i * sw;
    doc.setFillColor(18, 13, 38);
    doc.setDrawColor(ar, ag, ab);
    doc.roundedRect(sx + 1.5, 190, sw - 3, 18, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(245, 193, 86);
    doc.text(num, sx + sw / 2, 199, { align: 'center' });
    doc.setFontSize(6.8); doc.setTextColor(190, 180, 215);
    doc.text(lbl, sx + sw / 2, 204.5, { align: 'center' });
  });

  // 2-Column Chapter Index
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(245, 193, 86);
  doc.text('CHAPTERS INCLUDED IN THIS TOME', W / 2, 223, { align: 'center' });

  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.2); doc.setTextColor(225, 218, 242);
  milestone.levels.forEach((lvl, i) => {
    const col = i < Math.ceil(milestone.levels.length / 2) ? 0 : 1;
    const row = col === 0 ? i : i - Math.ceil(milestone.levels.length / 2);
    const tx = col === 0 ? 22 : 110;
    const ty = 233 + row * 7.2;
    const line = doc.splitTextToSize(`Lv ${lvl.number}: ${lvl.title}`, 78)[0];
    doc.text(line, tx, ty);
  });

  // ==================== PAGE 2: VISUAL BLUEPRINT PAGE ====================
  drawBlueprintPage(doc, kingdom, milestone, accent);

  // ==================== PAGES 3+: RICH ILLUSTRATED CHAPTERS ====================
  doc.addPage();
  let y = 18;

  const ensureSpace = (needed = 24) => {
    if (y + needed > H - 20) {
      doc.addPage();
      y = 18;
    }
  };

  milestone.levels.forEach((lvl, idx) => {
    if (idx > 0) ensureSpace(56);

    // Chapter Header Banner
    doc.setFillColor(22, 15, 46);
    doc.roundedRect(margin, y, maxW, 12.5, 2.5, 2.5, 'F');
    doc.setFillColor(ar, ag, ab);
    doc.roundedRect(margin, y, 22, 12.5, 2.5, 2.5, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(12, 8, 26);
    doc.text(`LV ${lvl.number}`, margin + 11, y + 8, { align: 'center' });

    doc.setFontSize(11.5); doc.setTextColor(255, 255, 255);
    doc.text(lvl.title, margin + 26, y + 8);

    doc.setFontSize(7.4); doc.setTextColor(245, 193, 86);
    doc.text(`${lvl.difficulty.toUpperCase()}  •  +${lvl.xp + (lvl.questions?.length || 0) * 25} XP`, W - margin - 4, y + 7.8, { align: 'right' });
    y += 16;

    // Objective callout strip
    const objLines = doc.splitTextToSize(lvl.objective, maxW - 24);
    const objH = objLines.length * 4.2 + 5;
    doc.setFillColor(242, 237, 255);
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, maxW, objH, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.6); doc.setTextColor(80, 40, 150);
    doc.text('OBJECTIVE', margin + 3, y + 4.8);
    doc.setFont('helvetica', 'italic'); doc.setFontSize(8.8); doc.setTextColor(40, 28, 66);
    doc.text(objLines, margin + 21, y + 4.8);
    y += objH + 4;

    // Narrative sections
    lvl.scroll.sections.forEach((sec) => {
      ensureSpace(14);
      if (sec.heading) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(9.4); doc.setTextColor(42, 24, 78);
        doc.text(sec.heading, margin, y);
        y += 4.6;
      }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.9); doc.setTextColor(38, 32, 52);
      const bodyLines = doc.splitTextToSize(sec.body, maxW);
      bodyLines.forEach((line) => {
        ensureSpace(5.5);
        doc.text(line, margin, y);
        y += 4.3;
      });
      y += 2;
    });

    // Syntax Box
    if (lvl.scroll.syntax) {
      const synLines = doc.splitTextToSize(lvl.scroll.syntax, maxW - 10);
      const boxH = synLines.length * 4.1 + 9;
      ensureSpace(boxH + 4);
      doc.setFillColor(247, 243, 255);
      doc.setDrawColor(124, 58, 237);
      doc.setLineWidth(0.45);
      doc.roundedRect(margin, y, maxW, boxH, 2, 2, 'FD');
      doc.setFillColor(124, 58, 237);
      doc.rect(margin, y, 2.2, boxH, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.2); doc.setTextColor(109, 40, 217);
      doc.text('SYNTAX BLUEPRINT', margin + 5, y + 4.5);
      doc.setFont('courier', 'normal'); doc.setFontSize(8.2); doc.setTextColor(28, 18, 56);
      doc.text(synLines, margin + 5, y + 9);
      y += boxH + 3.5;
    }

    // Line-numbered Code Example & Output Console
    if (lvl.scroll.examples?.length) {
      lvl.scroll.examples.forEach((ex) => {
        const rawLines = ex.code.split('\n');
        const outLines = ex.output ? ex.output.split('\n') : [];
        const boxH = 9 + rawLines.length * 4.1 + (outLines.length ? 6 + outLines.length * 3.9 : 0) + 4;
        ensureSpace(boxH + 4);

        doc.setFillColor(18, 14, 34);
        doc.roundedRect(margin, y, maxW, boxH, 2.5, 2.5, 'F');
        // Editor window dots
        doc.setFillColor(251, 113, 133); doc.circle(margin + 4.5, y + 4.2, 1.1, 'F');
        doc.setFillColor(245, 193, 86); doc.circle(margin + 8, y + 4.2, 1.1, 'F');
        doc.setFillColor(56, 242, 216); doc.circle(margin + 11.5, y + 4.2, 1.1, 'F');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(7.4); doc.setTextColor(245, 193, 86);
        doc.text(ex.title || 'CODE EXAMPLE', margin + 16, y + 5.2);

        let cy = y + 10.5;
        rawLines.forEach((cl, li) => {
          doc.setFont('courier', 'normal'); doc.setFontSize(7.2); doc.setTextColor(130, 118, 168);
          doc.text(String(li + 1).padStart(2, ' '), margin + 3.5, cy);
          doc.setFontSize(8.1); doc.setTextColor(238, 232, 255);
          doc.text(cl.slice(0, 92), margin + 10, cy);
          cy += 4.1;
        });

        if (outLines.length) {
          doc.setDrawColor(70, 58, 108); doc.setLineWidth(0.25);
          doc.line(margin + 4, cy - 1.2, margin + maxW - 4, cy - 1.2);
          doc.setFont('helvetica', 'bold'); doc.setFontSize(6.9); doc.setTextColor(56, 242, 216);
          doc.text('OUTPUT:', margin + 4, cy + 2.8);
          cy += 3;
          outLines.forEach((ol) => {
            doc.setFont('courier', 'normal'); doc.setFontSize(7.9); doc.setTextColor(153, 246, 228);
            doc.text(ol.slice(0, 82), margin + 19, cy);
            cy += 3.9;
          });
        }
        y += boxH + 3.5;
      });
    }

    // Callouts: Mistake + Pro Tip + Real-World Use
    const pitLines = lvl.scroll.pitfall ? doc.splitTextToSize(`Common Mistake: ${lvl.scroll.pitfall}`, maxW - 10) : [];
    const tipLines = lvl.scroll.proTip ? doc.splitTextToSize(`Pro Tip: ${lvl.scroll.proTip}`, maxW - 10) : [];
    const rwLines = lvl.scroll.realWorld ? doc.splitTextToSize(`Real-World Use: ${lvl.scroll.realWorld}`, maxW - 10) : [];

    if (pitLines.length) {
      const ph = pitLines.length * 4 + 4.5;
      ensureSpace(ph + 2);
      doc.setFillColor(255, 241, 242); doc.setDrawColor(225, 29, 72); doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, maxW, ph, 1.8, 1.8, 'FD');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.1); doc.setTextColor(136, 19, 55);
      doc.text(pitLines, margin + 4, y + 4.5);
      y += ph + 2.5;
    }

    if (tipLines.length) {
      const th = tipLines.length * 4 + 4.5;
      ensureSpace(th + 2);
      doc.setFillColor(255, 251, 235); doc.setDrawColor(217, 119, 6); doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, maxW, th, 1.8, 1.8, 'FD');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.1); doc.setTextColor(120, 53, 15);
      doc.text(tipLines, margin + 4, y + 4.5);
      y += th + 2.5;
    }

    if (rwLines.length) {
      const rh = rwLines.length * 4 + 4.5;
      ensureSpace(rh + 2);
      doc.setFillColor(240, 253, 250); doc.setDrawColor(13, 148, 136); doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, maxW, rh, 1.8, 1.8, 'FD');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.1); doc.setTextColor(17, 94, 89);
      doc.text(rwLines, margin + 4, y + 4.5);
      y += rh + 2.5;
    }

    // Revision Takeaways
    if (lvl.scroll.takeaways?.length) {
      ensureSpace(14);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(15, 118, 110);
      doc.text('KEY REVISION TAKEAWAYS', margin, y + 2);
      y += 5.5;
      lvl.scroll.takeaways.forEach((t) => {
        const tl = doc.splitTextToSize(`[OK]  ${t}`, maxW - 4);
        ensureSpace(tl.length * 4 + 1.5);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.2); doc.setTextColor(32, 32, 48);
        doc.text(tl, margin + 2, y);
        y += tl.length * 3.9 + 1;
      });
      y += 5.5;
    }

    // Divider line between chapters
    if (idx < milestone.levels.length - 1) {
      ensureSpace(8);
      doc.setDrawColor(218, 206, 240); doc.setLineWidth(0.35);
      doc.line(margin + 20, y - 1, W - margin - 20, y - 1);
      y += 4;
    }
  });

  // ==================== QUICK REVISION CHEAT SHEET ====================
  doc.addPage();
  doc.setFillColor(18, 12, 40); doc.rect(0, 0, W, 19, 'F');
  doc.setFillColor(245, 193, 86); doc.rect(0, 19, W, 1.4, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(245, 193, 86);
  doc.text('ONE-PAGE RAPID REVISION CHEAT SHEET', margin, 12.5);

  const cheatRows = milestone.levels.map((l) => [
    `Lv ${l.number}`,
    l.title,
    (l.scroll.takeaways?.[0] || l.objective).slice(0, 68),
  ]);
  let cy = drawMiniTable(doc, margin, 28, [16, 62, 102], ['Lv', 'Topic', 'Golden Rule'], cheatRows, accent);

  // ==================== PRACTICE EXAMINATION & ANSWER KEY ====================
  cy += 12;
  if (cy > H - 60) {
    doc.addPage();
    cy = 18;
  }
  y = cy;
  doc.setFillColor(22, 15, 46);
  doc.roundedRect(margin, y, maxW, 11, 2, 2, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(245, 193, 86);
  doc.text('MILESTONE PRACTICE EXAM & ANNOTATED ANSWER KEY', margin + 5, y + 7.2);
  y += 16;

  milestone.examQuestions.forEach((q, idx) => {
    ensureSpace(34);
    doc.setFillColor(249, 247, 255);
    doc.setDrawColor(215, 204, 240);
    doc.setLineWidth(0.3);
    const qLines = doc.splitTextToSize(`Q${idx + 1}. ${q.question}`, maxW - 8);
    const correctLetter = ['A', 'B', 'C', 'D'][q.correctIndex];
    const expLines = doc.splitTextToSize(`Answer ${correctLetter}: ${q.explanation}`, maxW - 10);
    const estH = 6 + qLines.length * 4.2 + q.options.length * 3.8 + expLines.length * 3.8 + 4;
    ensureSpace(estH + 3);
    doc.roundedRect(margin, y, maxW, estH, 2, 2, 'FD');

    let qy = y + 5;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.7); doc.setTextColor(32, 20, 56);
    doc.text(qLines, margin + 4, qy);
    qy += qLines.length * 4.2 + 1;

    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(65, 58, 86);
    q.options.forEach((opt, oi) => {
      const letter = ['A', 'B', 'C', 'D'][oi];
      const oTxt = doc.splitTextToSize(`${letter}) ${opt}`, maxW - 12)[0];
      doc.text(oTxt, margin + 6, qy);
      qy += 3.8;
    });
    qy += 0.8;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.9); doc.setTextColor(15, 118, 110);
    doc.text(expLines, margin + 5, qy);
    y += estH + 3.5;
  });

  // ==================== FINAL PAGE: ROYAL MASTERY CERTIFICATE ====================
  doc.addPage();
  doc.setFillColor(12, 8, 28);
  doc.rect(0, 0, W, H, 'F');
  doc.setDrawColor(245, 193, 86);
  doc.setLineWidth(1.4);
  doc.rect(14, 42, W - 28, H - 84);
  doc.setDrawColor(ar, ag, ab);
  doc.setLineWidth(0.5);
  doc.rect(18, 46, W - 36, H - 92);
  drawCornerFlourishes(doc, 14, 42, W - 28, H - 84);

  drawArcaneEmblem(doc, W / 2, 78, 15, accent);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(245, 193, 86);
  doc.text('CERTIFICATE OF MASTERY', W / 2, 108, { align: 'center' });
  doc.setFontSize(22); doc.setTextColor(255, 255, 255);
  doc.text(playerName || 'Adventurer', W / 2, 128, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(206, 196, 232);
  doc.text(`(${rankTitle || 'Villager'})`, W / 2, 136, { align: 'center' });
  doc.setFontSize(10.5);
  doc.text('has successfully completed every Knowledge Scroll and scored a flawless', W / 2, 152, { align: 'center' });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(56, 242, 216);
  doc.text('10 / 10', W / 2, 165, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(235, 228, 255);
  doc.text(`in ${kingdom.name} — ${milestone.title}`, W / 2, 177, { align: 'center' });

  doc.setDrawColor(245, 193, 86); doc.setLineWidth(0.5);
  doc.line(54, 210, 156, 210);
  doc.setFont('helvetica', 'italic'); doc.setFontSize(9.5); doc.setTextColor(245, 193, 86);
  doc.text('The Royal Academy of Pythoria  •  Python Quest', W / 2, 218, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.2); doc.setTextColor(170, 160, 198);
  doc.text(`Issued: ${completedAt || new Date().toLocaleDateString()}`, W / 2, 226, { align: 'center' });

  // Add running footers to all interior pages (skip Cover & Certificate)
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p < totalPages; p++) {
    doc.setPage(p);
    drawFooter(p - 1, totalPages - 2);
  }

  return doc;
}

export function getMilestonePdfFilename(kingdom, milestone) {
  const safeKingdom = kingdom.name.replace(/[^a-z0-9]+/gi, '_');
  return `Python_Quest_${safeKingdom}_Levels_${milestone.startLevel}-${milestone.endLevel}_Tome.pdf`;
}

export function downloadMilestonePDF(args) {
  const doc = generateMilestonePDF(args);
  doc.save(getMilestonePdfFilename(args.kingdom, args.milestone));
}

export function createMilestonePdfBlobUrl(args) {
  const doc = generateMilestonePDF(args);
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}
