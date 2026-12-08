#!/usr/bin/env node
/**
 * Lecture des chemins EGEN_* (EGEN_SPA_PATH, EGEN_API_URL, …).
 *
 * Ces valeurs ne sont JAMAIS codées en dur dans le code : elles viennent
 * exclusivement des variables d'environnement, chargées depuis `.env`
 * (ou `.env.production`) par l'outil concerné. Une variable absente ou
 * vide arrête le démarrage avec un message explicite — pas de repli
 * silencieux sur une valeur par défaut.
 */

const trim = (s) => s.replace(/\/+$/, '');

/**
 * @param {NodeJS.ProcessEnv | Record<string, string | undefined>} env
 * @param {string} key ex. 'EGEN_SPA_PATH'
 * @returns {string} le chemin sans slash final
 */
export function egenPath(env, key) {
  const raw = env[key];
  const value = typeof raw === 'string' ? trim(raw.trim()) : '';
  if (!value) {
    console.error(
      `[egen] ${key} est obligatoire mais n'est pas définie. ` +
        `La définir dans .env (ou .env.production) à la racine du projet, ou dans l'environnement.`,
    );
    process.exit(1);
  }
  return value;
}
