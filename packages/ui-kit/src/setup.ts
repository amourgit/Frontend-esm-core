import { defineConfigSchema } from '@egen-civitas/esm-config';
import { registerModal } from '@egen-civitas/esm-extensions';
import { getSyncLifecycle } from '@egen-civitas/esm-react-utils';
import { setupBranding } from './registry/new-york-v4/lib/brand';
import { esmStyleGuideSchema } from './registry/new-york-v4/lib/config-schema';
import { applyBootTheme } from './theme/boot';
import { setupEmptyCard } from './registry/new-york-v4/feedback/empty-card/empty-card-registration';
import { setupIcons } from './registry/new-york-v4/media/icons/icon-registration';
import { setupPictograms } from './registry/new-york-v4/media/pictograms/pictogram-registration';
import { flushSvgs } from './registry/new-york-v4/lib/svg-utils';
import Workspace2ClosePromptModal from './registry/new-york-v4/workspaces/workspaces2/workspace2-close-prompt.modal';

defineConfigSchema('@egen-civitas/esm-styleguide', esmStyleGuideSchema);
setupBranding();
applyBootTheme();
setupIcons();
setupPictograms();
setupEmptyCard();
flushSvgs();

registerModal({
  name: 'workspace2-close-prompt',
  moduleName: '@egen-civitas/esm-styleguide',
  load: getSyncLifecycle(Workspace2ClosePromptModal, {
    featureName: 'workspace2-close-prompt',
    moduleName: '@egen-civitas/esm-styleguide',
  }),
});
