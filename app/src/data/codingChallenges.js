// Real Python Coding Challenges (executed via Pyodide CPython in the browser)

export const CODING_CHALLENGES = [
  {
    id: 'cc-pv-1',
    kingdomId: 'python-village',
    difficulty: 'Beginner',
    xp: 100,
    title: 'The Greeter Spell',
    prompt: 'Create a variable named hero equal to "Aria" and print the exact greeting: Welcome, Aria!',
    starterCode: `# Define hero and print the greeting\nhero = ""\n`,
    hint: 'Use print(f"Welcome, {hero}!") or string concatenation.',
    expectedOutput: 'Welcome, Aria!',
    testScript: `
assert 'hero' in _pq_ns, "Define a variable named hero."
assert _pq_ns['hero'] == 'Aria', f"Expected hero == 'Aria', got {_pq_ns['hero']!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-pv-2',
    kingdomId: 'python-village',
    difficulty: 'Beginner',
    xp: 100,
    title: 'Potion Price Calculator',
    prompt: 'Given price = 40 and qty = 3, compute total = price * qty and print total.',
    starterCode: `price = 40\nqty = 3\n# Compute total and print it\n`,
    hint: 'Multiply price * qty, store in total, and call print(total).',
    expectedOutput: '120',
    testScript: `
assert _pq_ns.get('total') == 120, f"Expected total == 120, got {_pq_ns.get('total')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-pv-3',
    kingdomId: 'python-village',
    difficulty: 'Intermediate',
    xp: 120,
    title: 'Even or Odd Rune',
    prompt: 'Write a function check_rune(n) that returns "Even" if n is divisible by 2, otherwise "Odd".',
    starterCode: `def check_rune(n):\n    # Return "Even" or "Odd"\n    pass\n\nprint(check_rune(8))\n`,
    hint: 'Use the modulo operator: n % 2 == 0.',
    expectedOutput: 'Even',
    testScript: `
assert 'check_rune' in _pq_ns, "Define function check_rune(n)."
assert _pq_ns['check_rune'](8) == 'Even', "check_rune(8) should return 'Even'"
assert _pq_ns['check_rune'](7) == 'Odd', "check_rune(7) should return 'Odd'"
assert _pq_ns['check_rune'](0) == 'Even', "check_rune(0) should return 'Even'"
`,
    verifyOutput: false,
  },
  {
    id: 'cc-lk-1',
    kingdomId: 'list-kingdom',
    difficulty: 'Beginner',
    xp: 120,
    title: 'Assemble the Party',
    prompt: 'Start with party = ["Warrior", "Mage"]. Append "Archer" and insert "Healer" at index 1. Print party.',
    starterCode: `party = ["Warrior", "Mage"]\n# Use append() and insert()\n\nprint(party)\n`,
    hint: 'party.append("Archer") then party.insert(1, "Healer").',
    expectedOutput: "['Warrior', 'Healer', 'Mage', 'Archer']",
    testScript: `
assert _pq_ns.get('party') == ['Warrior', 'Healer', 'Mage', 'Archer'], f"Got {_pq_ns.get('party')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-lk-2',
    kingdomId: 'list-kingdom',
    difficulty: 'Intermediate',
    xp: 140,
    title: 'Square the Runes',
    prompt: 'Create a list variable squares containing the squares of even numbers from 1 to 10 (inclusive).',
    starterCode: `nums = list(range(1, 11))\n# Build squares of even numbers\nsquares = []\nprint(squares)\n`,
    hint: 'Try [n * n for n in nums if n % 2 == 0].',
    expectedOutput: '[4, 16, 36, 64, 100]',
    testScript: `
assert _pq_ns.get('squares') == [4, 16, 36, 64, 100], f"Got {_pq_ns.get('squares')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-tk-1',
    kingdomId: 'tuple-kingdom',
    difficulty: 'Beginner',
    xp: 120,
    title: 'Unpack the Coordinates',
    prompt: 'Unpack coords = (12, 34, 56) into variables x, y, and z. Print their sum.',
    starterCode: `coords = (12, 34, 56)\n# Unpack into x, y, z and print x + y + z\n`,
    hint: 'x, y, z = coords',
    expectedOutput: '102',
    testScript: `
assert (_pq_ns.get('x'), _pq_ns.get('y'), _pq_ns.get('z')) == (12, 34, 56), "Unpack coords into x, y, z."
`,
    verifyOutput: true,
  },
  {
    id: 'cc-tk-2',
    kingdomId: 'tuple-kingdom',
    difficulty: 'Intermediate',
    xp: 140,
    title: 'Single-Element Relic',
    prompt: 'Create a single-element tuple named relic containing the string "Emerald". Verify its type is tuple.',
    starterCode: `# Don't forget the trailing comma!\nrelic = None\nprint(type(relic).__name__, relic)\n`,
    hint: 'Use ("Emerald",) with a trailing comma.',
    expectedOutput: "tuple ('Emerald',)",
    testScript: `
assert isinstance(_pq_ns.get('relic'), tuple), "relic must be a tuple, not a str!"
assert _pq_ns.get('relic') == ('Emerald',), f"Expected ('Emerald',), got {_pq_ns.get('relic')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-dk-1',
    kingdomId: 'dictionary-kingdom',
    difficulty: 'Beginner',
    xp: 120,
    title: 'Hero Inventory Ledger',
    prompt: 'Update inventory so "potion" increases by 2 and add "shield": 1. Print inventory.',
    starterCode: `inventory = {"sword": 1, "potion": 3}\n# Update potion and add shield\n\nprint(inventory)\n`,
    hint: 'inventory["potion"] += 2 and inventory["shield"] = 1.',
    expectedOutput: "{'sword': 1, 'potion': 5, 'shield': 1}",
    testScript: `
assert _pq_ns.get('inventory') == {'sword': 1, 'potion': 5, 'shield': 1}, f"Got {_pq_ns.get('inventory')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-dk-2',
    kingdomId: 'dictionary-kingdom',
    difficulty: 'Intermediate',
    xp: 150,
    title: 'Word Frequency Scroll',
    prompt: 'Count how many times each word appears in words and store the dictionary in counts.',
    starterCode: `words = ["rune", "orb", "rune", "staff", "orb", "rune"]\ncounts = {}\n# Count occurrences\n\nprint(counts)\n`,
    hint: 'Loop through words and use counts[w] = counts.get(w, 0) + 1.',
    expectedOutput: "{'rune': 3, 'orb': 2, 'staff': 1}",
    testScript: `
assert _pq_ns.get('counts') == {'rune': 3, 'orb': 2, 'staff': 1}, f"Got {_pq_ns.get('counts')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-sk-1',
    kingdomId: 'set-kingdom',
    difficulty: 'Beginner',
    xp: 120,
    title: 'Purify the Duplicates',
    prompt: 'Remove duplicates from gems by converting it into a set named unique_gems. Print len(unique_gems).',
    starterCode: `gems = ["ruby", "sapphire", "ruby", "emerald", "sapphire"]\nunique_gems = set()\nprint(len(unique_gems))\n`,
    hint: 'Use set(gems).',
    expectedOutput: '3',
    testScript: `
assert isinstance(_pq_ns.get('unique_gems'), set), "unique_gems must be a set."
assert _pq_ns.get('unique_gems') == {'ruby', 'sapphire', 'emerald'}, f"Got {_pq_ns.get('unique_gems')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-sk-2',
    kingdomId: 'set-kingdom',
    difficulty: 'Intermediate',
    xp: 150,
    title: 'Guild Alliance & Rivals',
    prompt: 'Find common members in both_guilds (intersection) and members only in guild_a (difference).',
    starterCode: `guild_a = {"Lyra", "Kael", "Nyx", "Orion"}\nguild_b = {"Nyx", "Orion", "Taro"}\nboth_guilds = set()\nonly_a = set()\nprint(sorted(both_guilds), sorted(only_a))\n`,
    hint: 'Use guild_a & guild_b and guild_a - guild_b.',
    expectedOutput: "['Nyx', 'Orion'] ['Kael', 'Lyra']",
    testScript: `
assert _pq_ns.get('both_guilds') == {'Nyx', 'Orion'}, f"both_guilds incorrect: {_pq_ns.get('both_guilds')!r}"
assert _pq_ns.get('only_a') == {'Lyra', 'Kael'}, f"only_a incorrect: {_pq_ns.get('only_a')!r}"
`,
    verifyOutput: true,
  },
  {
    id: 'cc-sk-3',
    kingdomId: 'set-kingdom',
    difficulty: 'Advanced',
    xp: 175,
    title: 'Check Disjoint Clans',
    prompt: 'Write a function are_disjoint(a, b) that converts two lists to sets and returns True if they share no elements.',
    starterCode: `def are_disjoint(a, b):\n    # Return True if no shared elements\n    pass\n\nprint(are_disjoint([1, 2], [3, 4]))\n`,
    hint: 'return set(a).isdisjoint(b)',
    expectedOutput: 'True',
    testScript: `
assert _pq_ns['are_disjoint']([1, 2], [3, 4]) is True
assert _pq_ns['are_disjoint']([1, 2], [2, 3]) is False
`,
    verifyOutput: false,
  },
];
