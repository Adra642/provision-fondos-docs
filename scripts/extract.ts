/**
 * Copies code excerpts from the main repository at a fixed commit into src/data/snippets.json,
 * so the site never drifts from what it links to. Run: bun run extract
 */
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const SOURCE = process.env.SOURCE_REPO ?? '../provision-fondos';
const COMMIT = '27eeb7bdd84f1a3ade09bb31b5a6afd186f88c64';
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
  verifier: {
    file: `${api}/auth/supabase-token.verifier.ts`,
    from: 'export class SupabaseTokenVerifier',
    to: '}',
    mark: ['createRemoteJWKSet(', 'issuer: this.issuer', "audience: 'authenticated'"],
  },
  guards: {
    file: `${api}/auth/auth.guards.ts`,
    from: 'export class RolesGuard',
    to: '}',
    mark: ['!required || required.length === 0', 'Role.Pending', '!required.some'],
  },
  roles: {
    file: `${api}/auth/roles.service.ts`,
    from: 'resolve(facts: RoleFacts)',
    to: '  }',
    mark: ['PersonStatus.Active', '!facts.isAdmin', 'Role.Pending'],
  },
  scope: {
    file: `${api}/auth/read-scope.policy.ts`,
    from: 'export function readScopeFor',
    to: '}',
    mark: ["kind: 'requester'", 'excludeStatuses', 'origin: ObservationOrigin.Control'],
  },
  requestTable: {
    file: `${api}/modules/requests/request-transitions.ts`,
    from: 'export const REQUEST_TRANSITIONS',
    to: '];',
  },
  settlementTable: {
    file: `${api}/modules/settlements/settlement-transitions.ts`,
    from: 'export const SETTLEMENT_TRANSITIONS',
    to: '];',
    mark: ['setsOrigin', 'origin: Area', 'origin: Control'],
  },
  resolve: {
    file: `${api}/modules/settlements/settlement-transitions.ts`,
    from: 'export function resolveTransition',
    to: '}',
    mark: ["kind: 'forbidden'", "kind: 'wrong-state'"],
  },
  run: {
    file: `${api}/modules/requests/requests.service.ts`,
    from: 'private async run(',
    to: '  }',
    mark: ['runInTransaction', 'tx.lock(', 'isActor(', 'canMoveFrom(', 'addHistory'],
  },
  render: {
    file: `${web}/router/router.ts`,
    from: 'const render = (rawPath: string',
    to: '  };',
    mark: ['guard(context)', 'MAX_REDIRECTS', 'cleanup?.()', 'cleanup = view('],
  },
  compile: {
    file: `${web}/router/router.ts`,
    from: 'function compile(pattern',
    to: '}',
    mark: ["startsWith(':')", 'new RegExp'],
  },
  click: {
    file: `${web}/router/router.ts`,
    from: 'const onClick = (event: MouseEvent)',
    to: '  };',
    mark: ['url.origin', 'event.preventDefault()', 'router.navigate('],
  },
  webGuards: {
    file: `${web}/router/guards.ts`,
    from: 'export function createGuards',
    to: '}',
    mark: ["return '/login'", "'/sin-acceso'"],
  },
  routes: {
    file: `${web}/app.ts`,
    from: "path: '/solicitudes',",
    to: '    },',
    mark: ['guards:'],
  },
  refresh: {
    file: `${web}/app.ts`,
    from: 'let previous = session.store.get().status;',
    to: '  });',
    mark: ['router.refresh()'],
  },
  testTable: {
    file: `${api}/modules/requests/request-transitions.spec.ts`,
    from: "describe('request transition table'",
    to: '});',
  },
  testRoles: {
    file: `${api}/auth/roles.service.spec.ts`,
    from: "it('does not make an admin a General user",
    to: '  });',
  },
  testRouter: {
    file: `${web}/router/router.test.ts`,
    from: "it('intercepts same-origin link clicks",
    to: '  });',
  },
  testToken: {
    file: 'apps/api/test/auth.spec.ts',
    from: "it('ignores role claims inside the token'",
    to: '  });',
  },
  e2eFlow: {
    file: 'e2e/happy-path.spec.ts',
    from: "const manager = await as(USERS.manager);",
    to: "  await expect(fact(treasury, 'Estado')).toHaveText('Entregada');",
  },
  e2eActor: {
    file: 'e2e/support.ts',
    from: '/** `as(email)` gives a signed-in page',
    to: '});',
  },
  e2eDenied: {
    file: 'e2e/access-denied.spec.ts',
    from: "test('the API refuses what the interface hides'",
    to: '});',
    mark: ['toBe(401)', 'toBe(403)', 'toBe(404)', 'toBe(409)'],
  },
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
