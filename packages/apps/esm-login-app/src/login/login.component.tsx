import '../tailwind.tw.css';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader, Lock, User } from 'lucide-react';
import {
  applyDevAuthBypassForLogin,
  interpolateUrl,
  navigate as egenNavigate,
  refetchCurrentUser,
  useConfig,
  useConnectivity,
  useSession,
} from '@egen-civitas/esm-framework';
import { getThemeMode } from '@egen-civitas/esm-theme';
import { type ConfigSchema } from '../config-schema';
import { oidcPasswordLogin, oidcPopupLogin, startOidcRedirect } from '../oidc/keycloak-auth';
import { cn } from '../utils/cn';
import { Input } from '@egen/ui-kit/components/ui/input';
import { BlurFade } from './ui/blur-fade.component';
import { Confetti, type ConfettiRef } from './ui/confetti.component';
import { GlassButton } from './ui/glass-button.component';
import { GradientBackground } from './ui/gradient-background.component';
import { LoginAnnouncements } from './login-announcements.component';
import { LoginLogo } from './login-logo.component';
import { LoginStatusModal, type LoginModalStatus } from './login-status-modal.component';

export interface LoginReferrer {
  referrer?: string;
}

/** Délai (ms) d'affichage du succès (confettis) avant la redirection. */
const SUCCESS_REDIRECT_DELAY_MS = 900;

const titleClassName = 'font-serif text-4xl font-light tracking-tight text-balance text-foreground sm:text-5xl';
const floatingLabelClassName = 'absolute -top-6 left-4 z-10 text-xs font-semibold text-muted-foreground';

