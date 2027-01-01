# Tic Tac Toe 3D

## Overview

Tic Tac Toe 3D is a browser-based, configurable Tic Tac Toe game rendered with Three.js. It supports human-vs-AI and local two-player games, multiple board sizes and win lengths, selectable 3D tokens and board themes, board navigation controls, animated token styles, theme-specific move deliveries, and a locally saved game history.

## Getting started

The project uses native JavaScript ES modules and local Three.js files. Serve the project from a local web server rather than opening `index.html` directly, so the browser can load the modules.

For an XAMPP setup:

1. Place the project folder under `C:\xampp\htdocs`.
2. Start Apache from the XAMPP Control Panel.
3. Open `http://localhost/Tic-Tac-Toe-4x4-Player-Vs-AI--main/index.html` in a WebGL-capable browser.

No package installation or build step is required.

## Playing the game

### Navigation

The top navigation has three persistent controls:

- **Game Settings** opens a vertically stacked menu for Mode, AI Level, Board Size, and Tokens to Win.
- **THEME** opens a vertically stacked menu for Board, Token 1, Token 2, Animation, and Rendering Quality.
- **Restart** starts a fresh game using the current settings.

Only one dropdown is open at a time. Click the active menu button again, click outside the dropdown, or press Escape to close it. Changing a game setting restarts the page with that selection. Theme and animation changes can be applied during a game.

### Game settings

| Setting | Options |
|---|---|
| Mode | Player vs AI, AI vs Player, Player vs Player |
| AI Level | Level 0 through Level 6 |
| Board Size | 3 × 3 through 7 × 7 |
| Tokens to Win | Any available consecutive run from 3 up to the selected board size |

In Player vs AI, the human plays first. In AI vs Player, the AI starts. Player vs Player alternates between Player 1 and Player 2. A game ends when a player completes the selected line length horizontally, vertically, or diagonally, or when the board is full with no winner.

The AI uses depth-limited minimax with alpha-beta pruning and a node cap. Lower levels search less deeply; the AI may make random opening moves before searching, depending on the level and board size.

### Tokens

Choose different models for Token 1 and Token 2. The picker disables the model currently selected by the other side, preventing duplicate token choices. Available models:

- Funny alien
- Little robot
- Rocket
- UFO
- Crystal
- Tiny dinosaur
- Happy donut
- Pumpkin pal
- Puffy fish
- Royal crown
- Friendly ghost

Token models are generated from Three.js geometry. Each is aligned to rest on the board tile surface.

### Board themes

There are 15 selectable board styles:

| Theme | Style |
|---|---|
| Classic wood | Warm alternating wooden tiles |
| Neon circuit | Dark board with bright cyan trim |
| Candy tiles | Bright candy-colored tiles |
| Ice palace | Cool blue, icy tiles |
| Lava | Dark volcanic tiles, basalt rocks, and glowing fissures |
| Forest moss | Green forest palette |
| Garden | Green tiles, leafy borders, and corner trees |
| Village | Earthy tiles with corner houses |
| City | Slate tiles with small illuminated buildings |
| Flowers | Garden tiles with colorful border flowers |
| Spikes | Dark tiles ringed with stone spikes |
| Galaxy night | Purple cosmic palette |
| Marble hall | Light and dark stone tiles |
| Ocean reef | Teal underwater palette |
| Golden arena | Gold and bronze palette |

Theme scenery is placed around the board perimeter so the playable cells remain clear.

### Token animation

The Theme menu's Animation selector defaults to **Off**. Other modes animate the placed tokens:

- Horizontal
- Vertical
- Diagonal
- Zoom In
- Zoom Out
- Face Up
- Face Down
- Rotate H
- Rotate V
- Rotate D
- Random

Random periodically chooses from the available motion and rotation styles. Token animations are calculated around the models' board-surface resting position.

### Rendering quality and visual effects

Rendering Quality offers Auto, Low, Medium, and High. Auto chooses Low on mobile or lower-capability devices and Medium on desktop by default. Quality changes affect visual detail and rendering cost only; they do not change game rules.

| Feature | Low | Medium | High |
|---|---|---|---|
| Pixel ratio cap | 1× | 1.5× | 2× |
| Shadows | Disabled | 1024 px map | 2048 px map |
| Tile bevel | Reduced | Standard | Enhanced |
| Procedural texture size | 128 px | 256 px | 512 px |
| Bloom | Disabled | Subtle | Stronger |
| Theme fog | Reduced density | Standard | Slightly denser |
| Static environment reflections | Disabled | Selective themes | Selective themes |

