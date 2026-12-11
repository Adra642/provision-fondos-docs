/**
 * Copies code excerpts from the main repository at a fixed commit into src/data/snippets.json,
 * so the site never drifts from what it links to. Run: bun run extract
 */
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const SOURCE = process.env.SOURCE_REPO ?? '../provision-fondos';
const COMMIT = 'c9dd9fe2d4a77494c9dd86aa3d5d0b08c5c25c68';
const REPO_URL = 'https://github.com/Adra642/provision-fondos';

interface Definition {
  file: string;
  /** Text contained in the first line of the excerpt. */
  from: string;
  /** The excerpt ends at the first later line equal to this (ignoring trailing space). */
  to: string;
  /** Lines containing any of these are highlighted. */
  mark?: string[];
}

const api = 'apps/api/src';
const web = 'apps/web/src';

const definitions: Record<string, Definition> = {
  // Authentication
  verifier: { file: `${api}/auth/supabase-token.verifier.ts`, from: 'export class SupabaseTokenVerifier', to: '}', mark: ['createRemoteJWKSet(', 'issuer: this.issuer', 'audience: \'authenticated\''] },
  guards: { file: `${api}/auth/auth.guards.ts`, from: 'export class RolesGuard', to: '}', mark: ['!required || required.length === 0', 'Role.Pending', '!required.some'] },
  roles: { file: `${api}/auth/roles.service.ts`, from: 'resolve(facts: RoleFacts)', to: '  }', mark: ['PersonStatus.Active', '!facts.isAdmin', 'Role.Pending'] },
  scope: { file: `${api}/auth/read-scope.policy.ts`, from: 'export function readScopeFor', to: '}', mark: ['kind: \'requester\'', 'excludeStatuses', 'origin: ObservationOrigin.Control'] },
  signUp: { file: `${web}/auth/auth.ts`, from: 'async signUp(email, password)', to: '    },', mark: ['client.auth.signUp', 'already_registered'] },
  resolveUser: { file: `${api}/auth/auth.service.ts`, from: 'async resolveUser(', to: '  }', mark: ['linkByEmail', 'createPending', 'ConflictException'] },
  updateParameter: { file: `${api}/modules/catalogs/catalogs.service.ts`, from: 'async updateParameter(', to: '  }', mark: ['isValidParameterValue', 'NotFoundException'] },
  // Funds request
  reqCreate: { file: `${api}/modules/requests/requests.service.ts`, from: 'async create(user: CurrentUser', to: '  }', mark: ['managerId', 'assertRules', 'runInTransaction'] },
  reqCreateTx: { file: `${api}/modules/requests/requests.repository.ts`, from: 'async create(data', to: '  }', mark: ['addHistory'] },
  requestTable: { file: `${api}/modules/requests/request-transitions.ts`, from: 'export const REQUEST_TRANSITIONS', to: '];' },
  actors: { file: `${api}/common/workflow/actors.ts`, from: 'export function isActor', to: '}' },
  run: { file: `${api}/modules/requests/requests.service.ts`, from: 'private async run(', to: '  }', mark: ['runInTransaction', 'tx.lock(', 'isActor(', 'canMoveFrom(', 'addHistory'] },
  reqPerform: { file: `${api}/modules/requests/requests.service.ts`, from: 'await this.run(user, id, action, async', to: '    });', mark: ['addObservation', 'this.authorize(', 'this.deliver('] },
  budget: { file: `${api}/modules/requests/budget-availability.policy.ts`, from: 'export class BudgetAvailabilityPolicy', to: '}', mark: ['greaterThanOrEqualTo'] },
  reqAuthorize: { file: `${api}/modules/requests/requests.service.ts`, from: 'private async authorize(', to: '  }', mark: ['budgetPolicy.check', '!result.sufficient'] },
  deliver: { file: `${api}/modules/requests/requests.service.ts`, from: 'private async deliver(', to: '  }', mark: ['createSettlement', 'maxSettlementDate:'] },
  openSettlement: { file: `${api}/common/workflow/workflow-log.ts`, from: 'export async function openSettlement', to: '}', mark: ['db.settlement.create'] },
  runAction: { file: `${web}/components/action.ts`, from: 'export function runAction', to: '}', mark: ['control.disabled = true', 'setBusy(busy, true)', 'actionErrorText'] },
  // Settlement
  lineBuild: { file: `${api}/modules/settlements/settlements.service.ts`, from: 'private async buildLine(', to: '  }', mark: ['vat.greaterThan', 'documentType.hasVat', 'documentType.isRefund'] },
  receipt: { file: `${api}/modules/settlements/settlements.service.ts`, from: 'async uploadReceipt(', to: '  }', mark: ['detectReceiptType', 'lockEditable', 'removeQuietly'] },
  canEditLines: { file: `${api}/modules/settlements/settlement-transitions.ts`, from: 'export function canEditLines', to: '}' },
  submittable: { file: `${api}/modules/settlements/settlements.service.ts`, from: 'private async assertSubmittable', to: '  }', mark: ['countActiveLines', 'assertWithinLimit'] },
  setPerform: { file: `${api}/modules/settlements/settlements.service.ts`, from: 'async perform(', to: '  }', mark: ['assertSubmittable', 'addObservation', 'createNext'] },
  settlementTable: { file: `${api}/modules/settlements/settlement-transitions.ts`, from: 'export const SETTLEMENT_TRANSITIONS', to: '];', mark: ['setsOrigin', 'origin: Area', 'origin: Control'] },
  resolve: { file: `${api}/modules/settlements/settlement-transitions.ts`, from: 'export function resolveTransition', to: '}', mark: ['kind: \'forbidden\'', 'kind: \'wrong-state\''] },
  rejectLine: { file: `${api}/modules/settlements/settlements.service.ts`, from: 'async rejectLine(', to: '  }', mark: ['isActor(\'CONTROL\'', 'SentToControl'] },
  setAuthorize: { file: `${api}/modules/settlements/settlements.service.ts`, from: 'async authorize(', to: '  }', mark: ['runInTransaction', 'closeSettlement'] },
  close: { file: `${api}/modules/settlements/closing/authorize.ts`, from: 'export async function closeSettlement', to: '}', mark: ['assertWithinLimit', 'lockBudgetLine', 'addUsed', 'createEntries', 'createAdjustment'] },
  strategy: { file: `${api}/modules/settlements/closing/adjustment.ts`, from: 'export function selectAdjustment', to: '}' },
  entries: { file: `${api}/modules/accounting/accounting-entries.ts`, from: 'export function buildClosingEntries', to: '}', mark: ['assertBalanced'] },
  // Router
  routeContext: { file: `${web}/router/router.ts`, from: 'export interface RouteContext', to: '}' },
  viewTypes: { file: `${web}/router/router.ts`, from: 'export type ViewCleanup', to: 'export type Guard = (context: RouteContext) => string | null;' },
  routeShape: { file: `${web}/router/router.ts`, from: 'export interface Route {', to: '}' },
  routerApi: { file: `${web}/router/router.ts`, from: 'export interface Router {', to: '}' },
  routerOptions: { file: `${web}/router/router.ts`, from: 'interface Options {', to: 'const MAX_REDIRECTS = 5;' },
  match: { file: `${web}/router/router.ts`, from: 'const match = (path: string)', to: '  };', mark: ['entry.regex.exec', 'decodeURIComponent'] },
  navigate: { file: `${web}/router/router.ts`, from: 'navigate(path, navOptions)', to: '    },', mark: ['replaceState', 'pushState', 'render(path)'] },
  render: { file: `${web}/router/router.ts`, from: 'const render = (rawPath: string', to: '  };', mark: ['guard(context)', 'MAX_REDIRECTS', 'cleanup?.()', 'cleanup = view('] },
  compile: { file: `${web}/router/router.ts`, from: 'function compile(pattern', to: '}', mark: ['startsWith(\':\')', 'new RegExp'] },
  click: { file: `${web}/router/router.ts`, from: 'const onClick = (event: MouseEvent)', to: '  };', mark: ['url.origin', 'event.preventDefault()', 'router.navigate('] },
  webGuards: { file: `${web}/router/guards.ts`, from: 'export function createGuards', to: '}', mark: ['return \'/login\'', '\'/sin-acceso\''] },
  routes: { file: `${web}/app.ts`, from: 'path: \'/solicitudes\',', to: '    },', mark: ['guards:'] },
  refresh: { file: `${web}/app.ts`, from: 'let previous = session.store.get().status;', to: '  });', mark: ['router.refresh()'] },
  store: { file: `${web}/store/store.ts`, from: 'export function createStore', to: '}', mark: ['listeners.add', 'listener(state)'] },
  // Tests
  testTable: { file: `${api}/modules/requests/request-transitions.spec.ts`, from: 'describe(\'request transition table\'', to: '});' },
  testRoles: { file: `${api}/auth/roles.service.spec.ts`, from: 'it(\'does not make an admin a General user', to: '  });' },
  testRouter: { file: `${web}/router/router.test.ts`, from: 'it(\'intercepts same-origin link clicks', to: '  });' },
  testToken: { file: 'apps/api/test/auth.spec.ts', from: 'it(\'ignores role claims inside the token\'', to: '  });' },
  testDenied: { file: 'apps/api/test/requests.spec.ts', from: 'it(\'answers 403 when the caller is not the actor', to: '    });', mark: ['toBe(403)', 'toBe(404)'] },
  e2eFlow: { file: 'e2e/happy-path.spec.ts', from: 'const manager = await as(USERS.manager);', to: '  await expect(fact(treasury, \'Estado\')).toHaveText(\'Entregada\');' },
  e2eActor: { file: 'e2e/support.ts', from: '/** `as(email)` gives a signed-in page', to: '});' },
  e2eDenied: { file: 'e2e/access-denied.spec.ts', from: 'test("another person\'s request is not readable"', to: '});', mark: ['No encontrado', 'toHaveCount(0)'] },
};