const Login: React.FC = () => {
  const {
    announcements = [],
    background = { image: '', color: '' },
    showPasswordOnSeparateScreen,
    provider: loginProvider,
    links: loginLinks,
  } = useConfig<ConfigSchema>();

  const isLoginEnabled = useConnectivity();
  const { t } = useTranslation();
  const { user, authenticated } = useSession();
  const location = useLocation() as unknown as Omit<Location, 'state'> & {
    state: LoginReferrer;
  };
  const navigate = useNavigate();

  const [errorMessage, setErrorMessage] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [modalStatus, setModalStatus] = useState<LoginModalStatus>('closed');
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);
  const confettiRef = useRef<ConfettiRef>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const silentSsoTriedRef = useRef(false);

  const twoStep = !!showPasswordOnSeparateScreen;
  const passwordRevealed = !twoStep || showPasswordField;
  const hasUsername = username.trim().length > 0;
  const hasPassword = password.length > 0;

  // La page nue (sans TopBar, rails ni footer) vient de l'ossature : les régions de la coque portent la règle de
  // route `notRoute: /login*` (esm-layout-app). Plus d'attribut à poser ici.
  // La page de login force le mode sombre pour son propre branding, quel
  // que soit le mode choisi par l'utilisateur ailleurs dans l'app.
  //
  // Au démontage, on NE DOIT PAS simplement retirer la classe `dark` :
  // `<html>` passerait en clair après la navigation login → home, même si
  // l'utilisateur est en sombre, jusqu'à un rafraîchissement manuel. On restaure
  // le mode RÉEL du runtime de thème (source de vérité unique).
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark');
    return () => {
      root.classList.toggle('dark', (getThemeMode() ?? 'dark') === 'dark');
    };
  }, []);

  useEffect(() => () => clearTimeout(redirectTimerRef.current), []);

  // Cible de redirection post-login : lien configuré, sinon la home du SPA.
  // Un éventuel referrer (state de navigation) a priorité.
  const resolveSuccessTarget = useCallback(() => {
    let to = loginLinks?.loginSuccess || '${egenSpaBase}/';
    const referrer = location?.state?.referrer;
    if (referrer) {
      to = referrer.startsWith('/') ? `\${egenSpaBase}${referrer}` : referrer;
    }
    return to;
  }, [loginLinks, location]);

  // Session déjà authentifiée (ex. retour sur /login après un refresh alors
  // que les jetons OIDC sont encore valides, restaurés par le bootstrap
  // inline ou initOidcAuth) : entrer directement dans l'app au lieu d'afficher
  // le formulaire. Ignoré pendant un login en cours et après un succès
  // (la redirection différée du formulaire gère alors la navigation).
  useEffect(() => {
    if (!authenticated || isLoggingIn || modalStatus !== 'closed') {
      return;
    }
    egenNavigate({ to: resolveSuccessTarget() });
  }, [authenticated, isLoggingIn, modalStatus, resolveSuccessTarget]);

  useEffect(() => {
    if (!user) {
      if (loginProvider.type === 'oauth2' || loginProvider.type === 'custom') {
        egenNavigate({ to: loginProvider.loginUrl });
      } else if (!username && location.pathname === '/login/confirm') {
        navigate('/login');
      }
    }
  }, [username, navigate, location, user, loginProvider]);

  // Flow OIDC 'redirect' : tentative de SSO silencieux (prompt=none dans une
  // iframe cachée) au premier affichage du login. Si le fournisseur a une
  // session, l'utilisateur entre sans rien voir ; sinon la page reste telle
  // quelle et le bouton SSO ci-dessous fait la redirection interactive.
  const oidcRedirect = loginProvider.type === 'oidc' && loginProvider.flow === 'redirect';
  useEffect(() => {
    if (!oidcRedirect || authenticated || silentSsoTriedRef.current) return;
    silentSsoTriedRef.current = true;
    void startOidcRedirect(loginProvider, { silent: true }).catch(() => {
      // La tentative silencieuse est best-effort : le formulaire reste utilisable.
    });
  }, [oidcRedirect, authenticated, loginProvider]);

  const handleSsoLogin = useCallback(() => {
    setIsLoggingIn(true);
    setModalStatus('loading');
    const reset = () => {
      setIsLoggingIn(false);
      setModalStatus('closed');
    };
    // Succès : la session est injectée et la page poursuit comme après toute connexion.
    void oidcPopupLogin(loginProvider).then((result) => {
      if (result !== 'redirected') reset();
    }, reset);
  }, [loginProvider]);

  useEffect(() => {
    if (showPasswordOnSeparateScreen) {
      if (showPasswordField) {
        if (!passwordInputRef.current?.value) {
          passwordInputRef.current?.focus();
        }
      } else {
        usernameInputRef.current?.focus();
      }
    }
  }, [showPasswordField, showPasswordOnSeparateScreen]);

  // Succès : confettis depuis les deux coins du bas.
  useEffect(() => {
    if (modalStatus !== 'success') {
      return;
    }
    const fire = confettiRef.current?.fire;
    if (fire) {
      // Purement décoratif : un canvas indisponible ne doit jamais bloquer la connexion.
      try {
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };
        fire({ ...defaults, particleCount: 50, origin: { x: 0, y: 1 }, angle: 60 });
        fire({ ...defaults, particleCount: 50, origin: { x: 1, y: 1 }, angle: 120 });
      } catch (error) {
        console.warn('Confetti unavailable', error);
      }
    }
  }, [modalStatus]);

  const continueLogin = useCallback(() => {
    const currentUsername = usernameInputRef.current?.value?.trim();
    if (currentUsername) {
      setUsername(currentUsername);
      setShowPasswordField(true);
    } else {
      usernameInputRef.current?.focus();
    }
  }, []);

  const changeUsername = useCallback((evt: React.ChangeEvent<HTMLInputElement>) => setUsername(evt.target.value), []);
  const changePassword = useCallback((evt: React.ChangeEvent<HTMLInputElement>) => setPassword(evt.target.value), []);

  const handleGoBack = useCallback(() => {
    setShowPasswordField(false);
    setPassword('');
    setShowPasswordText(false);
  }, []);

  const closeModal = useCallback(() => {
    setModalStatus('closed');
    setErrorMessage('');
    requestAnimationFrame(() => usernameInputRef.current?.focus());
  }, []);

  const failLogin = useCallback(
    (message: string) => {
      setErrorMessage(message);
      setUsername('');
      setPassword('');
      if (showPasswordOnSeparateScreen) {
        setShowPasswordField(false);
      }
      setModalStatus('error');
    },
    [showPasswordOnSeparateScreen],
  );

  const backgroundKind = background.image ? 'image' : background.color ? 'color' : 'default';

  const containerStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (background.image) {
      return { '--login-bg-image': `url(${interpolateUrl(background.image)})` } as React.CSSProperties;
    }
    if (background.color) {
      return { '--login-bg-color': background.color } as React.CSSProperties;
    }
    return undefined;
  }, [background]);

  const handleSubmit = useCallback(
    async (evt: React.FormEvent<HTMLFormElement>) => {
      evt.preventDefault();
      evt.stopPropagation();

      const currentUsername = usernameInputRef.current?.value?.trim() || username;
      const currentPassword = passwordInputRef.current?.value || password;

      if (showPasswordOnSeparateScreen && !showPasswordField) {
        continueLogin();
        return false;
      }

      if (!currentPassword || !currentPassword.trim()) {
        passwordInputRef.current?.focus();
        return false;
      }

      try {
        setIsLoggingIn(true);
        setModalStatus('loading');

        // ── Bypass d'authentification pour développement ───────────────────────
        // Si EGEN_DEV_NO_AUTH=true, on skippe l'appel réseau et utilise une session fictive
        const bypassSession = applyDevAuthBypassForLogin();
        let sessionStore;

        if (bypassSession) {
          sessionStore = bypassSession;
        } else if (loginProvider.type === 'oidc') {
          sessionStore = await oidcPasswordLogin(currentUsername, currentPassword, loginProvider);
        } else {
          sessionStore = await refetchCurrentUser(currentUsername, currentPassword);
        }

        const authenticated = sessionStore?.session?.authenticated;

        if (authenticated) {
          // TODO(EGEN): La condition sur sessionLocation était liée à Egen.
          // Dans EGEN, on navigue directement vers la route de succès.
          const to = resolveSuccessTarget();

          setModalStatus('success');
          redirectTimerRef.current = setTimeout(() => egenNavigate({ to }), SUCCESS_REDIRECT_DELAY_MS);
        } else {
          failLogin(t('invalidCredentials', 'Invalid username or password'));
        }

        return true;
      } catch (error: unknown) {
        failLogin(error instanceof Error ? error.message : t('invalidCredentials', 'Invalid username or password'));
      } finally {
        setIsLoggingIn(false);
      }
    },
    [
      username,
      password,
      showPasswordOnSeparateScreen,
      showPasswordField,
      t,
      continueLogin,
      failLogin,
      resolveSuccessTarget,
    ],
  );

  if (loginProvider && loginProvider.type !== 'basic' && loginProvider.type !== 'oidc') {
    return null;
  }

  const stepKey = twoStep ? (showPasswordField ? 'password' : 'username') : 'single';

  return (
    <div
      className="login-root flex min-h-screen w-screen flex-col bg-background"
      style={containerStyle}
      data-testid="login-container"
      data-background={backgroundKind}
    >
      <Confetti
        ref={confettiRef}
        manualstart
        className="pointer-events-none fixed left-0 top-0 z-[999] h-full w-full"
      />
      <LoginStatusModal
        status={modalStatus}
        errorMessage={t(errorMessage, { defaultValue: errorMessage })}
        onClose={closeModal}
      />

      <div className="fixed left-4 top-4 z-20 flex items-center gap-2 md:left-1/2 md:-translate-x-1/2">
        <LoginLogo t={t} />
      </div>

      <main className="relative flex w-full flex-1 items-center justify-center overflow-hidden bg-card">
        {/* ── Fond : image / couleur configurée, sinon dégradé animé ── */}
        <div className="absolute inset-0 z-0">
          {backgroundKind === 'image' && (
            <>
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: 'var(--login-bg-image)' }}
              />
              <div className="absolute inset-0 bg-(--overlay)" />
            </>
          )}
          {backgroundKind === 'color' && (
            <div className="absolute inset-0" style={{ backgroundColor: 'var(--login-bg-color)' }} />
          )}
          {backgroundKind === 'default' && <GradientBackground />}
        </div>

        <LoginAnnouncements announcements={announcements} />

        <fieldset
          disabled={modalStatus !== 'closed'}
          className="relative z-10 mx-auto flex w-full max-w-[340px] flex-col items-center gap-8 p-4"
        >
          {/* ── Titres ── */}
          <AnimatePresence mode="wait">
            <motion.div
              key={stepKey}
              initial={{ y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="flex w-full flex-col items-center gap-4 text-center"
            >
              <BlurFade delay={0} className="w-full">
                <h2 className={titleClassName}>
                  {stepKey === 'password'
                    ? t('loginPasswordTitle', 'Enter your password')
                    : t('loginWelcomeTitle', 'Welcome back')}
                </h2>
              </BlurFade>
              <BlurFade delay={0.25}>
                <p className="text-sm font-medium text-muted-foreground">
                  {stepKey === 'password'
                    ? t('loginPasswordPrompt', 'Signing in as {{username}}', { username })
                    : stepKey === 'username'
                      ? t('loginUsernamePrompt', 'Enter your username to continue')
                      : t('loginSinglePrompt', 'Sign in to your account')}
                </p>
              </BlurFade>
            </motion.div>
          </AnimatePresence>

          {/* ── SSO OIDC redirect : petite fenêtre du fournisseur (PKCE), l'onglet courant reste en place ── */}
          {oidcRedirect && (
            <div className="flex w-full flex-col items-center gap-4">
              <BlurFade delay={0.4} className="w-full">
                <GlassButton
                  type="button"
                  onClick={handleSsoLogin}
                  className="w-full"
                  contentClassName="gap-2 text-foreground"
                >
                  {isLoggingIn ? <Loader className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  {t('loginWithSso', 'Continue with EGEN')}
                </GlassButton>
              </BlurFade>
            </div>
          )}

          {/* ── Formulaire ── (absent en « redirect » : un grant par mot de passe ne crée pas le cookie SSO) */}
          {!oidcRedirect && (
            <form onSubmit={handleSubmit} className="w-full max-w-[300px] space-y-6 min-h-48">
              {/* Identifiant */}
              <BlurFade delay={0.5} className="w-full">
                <div className="relative w-full">
                  {hasUsername && passwordRevealed && (
                    <span aria-hidden="true" className={floatingLabelClassName}>
                      {t('username', 'Username')}
                    </span>
                  )}
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    aria-label={t('username', 'Username')}
                    placeholder={t('username', 'Username')}
                    value={username}
                    onChange={changeUsername}
                    ref={usernameInputRef}
                    autoFocus
                    style={{
                      paddingLeft: 'calc(var(--spacing, 0.25rem) * 10)',
                      ...(twoStep && !showPasswordField && hasUsername
                        ? { paddingRight: 'calc(var(--spacing, 0.25rem) * 12)' }
                        : {}),
                    }}
                  />
                  <div
                    className={cn(
                      'pointer-events-none absolute top-1/2 left-3 z-20 flex -translate-y-1/2 items-center justify-center overflow-hidden transition-all duration-300 ease-in-out',
                      username.length > 20 && !showPasswordField ? 'w-0' : 'w-6',
                    )}
                  >
                    <User className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
                  </div>
                  {twoStep && !showPasswordField && (
                    <div
                      className={cn(
                        'absolute right-2 top-1/2 z-20 -translate-y-1/2 overflow-hidden transition-all duration-300 ease-in-out',
                        hasUsername ? 'w-10' : 'w-0',
                      )}
                    >
                      <GlassButton
                        type="button"
                        onClick={continueLogin}
                        size="icon"
                        disabled={!isLoginEnabled}
                        tabIndex={hasUsername ? 0 : -1}
                        aria-label={t('continue', 'Continue')}
                        contentClassName="text-muted-foreground hover:text-foreground"
                      >
                        <ArrowRight className="h-5 w-5" />
                      </GlassButton>
                    </div>
                  )}
                </div>
              </BlurFade>

              {/* Mot de passe — toujours présent dans le DOM (autofill), masqué tant que l'étape n'est pas atteinte */}
              <div
                className={cn(
                  'w-full transition-all duration-300 ease-in-out',
                  passwordRevealed
                    ? 'max-h-20 pt-6 opacity-100'
                    : 'pointer-events-none max-h-0 overflow-hidden opacity-0',
                )}
              >
                <div className="relative w-full">
                  {hasPassword && (
                    <span aria-hidden="true" className={floatingLabelClassName}>
                      {t('password', 'Password')}
                    </span>
                  )}
                  <Input
                    id="password"
                    name="password"
                    type={showPasswordText ? 'text' : 'password'}
                    autoComplete="current-password"
                    aria-label={t('password', 'Password')}
                    placeholder={t('password', 'Password')}
                    value={password}
                    onChange={changePassword}
                    ref={passwordInputRef}
                    aria-hidden={!passwordRevealed}
                    tabIndex={passwordRevealed ? 0 : -1}
                    style={{
                      paddingLeft: 'calc(var(--spacing, 0.25rem) * 10)',
                      ...(passwordRevealed && hasPassword
                        ? { paddingRight: 'calc(var(--spacing, 0.25rem) * 12)' }
                        : {}),
                    }}
                  />
                  <div className="absolute left-2 top-1/2 z-20 flex -translate-y-1/2 items-center">
                    {hasPassword ? (
                      <button
                        type="button"
                        aria-label={t('showPassword', 'Show password')}
                        onClick={() => setShowPasswordText((v) => !v)}
                        className="rounded-(--field-radius) p-1 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {showPasswordText ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    ) : (
                      <span className="p-1">
                        <Lock className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
                      </span>
                    )}
                  </div>
                  {passwordRevealed && (
                    <div
                      className={cn(
                        'absolute right-2 top-1/2 z-20 -translate-y-1/2 overflow-hidden transition-all duration-300 ease-in-out',
                        hasPassword ? 'w-10' : 'w-0',
                      )}
                    >
                      <GlassButton
                        type="submit"
                        size="icon"
                        disabled={!isLoginEnabled || isLoggingIn}
                        tabIndex={hasPassword ? 0 : -1}
                        aria-label={t('login', 'Log in')}
                        contentClassName="text-muted-foreground hover:text-foreground"
                      >
                        {isLoggingIn ? <Loader className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
                      </GlassButton>
                    </div>
                  )}
                </div>
              </div>

              {twoStep && showPasswordField && (
                <BlurFade inView delay={0.2} className="relative z-10 !mt-10">
                  <button
                    type="button"
                    onClick={handleGoBack}
                    className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="h-4 w-4" /> {t('goBack', 'Go back')}
                  </button>
                </BlurFade>
              )}
            </form>
          )}
        </fieldset>
      </main>
    </div>
  );
};

export default Login;
