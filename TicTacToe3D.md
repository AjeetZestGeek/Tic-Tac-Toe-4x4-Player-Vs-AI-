# Tic Tac Toe 3D

## Overview

Tic Tac Toe 3D is a browser-based, configurable Tic Tac Toe game rendered with Three.js. A Welcome Screen is the central place to configure a match before starting it. The game supports human-vs-AI and local two-player games, multiple board sizes and win lengths, selectable 3D tokens and board themes, animated token styles, theme-specific move deliveries, and a locally saved game history.

## Getting started

The project uses native JavaScript ES modules and local Three.js files. Serve the project from a local web server rather than opening `index.html` directly, so the browser can load the modules.

For an XAMPP setup:

1. Place the project folder under `C:\xampp\htdocs`.
2. Start Apache from the XAMPP Control Panel.
3. Open `http://localhost/Tic-Tac-Toe-4x4-Player-Vs-AI--main/index.html` in a WebGL-capable browser.

The game opens at the Welcome Screen and does not automatically start a saved match. Review or change the saved configuration, then select **Start Game**. **Exit** reloads the same page and returns to the Welcome Screen.

No package installation or build step is required.

## Playing the game

### Welcome and player setup

The Welcome Screen appears when the game opens and after **Exit**. It previews the chosen tokens, explains the current win condition, and lets players choose the game mode, AI difficulty, board size, win length, player names, board theme, token models, animation, and graphics quality. The available win lengths update to match the board size. Names are trimmed, limited to 24 characters, saved locally, and used in turn prompts, results, and move history. A blank name falls back to its default. AI difficulty is shown only for AI modes; name fields match the selected mode. Appearance and graphics options are grouped in a collapsible section.

Select **Start Game** to validate and apply the configuration without reloading. Select **Rules** on the Welcome Screen to open the guide without starting a match. Close it with the **×** button or Escape to return to the Welcome Screen.

### Navigation

The top navigation has these persistent game controls:

- **Game Settings** opens a vertically stacked menu for Mode, AI Level, Board Size, Tokens to Win, and player names.
- **THEME** opens a vertically stacked menu for Board, Token 1, Token 2, Animation, and Rendering Quality.
- **Restart** starts a fresh match using the latest selected configuration.
- **Exit** reloads the current URL and returns to the Welcome Screen. It does not clear game history or other local preferences.

The **Rules** button stays at the bottom-left of the game interface on desktop, tablet, and mobile. It opens the same Rules page as the welcome-screen button. The Rules page is an overlay: closing it with **×**, clicking outside its card, or pressing Escape returns to the screen that was underneath (welcome, active game, or completed game) without resetting the board, changing the turn, or clearing history.

Only one dropdown is open at a time. Click the active menu button again, click outside the dropdown, or press Escape to close it. Every configuration change made in the navigation is pending until **Restart**. The active match continues using its original mode, board, winning length, player names, theme, tokens, animation, and graphics quality. A notice explains that a restart is required; changing several settings keeps the latest selections. The Welcome Screen’s **Start Game** applies its selected configuration directly because no match is active.

The compact **Connect N Tokens to Win** indicator under the navigation always shows the active match’s winning length, never a pending value.

On a win, the result popup names the winner and token and identifies the horizontal, vertical, or diagonal direction. The exact winning cells are traced on the board and stay highlighted when the popup is closed. Closing the popup does not reset a finished match.

## Game Rules

### Objective of the Game

Place tokens to form a continuous straight line. A player wins by connecting the number of consecutive tokens selected in **Tokens to Win** before the opponent does.

### Winning Conditions

The required tokens must be in one uninterrupted line in any of these directions:

- **Horizontal:** the same row.
- **Vertical:** the same column.
- **Diagonal:** either diagonal direction.

The Rules popup generates its instruction and horizontal, vertical, and both diagonal examples from the active match’s winning length. It also shows the active mode, board size, winning requirement, player names, AI level when relevant, selected token models, board theme, animation, and graphics quality. If navigation settings have changed since the match started, the popup labels them as pending and continues to show the active match values.

### Board Size

Choose a board size from **3 × 3** through **7 × 7**. The board size controls how many cells and possible winning combinations are available. The selected win length cannot be greater than the board size.

### Tokens to Win

Choose 3, 4, 5, or a higher available count, up to the selected board size. The complete count must be consecutive and continuous in a horizontal, vertical, or diagonal line.

### Game Modes

- **Player vs AI:** a human plays against the computer; the human moves first.
- **AI vs Player:** the computer makes the first move, followed by the human.
- **Player vs Player:** two humans take turns on the same device.

### Turns and Moves

Players take turns selecting an available empty cell. An occupied cell cannot be selected again. After each move, the game checks whether that move completed a winning combination.

### Draw Condition