Board tiles have rounded/beveled edges, narrow seams, a layered support/base, and theme-specific physically based materials. Procedural canvas color and roughness maps add surface variation; no external texture downloads are needed. Neon, Lava, and other accent details use emissive materials. A lightweight local threshold/blur pass adds restrained bloom when enabled. Theme fog uses Three.js `FogExp2` for distance-based atmosphere; it is not physically volumetric fog.

Reflective themes can use a generated static environment map as a fallback reflection. The project does not bundle the version-matched Three.js `Reflector` addon, so it does not claim to provide real-time planar reflections. If environment generation is unavailable, the game continues with the non-reflective PBR materials.

### Theme-specific move delivery

When a move is made, a 3D character travels from the edge of the board toward the selected cell. The selected token is placed after the delivery animation finishes. The character is chosen to match the current board theme: for example, a villager for Village, a rabbit for Garden or Forest, a butterfly for Flowers, a robot for City or Neon, a fish for Ocean, a penguin for Ice, and a fire creature for Lava. Delivery animations apply to both human and AI moves.

### Moving and viewing the board

The initial camera view is fitted to the available screen space and the chosen board size. Users can adjust the view:

- Drag with the left mouse button to pan.
- Right-drag to rotate.
- Scroll the mouse wheel to zoom.
- On touch screens, one finger pans; two fingers zoom and rotate.

Window resizing refits the initial camera view unless the user has already adjusted the camera.

## Game history

Completed games are saved in browser local storage (up to 50 records). Each history entry displays:

- Game mode
- AI level
- Board size
- Tokens required to win
- Winner or tie

Use **Check all moves** to reveal the move-by-move record for an individual game. Move entries include a move number, player, and cell coordinate (for example `B3`). The history panel also supports clearing all saved records.

## Responsive layout and accessibility

The game uses responsive navigation and canvas sizing for desktop, laptop, tablet, and mobile viewports. The board canvas is positioned below the navigation area. Controls use labels and accessible names; dropdowns expose expanded state, game status uses live regions, and the game result is presented as a dialog.

The 3D view requires browser WebGL support. Performance may vary with device GPU, viewport size, and selected board theme.

## Data stored in the browser

The game uses `localStorage` for:

| Key | Purpose |
|---|---|
| `gameMode` | Selected game mode |
| `level` | Selected AI level |
| `boardSize` | Selected board dimension |
| `winLength` | Selected consecutive tokens required to win |
| `boardModel` | Selected board theme |
| `token1`, `token2` | Selected token models |
| `tokenAnimations` | Selected token animation mode |
| `renderQuality` | Auto, Low, Medium, or High rendering profile |
| `gameHistory` | Completed game summaries and move records |

Data is local to the browser profile and is not synchronized to a server. Clearing browser site data removes these settings and history.

## Project structure

| File | Responsibility |
|---|---|
| `index.html` | Game controls, menus, status, result dialog, and history markup |
| `css/style.css` | Base page and canvas styles |
| `js/logic.js` | Three.js setup, game rules, AI, input, history, animations, and responsive camera |
| `js/board.js` | Board geometry, theme palettes, perimeter scenery, and theme-specific delivery characters |
| `js/tokens.js` | 3D token model builders, token selection, and distinct-token validation |
| `js/rendering/quality.js` | Device-aware rendering profiles and quality selection |
| `js/rendering/geometry.js` | Beveled tile and layered support geometry |
| `js/rendering/materials.js` | Procedural PBR textures and theme material presets |
| `js/rendering/reflections.js` | Generated static environment map and reflection fallback |
| `js/rendering/postprocessing.js` | Quality-aware bloom pass and standard-renderer fallback |
| `js/rendering/fog.js` | Theme-specific exponential distance fog |
| `js/three.module.js` | Local Three.js module |
| `js/OrbitControls.js` | Camera pan, rotate, zoom, and touch controls |

## Development and validation

The JavaScript modules can be syntax-checked with Node.js:

```powershell
node --check js\logic.js
node --check js\board.js
node --check js\tokens.js
node --check js\rendering\quality.js
node --check js\rendering\geometry.js
node --check js\rendering\materials.js
node --check js\rendering\reflections.js
node --check js\rendering\postprocessing.js
node --check js\rendering\fog.js
```

After making changes, test each game mode, multiple board sizes and win lengths, every board theme, token uniqueness, all animation options, game-history expansion and clearing, and the layout at desktop and mobile viewport sizes.
