import type { MongoAbility } from '@casl/ability';
import type { Action } from '../enums/action.enum.js';
import type { Subject } from '../enums/subject.enum.js';

type AppAbility = MongoAbility<[Action, Subject]>;

/**
 * Class-based policy handler
 */
export interface IPolicyHandler {
  handle(ability: AppAbility): boolean;
}

/**
 * Functional policy handler (lambda syntax desteği)
 */
export type PolicyHandlerCallback = (ability: AppAbility) => boolean;

/**
 * Policy handler — class veya function olabilir.
 */
export type PolicyHandler = IPolicyHandler | PolicyHandlerCallback;
