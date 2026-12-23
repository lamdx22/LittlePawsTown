import { registerFalconGame } from './falcon-game';
import { game } from './game';

// Hand the game to the Falcon SDK: registerFalconGame boots the SDK, loads the
// save, enters the saved level and logs every level (log_level) from the
// FalconGame contract the game implements in ./game.ts. The same code runs in
// development and in the published build. Nothing else belongs in this file.
registerFalconGame(game);