The game is a draw when every board cell is filled and neither player has completed the selected winning line.

### AI Difficulty

AI difficulty is selectable from **Level 0** through **Level 6** on the Welcome Screen and in Game Settings. Higher levels search further ahead using the game's move evaluation. Difficulty can affect the AI's choices; the AI is not guaranteed to be unbeatable.

### Restart and Game Settings

Use **Restart** to start a fresh match from the latest selected configuration. **Game Settings** lets you change the mode, AI level, board size, Tokens to Win, and player names. **THEME** lets you select a board theme, token models, token animation, and graphics quality. These in-game selections remain pending until Restart. **Exit** reloads the current page and returns to Welcome without deleting history or clearing preferences.

### Game History

Completed games are saved locally in the browser. History summaries include the game mode, AI level, board size, Tokens to Win, and winner or draw. Select **Check all moves** on a history entry to review that game's individual moves.

### Game settings

The Welcome Screen provides all match options before play starts. During a match, the navigation menus provide the same options as pending selections; they do not alter the active game. Select **Restart** to apply the latest pending values and start a fresh match.

| Setting | Options |
|---|---|
| Mode | Player vs AI, AI vs Player, Player vs Player |
| AI Level | Level 0 through Level 6 (shown for AI modes) |
| Board Size | 3 × 3 through 7 × 7 |
| Tokens to Win | Any available consecutive run from 3 up to the selected board size |
| Player names | Mode-appropriate Player 1, Player 2, and optional AI names |
| Board theme | All 15 available themes |
| Token models | Any two different models from the available token set |
| Token animation | Off, Horizontal, Vertical, Diagonal, Zoom In/Out, Face Up/Down, Rotate H/V/D, Random |
| Graphics quality | Auto, Low, Medium, High |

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

Token models are generated from Three.js geometry with smooth primitives, physically based materials, procedural base-color, roughness, normal, and metalness maps, plus static environment reflections for metallic models. Suitable small details use emissive materials so the existing bloom effect can make them glow. Each model is aligned to rest on the board tile surface.

### Board themes

There are 15 selectable board styles:

| Theme | Style |
|---|---|
| Classic wood | Warm alternating wooden tiles |
| Neon circuit | Dark board with bright cyan trim |
| Candy tiles | Bright candy-colored tiles |
| Ice palace | Cool blue, icy tiles |
| Lava | Lighter warm stone tiles, basalt rocks, and glowing fissures |
| Forest moss | Lighter moss and stone palette |
| Garden | Light green tiles, leafy borders, and corner trees |
| Village | Light earthy tiles with corner houses |
| City | Light slate tiles with small illuminated buildings |
| Flowers | Light garden tiles with colorful border flowers |
| Spikes | Pale stone tiles ringed with stone spikes |
| Galaxy night | Lighter purple cosmic tiles |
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

The game uses responsive navigation and canvas sizing for desktop, laptop, tablet, and mobile viewports. The Welcome Screen groups board, token, animation, and graphics controls in a collapsible section and reflows its form for narrow screens. The compact winning-condition indicator stays below the navigation, and the Rules button remains reachable at the bottom of the game interface. The Rules page reflows into a scrollable single-column layout on narrow screens.

Controls use labels and accessible names; dropdowns expose expanded state, game status and pending-setting notices use live regions, and the game result is presented as a dialog. The Rules page is a modal dialog: opening it moves keyboard focus to its close button, Tab and Shift+Tab stay within the page, and Escape closes it and restores focus to the button that opened it. Closing the Rules page preserves the underlying welcome, active, or completed-game state.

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
| `playerOneName`, `playerTwoName`, `aiName` | Saved player and AI display names |
| `gameHistory` | Completed game summaries and move records |

Pending in-game edits are held in memory and do not replace saved preferences until **Restart** applies them. There is no separate pending-settings storage key. **Exit** reloads the same URL, so pending edits are discarded and the last applied/saved configuration is shown on the Welcome Screen; game history and unrelated browser storage are retained.

Data is local to the browser profile and is not synchronized to a server. Clearing browser site data removes these settings and history.

## Project structure

| File | Responsibility |
|---|---|
| `index.html` | Game controls, pending settings menus, status indicators, Welcome Screen configuration, Rules page, result dialog, and history markup |
| `css/style.css` | Base page, canvas, responsive Welcome Screen and Rules page, pending notices, and game-interface styles |
| `js/logic.js` | Three.js setup, active/pending configuration, game rules, AI, input, history, animations, Rules-page navigation, and responsive camera |
| `js/board.js` | Board geometry, explicit board-theme application, theme palettes, perimeter scenery, and theme-specific delivery characters |
| `js/tokens.js` | 3D token model builders and explicit distinct-token configuration application |
| `js/rendering/quality.js` | Device-aware rendering profiles and explicit quality application |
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
