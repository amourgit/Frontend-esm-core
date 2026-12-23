import { unavailable } from '../../domain/errors';
import type { RhPorts } from '../ports';

/**
 * Source HTTP réservée pour le branchement backend. Les services RH ne sont pas
 * encore exposés : ce port échoue explicitement plutôt que de simuler des données.
 */
export async function createHttpRhPorts(): Promise<RhPorts> {
  throw unavailable('La source de données RH HTTP n’est pas encore disponible');
}
