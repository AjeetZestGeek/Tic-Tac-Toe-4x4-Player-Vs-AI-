# Tic Tac Toe

Tic Tac Toe is a configurable board game for players and AI.

## Installation

Use git clone [git](https://git-scm.com/doc) to install the game.

```bash
git clone https://github.com/AjeetZestGeek/Tic-Tac-Toe-4x4-Player-Vs-AI-.git
```

## Usage

It is a configurable Tic Tac Toe board game supporting 3×3 through 7×7 boards. Click or tap an empty square to make a move; the AI responds automatically. Choose Player vs AI, AI vs Player, or Player vs Player, set the board size and consecutive tokens required to win, and choose different 3D tokens for both sides (Funny Alien, Little Robot, Rocket, UFO, or Crystal). Restart or Play Again to start over.

The navigation bar keeps **Game Settings**, **THEME**, and **Restart** visible. Click either menu button to open its vertically stacked options; click outside the menu or press Escape to close it. The board starts centered and automatically fits the available screen space; it can be panned by dragging, rotated with right-drag, and zoomed with the mouse wheel. Touch users can pan with one finger and use two fingers to zoom and rotate. Tokens rest on the board surface. The Theme menu's Animation selector defaults to **Off** and also offers Horizontal, Vertical, Diagonal, Zoom In, Zoom Out, Face Up, Face Down, Rotate H, Rotate V, Rotate D, and Random motion. Rendering Quality offers Auto, Low, Medium, and High; Auto selects a conservative profile based on device capabilities.

Game History shows each completed game's mode, AI level, board size, tokens required to win, and winner (or tie). Select **Check all moves** on a history entry to expand its move-by-move record. Choose between 11 animated 3D token models and 15 board styles, including Garden, Village, City, Flowers, Spikes, and Lava scenery. When a move is made, a matching themed character walks, hops, or flutters to the chosen square before the selected token is placed. Boards use beveled tiles, layered construction, procedural surface maps, theme-specific PBR materials, exponential distance fog, and a subtle emissive bloom pass on supported quality profiles. Reflective themes use a generated static environment map where quality allows; real-time planar reflection addons are not bundled. Settings and history are saved locally in the browser.

## Code layout

- `index.html` contains the game controls and page structure.
- `js/logic.js` initializes the game and handles turns, win checks, AI, history, and responsive rendering.
- `js/board.js` creates the board and applies the selectable board styles.
- `js/tokens.js` provides the selectable 3D token models.
- `js/rendering/` contains quality profiles, procedural materials and geometry, theme fog, static environment reflections, and bloom post-processing.

## Contributing
Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

Please make sure to update tests as appropriate.