function extract(id: string, definition: Definition) {
  const content = execFileSync('git', ['-C', SOURCE, 'show', `${COMMIT}:${definition.file}`], {
    encoding: 'utf8',
  });
  const lines = content.split('\n');
  const start = lines.findIndex((line) => line.includes(definition.from));
  if (start < 0) throw new Error(`${id}: start anchor not found`);
  const end = lines.findIndex((line, i) => i > start && line.trimEnd() === definition.to);
  if (end < 0) throw new Error(`${id}: end anchor not found`);
  const excerpt = lines.slice(start, end + 1);
  const indent = Math.min(
    ...excerpt.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length),
  );
  const code = excerpt.map((line) => line.slice(indent));
  return {
    file: definition.file,
    code: code.join('\n'),
    marked: code.flatMap((line, i) =>
      definition.mark?.some((text) => line.includes(text)) ? [i + 1] : [],
    ),
    url: `${REPO_URL}/blob/${COMMIT}/${definition.file}#L${start + 1}-L${end + 1}`,
  };
}

const snippets = Object.fromEntries(
  Object.entries(definitions).map(([id, definition]) => [id, extract(id, definition)]),
);
writeFileSync('src/data/snippets.json', `${JSON.stringify(snippets, null, 2)}\n`);
console.log(`${Object.keys(snippets).length} excerpts written`);
