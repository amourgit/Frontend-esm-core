import React, { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { RhDataProvider } from './shared/rh-data.context';
import { RhLoading } from './shared/rh-page-state';

const HomePage = React.lazy(() => import('./features/home/home-page.component'));
const MoiPage = React.lazy(() => import('./features/moi/moi-page.component'));
const OrganisationPage = React.lazy(() => import('./features/organisation/organisation-page.component'));
const PersonnesPage = React.lazy(() => import('./features/personnel/personnel-page.component'));
const PersonDetailPage = React.lazy(() => import('./features/personnel/fiche/fiche-page.component'));
const PersonCreatePage = React.lazy(() => import('./features/personnel/person-create-page.component'));
const PostesPage = React.lazy(() => import('./features/postes/postes-page.component'));
const PosteDetailPage = React.lazy(() => import('./features/postes/poste-detail-page.component'));
const EmploisPage = React.lazy(() => import('./features/emplois/emplois-page.component'));
const MetiersPage = React.lazy(() => import('./features/metiers/metiers-page.component'));
const CongesPage = React.lazy(() => import('./features/conges/conges-page.component'));
const ValidationsPage = React.lazy(() => import('./features/validations/validations-page.component'));
const EquipePage = React.lazy(() => import('./features/equipe/equipe-page.component'));
const TempsPage = React.lazy(() => import('./features/temps/temps-page.component'));
const PlanningPage = React.lazy(() => import('./features/temps/planning-page.component'));
const ConfigurationPage = React.lazy(() => import('./features/temps/configuration-page.component'));
const RulesPage = React.lazy(() => import('./features/temps/rules-page.component'));
const EvenementsPresencePage = React.lazy(
  () => import('./features/evenements-presence/evenements-presence-page.component'),
);
const BilanPage = React.lazy(() => import('./features/bilan/bilan-page.component'));
const BilanDayDetailPage = React.lazy(() => import('./features/bilan/day-detail-page.component'));
const RecrutementPage = React.lazy(() => import('./features/recrutement/recrutement-page.component'));
const BesoinsPage = React.lazy(() => import('./features/recrutement/besoins-page.component'));
const SuiviPage = React.lazy(() => import('./features/recrutement/suivi-page.component'));
const PerformancePage = React.lazy(() => import('./features/performance/performance-page.component'));
const ParcoursPage = React.lazy(() => import('./features/parcours/parcours-page.component'));
const ReglagesPage = React.lazy(() => import('./features/reglages/reglages-page.component'));
const FormationsPage = React.lazy(() => import('./features/formations/formations-page.component'));
const RecordsPage = React.lazy(() => import('./features/dossiers/records-page.component'));
const MobilitePage = React.lazy(() => import('./features/mobilite/mobilite-page.component'));
const AppelsPage = React.lazy(() => import('./features/mobilite/appels-page.component'));
const ReorganisationPage = React.lazy(() => import('./features/mobilite/reorganisation-page.component'));
const MovementNewPage = React.lazy(() => import('./features/mobilite/movement-new-page.component'));
const MovementDetailPage = React.lazy(() => import('./features/mobilite/movement-detail-page.component'));
const MobilitySettingsPage = React.lazy(() => import('./features/mobilite/mobility-settings-page.component'));
const EmployeeFilePage = React.lazy(() => import('./features/dossiers/explorateur/employee-file-page.component'));
const RapportsPage = React.lazy(() => import('./features/rapports/rapports-page.component'));

// ======================================================================//  ROOT — Application RH
//
//  Regroupement fonctionnel selon docs/rh/Structure-org.md :
//  domaines métier (personnel, temps, recrutement, parcours, performance,
//  administration, organisation, pilotage), espaces utilisateurs et
//  services transversaux. Le détail est porté par les groupes de
//  routes.json (slot topbar-nav-slot).
// ======================================================================
const Root: React.FC = () => (
  <BrowserRouter basename={window.getEgenSpaBase()}>
    <RhDataProvider>
      <Suspense
        fallback={
          <div className="p-6">
            <RhLoading />
          </div>
        }
      >
        <Routes>
          <Route path="rh" element={<HomePage />} />
          <Route path="rh/moi" element={<MoiPage />} />
          <Route path="rh/organisation" element={<OrganisationPage />} />
          <Route path="rh/personnes" element={<PersonnesPage />} />
          <Route path="rh/personnes/gestion" element={<PersonCreatePage />} />
          <Route path="rh/personnes/:id" element={<PersonDetailPage />} />
          <Route path="rh/personnes/:id/:tab" element={<PersonDetailPage />} />
          <Route path="rh/emplois" element={<EmploisPage />} />
          <Route path="rh/metiers" element={<MetiersPage />} />
          <Route path="rh/postes" element={<PostesPage />} />
          <Route path="rh/postes/:id" element={<PosteDetailPage />} />
          <Route path="rh/conges" element={<CongesPage />} />
          <Route path="rh/validations" element={<ValidationsPage />} />
          <Route path="rh/equipe" element={<EquipePage />} />
          <Route path="rh/temps" element={<TempsPage />} />
          <Route path="rh/temps/planning" element={<PlanningPage />} />
          <Route path="rh/temps/configuration" element={<ConfigurationPage />} />
          <Route path="rh/temps/regles" element={<RulesPage />} />
          <Route path="rh/evenements-presence" element={<EvenementsPresencePage />} />
          <Route path="rh/bilan" element={<BilanPage />} />
          <Route path="rh/bilan/:employmentId" element={<BilanDayDetailPage />} />
          <Route path="rh/recrutement" element={<RecrutementPage />} />
          <Route path="rh/recrutement/besoins" element={<BesoinsPage />} />
          <Route path="rh/recrutement/suivi" element={<SuiviPage />} />
          <Route path="rh/performance" element={<PerformancePage />} />
          <Route path="rh/parcours" element={<ParcoursPage />} />
          <Route path="rh/reglages" element={<ReglagesPage />} />
          <Route path="rh/formations" element={<FormationsPage />} />
          <Route path="rh/frais" element={<RecordsPage key="frais" domain="frais" />} />
          <Route path="rh/dossier-employe" element={<EmployeeFilePage />} />
          <Route path="rh/relations" element={<RecordsPage key="relations" domain="relations" />} />
          <Route path="rh/mobilite" element={<MobilitePage />} />
          <Route path="rh/mobilite/nouveau" element={<MovementNewPage />} />
          <Route path="rh/mobilite/parametrage" element={<MobilitySettingsPage />} />
          <Route path="rh/mobilite/appels" element={<AppelsPage />} />
          <Route path="rh/mobilite/reorganisations" element={<ReorganisationPage />} />
          <Route path="rh/mobilite/:id" element={<MovementDetailPage />} />
          <Route path="rh/rapports" element={<RapportsPage />} />
          <Route path="rh/*" element={<HomePage />} />
        </Routes>
      </Suspense>
    </RhDataProvider>
  </BrowserRouter>
);

export default Root;
