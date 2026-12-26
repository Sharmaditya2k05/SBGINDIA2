import type { ActorType } from '../constants/enums';

export type ReasonRule = 'required' | 'optional' | 'none';

export interface TransitionRule<S extends string> {
  readonly to: S;
  /** Who may perform this edge. Several rules may share the same `to` with different actors/reason rules. */
  readonly actors: readonly ActorType[];
  readonly reason: ReasonRule;
}

export type TransitionTable<S extends string> = Readonly<Record<S, readonly TransitionRule<S>[]>>;

export type TransitionFailureCode =
  'NO_CHANGE' | 'TERMINAL' | 'NOT_ALLOWED' | 'ACTOR_NOT_ALLOWED' | 'REASON_REQUIRED';

export type TransitionResult<S extends string> =
  | { readonly ok: true; readonly rule: TransitionRule<S> }
  | {
      readonly ok: false;
      readonly code: TransitionFailureCode;
      readonly message: string;
      /** Targets this actor *could* move to from the current state (for UI + error details). */
      readonly allowed: readonly S[];
    };

export interface StateMachine<S extends string> {
  readonly states: readonly S[];
  isTerminal: (state: S) => boolean;
  /** Edges available to an actor from a state (deduplicated by target). */
  allowed: (from: S, actor: ActorType) => readonly TransitionRule<S>[];
  validate: (input: {
    from: S;
    to: S;
    actor: ActorType;
    reason?: string | null;
  }) => TransitionResult<S>;
}

export function createStateMachine<S extends string>(
  table: TransitionTable<S>,
  labels: Readonly<Record<S, string>>,
  noun: string,
): StateMachine<S> {
  const states = Object.keys(table) as S[];
  const edges = (from: S): readonly TransitionRule<S>[] => table[from];

  const allowed: StateMachine<S>['allowed'] = (from, actor) => {
    const seen = new Set<S>();
    return edges(from).filter((rule) => {
      if (!rule.actors.includes(actor) || seen.has(rule.to)) return false;
      seen.add(rule.to);
      return true;
    });
  };

  return {
    states,
    isTerminal: (state) => edges(state).length === 0,
    allowed,
    validate: ({ from, to, actor, reason }) => {
      const reachable = allowed(from, actor).map((rule) => rule.to);
      const fail = (code: TransitionFailureCode, message: string): TransitionResult<S> => ({
        ok: false,
        code,
        message,
        allowed: reachable,
      });

      if (from === to)
        return fail('NO_CHANGE', `This ${noun} is already ${labels[from].toLowerCase()}.`);
      if (edges(from).length === 0) {
        return fail(
          'TERMINAL',
          `This ${noun} is ${labels[from].toLowerCase()} and can no longer be changed.`,
        );
      }
      const candidates = edges(from).filter((rule) => rule.to === to);
      if (candidates.length === 0) {
        return fail(
          'NOT_ALLOWED',
          `A ${noun} that is ${labels[from].toLowerCase()} cannot be moved to ${labels[to].toLowerCase()}.`,
        );
      }
      const rule = candidates.find((candidate) => candidate.actors.includes(actor));
      if (!rule) {
        return fail(
          'ACTOR_NOT_ALLOWED',
          `You are not allowed to move this ${noun} to ${labels[to].toLowerCase()}.`,
        );
      }
      if (rule.reason === 'required' && (reason ?? '').trim() === '') {
        return fail(
          'REASON_REQUIRED',
          `A reason is required to move this ${noun} to ${labels[to].toLowerCase()}.`,
        );
      }
      return { ok: true, rule };
    },
  };
}
