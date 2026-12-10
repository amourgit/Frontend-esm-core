import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate, sectionIndex } from '../packages/ui-kit/scripts/migrate-autres.mjs';

const index = sectionIndex();

test('réécrit un ancien import vers sa section', () => {
  const { code, unresolved } = migrate("import { Button } from '@egen-civitas/ui-kit/components/autres/button';", index);
  assert.equal(code, "import { Button } from '@egen-civitas/ui-kit/components/ui/button';");
  assert.deepEqual(unresolved, []);
});

test('signale un nom inconnu sans le modifier', () => {
  const input = "import x from '@egen-civitas/ui-kit/components/autres/inexistant';";
  assert.deepEqual(migrate(input, index), { code: input, unresolved: ['inexistant'] });
});

test('migre aussi l’ancien nom de scope sans le changer', () => {
  const { code } = migrate("import x from '@egen/ui-kit/components/autres/button';", index);
  assert.equal(code, "import x from '@egen/ui-kit/components/ui/button';");
});
