import type { DomainDependencies } from './DomainDependencies';
import { toGameDisplayModel, type GameDisplayModel } from './GameDisplayModel';
import type { GameState } from './GameState';

export interface DomainCommand {
  readonly type: string;
}

type CommandExecution<State> =
  | { readonly accepted: true; readonly state: State }
  | { readonly accepted: false; readonly reason: string };

export type CommandResult =
  | { readonly accepted: true }
  | { readonly accepted: false; readonly reason: string };

type CommandHandler<State extends GameState, Command extends DomainCommand> = (
  state: State,
  command: Command,
  dependencies: DomainDependencies,
) => CommandExecution<State>;

export type CommandHandlers<
  State extends GameState,
  Command extends DomainCommand,
> = {
  readonly [Type in Command['type']]: CommandHandler<
    State,
    Extract<Command, { readonly type: Type }>
  >;
};

export interface GameController<Command extends DomainCommand> {
  dispatch(command: Command): CommandResult;
  getDisplayModel(): GameDisplayModel;
}

export interface GameControllerOptions<State extends GameState, Command extends DomainCommand> {
  /** A narrow escape hatch for presentation-completion commands while gameplay is inactive. */
  readonly canDispatchWhileInactive?: (state: State, command: Command) => boolean;
  /** Keeps runtime-owned side-effect boundaries synchronized without exposing canonical state to scenes. */
  readonly onStateCommitted?: (state: State, command: Command) => void;
}

/**
 * Scene and UI code can only dispatch commands registered by the owning domain
 * slice. State replacement remains inside the command handlers.
 */
export function createGameController<
  State extends GameState,
  Command extends DomainCommand,
>(
  initialState: State,
  handlers: CommandHandlers<State, Command>,
  dependencies: DomainDependencies,
  toDisplayModel: (state: State) => GameDisplayModel = toGameDisplayModel,
  options: GameControllerOptions<State, Command> = {},
): GameController<Command> {
  let state = initialState;

  return {
    dispatch(command) {
      if (state.status !== 'active' && options.canDispatchWhileInactive?.(state, command) !== true) {
        return { accepted: false, reason: 'game-over' };
      }
      const handler = handlers[command.type as Command['type']] as CommandHandler<
        State,
        Command
      >;
      const result = handler(state, command, dependencies);

      if (result.accepted) {
        state = result.state;
        options.onStateCommitted?.(state, command);
        return { accepted: true };
      }

      return result;
    },
    getDisplayModel: () => toDisplayModel(state),
  };
}
