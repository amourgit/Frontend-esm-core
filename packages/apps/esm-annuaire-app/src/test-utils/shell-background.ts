import { act } from '@testing-library/react';
import { renderPageBackground } from '@egen/ui-kit/internal';

// Stand-in du shell : monte l'arrière-plan global dans un hôte SÉPARÉ de l'app, avec le vrai
// `renderPageBackground` du styleguide (équivalent des éléments `page.fond.*` de RegionsRoot).
// Le fond déclaré par <PageBackground> dans l'app doit y apparaître — à travers deux racines React distinctes.
export async function mountShellBackground() {
  const host = document.createElement('div');
  host.id = 'test-shell-background-host';
  document.body.appendChild(host);
  await act(async () => renderPageBackground(host));
  return host;
}
