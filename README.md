# Consciousness and quantum mechanics

A map of the claims that link consciousness and quantum mechanics: what quantum theory says about observers, which proposals physicists have made, and which of them survive the known theorems and experiments. Each claim is marked as established, partial, open, claimed or refuted, and is linked to its sources.

The site is at <https://quantumresearch.center/consciousness/>. To read it locally, open [index.html](index.html) in a browser.

## Branches

| Branch | Contents |
| --- | --- |
| [Measurement & the observer](problems/measurement-observer/index.html) | the measurement problem, the von Neumann chain, Wigner's friend, interpretations |
| [Physicists' positions](problems/physicists-positions/index.html) | von Neumann and Wigner, Wheeler, Schrödinger, Stapp, Bell, Everett, Feynman, Witten, Penrose, Bohm |
| [No-go theorems](problems/mathematical-bounds/index.html) | PBR, Bell and Kochen–Specker, POVMs and histories, no-signalling, no-cloning |
| [Decoherence](problems/decoherence-classicality/index.html) | master equations, einselection, the quantum-to-classical transition, timescales in the brain |
| [Collapse & gravity](problems/collapse-and-gravity/index.html) | GRW and CSL, Diósi–Penrose, Gödel's theorem, Orch OR |
| [Quantum brain physics](problems/quantum-brain-physics/index.html) | quantum biology, microtubules, nuclear spins, experimental tests |
| [Formal models](problems/mathematical-formulations/index.html) | quantum integrated information, entanglement and binding, quantum cognition |

## Files

| Path | What it holds |
| --- | --- |
| `claims.json` | the claims (status, what is known, what is open, sources, connections) and the publications |
| `trajectories.json` | the history of each claim, step by step |
| `directions.json` | research directions for each claim |
| `fields.json` | the introduction of each branch and the grouping of its claims |
| `build_problems.py` | writes the pages and refreshes the copy of `claims.json` inside `index.html` |
| `index.html` | the map |
| `problems/` | one page per claim, generated |
| `research/` | redirects from the addresses used before the restructuring, generated |
| `assets/` | logo, icon, fonts and the diagram of the branches |
| `paper/` | the thesis *Quantum Consciousness* |

## Changing the map

Edit the JSON files, not the generated pages, and run from the repository root:

```
python3 build_problems.py
```

A new claim needs an entry in all four JSON files. The script stops with a message, before writing anything, if they do not fit together.

## Maths

Formulas and variables in the JSON files are TeX between `\\(` and `\\)` (the backslash is doubled in JSON), and MathJax sets them on every page. The build stops at maths outside TeX.
