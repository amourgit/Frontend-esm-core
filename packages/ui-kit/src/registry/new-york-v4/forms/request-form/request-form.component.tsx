/** @category RequestForm */
import React from 'react';
import classNames from 'classnames';
import { Avatar, AvatarFallback, AvatarImage } from '../../ui/avatar';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Alert, AlertDescription, AlertTitle } from '../../ui/alert';
import { Loader2Icon, SendIcon, UserIcon, Building2Icon } from 'lucide-react';
import { RequestFormSectionView } from './request-form-section.component';
import { useRequestForm } from './use-request-form.hook';
import { defaultRequestFormLabels, type RequestFormProps } from './request-form.types';
import styles from './request-form.module.css';

function requesterInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

function InfoItem({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex min-w-0 flex-col">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="truncate text-sm font-medium">{value}</span>
    </div>
  );
}

function RequesterCard({ requester, title }: { requester: NonNullable<RequestFormProps['requester']>; title: string }) {
  const name = requester.fullName ?? [requester.firstName, requester.lastName].filter(Boolean).join(' ') ?? '—';
  return (
    <div className={styles.infoCard}>
      <div className="flex items-center gap-3">
        <Avatar className="size-12">
          {requester.photoUrl && <AvatarImage src={requester.photoUrl} alt={name} />}
          <AvatarFallback>{requesterInitials(name)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <UserIcon className="size-3" />
            {title}
          </span>
          <span className="truncate text-base font-semibold">{name}</span>
          {requester.matricule && (
            <span className="text-xs text-muted-foreground">Matricule {requester.matricule}</span>
          )}
        </div>
      </div>
      <div className={styles.infoGrid}>
        <InfoItem label="Poste" value={requester.jobTitle} />
        <InfoItem label="Service" value={requester.department} />
        <InfoItem label="Direction" value={requester.direction} />
        <InfoItem label="Établissement" value={requester.establishment} />
        <InfoItem label="Entité employeur" value={requester.legalEntity} />
        <InfoItem label="Responsable hiérarchique" value={requester.manager} />
        <InfoItem label="E-mail" value={requester.email} />
        <InfoItem label="Téléphone" value={requester.phone} />
        <InfoItem label="Contrat" value={requester.contractType} />
        <InfoItem label="Entrée" value={requester.hireDate} />
        <InfoItem label="Statut" value={requester.status} />
      </div>
    </div>
  );
}

function RecipientCard({ recipient, title }: { recipient: NonNullable<RequestFormProps['recipient']>; title: string }) {
  return (
    <div className={styles.infoCard}>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Building2Icon className="size-3" />
        {title}
      </div>
      <div className={styles.infoGrid}>
        <InfoItem label="Organisation" value={recipient.organization} />
        <InfoItem label="Service" value={recipient.service} />
        <InfoItem label="Responsable" value={recipient.manager} />
        <InfoItem label="Gestionnaire RH" value={recipient.hrManager} />
        <InfoItem label="Circuit de validation" value={recipient.validationRoute} />
      </div>
    </div>
  );
}

/**
 * `RequestForm` — formulaire universel de demande RH, entièrement piloté par
 * `schema` (sections, champs, niveaux M/C/O/A/R/D/X, conditions réactives).
 * N'importe quelle app peut l'utiliser : il suffit de fournir la configuration,
 * le profil du demandeur et la soumission (`endpoint`, `onSubmit`, URLs de
 * redirection `successUrl`/`errorUrl`, `navigate` injectable pour les SPA).
 */
export function RequestForm({
  schema,
  requester,
  recipient,
  values,
  defaultValues,
  onValuesChange,
  submit,
  navigate,
  meta,
  now,
  labels: labelsOverride,
  className,
  readOnly = false,
  hideRequesterCard = false,
  hideRecipientCard = false,
  cancelUrl,
  onCancel,
  footer,
  renderField,
}: RequestFormProps) {
  const labels = { ...defaultRequestFormLabels, ...labelsOverride };
  const form = useRequestForm(
    schema,
    { requester, recipient, defaultValues, values, onValuesChange, submit, navigate, meta, now },
    labels,
  );

  const submittedAt = form.context.now.toLocaleDateString();
  const errorCount = Object.keys(form.errors).length;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await form.submit();
  };

  const handleCancel = () => {
    if (onCancel) onCancel();
    else if (cancelUrl) (navigate ?? ((url: string) => window.location.assign(url)))(cancelUrl);
  };

  return (
    <form className={classNames(styles.root, className)} onSubmit={handleSubmit} noValidate>
      {/* En-tête : identification de la demande (section 01 du référentiel) */}
      <header className={styles.header}>
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">{schema.title}</h2>
            <Badge variant="secondary">{schema.type}</Badge>
          </div>
          {schema.description && <p className="text-sm text-muted-foreground">{schema.description}</p>}
        </div>
        <div className={styles.headerMeta}>
          <span>{submittedAt}</span>
          <span className="font-mono text-xs">{form.payload().reference}</span>
        </div>
      </header>

      {!hideRequesterCard && requester && <RequesterCard requester={requester} title={labels.requesterTitle} />}
      {!hideRecipientCard && recipient && <RecipientCard recipient={recipient} title={labels.recipientTitle} />}

      <div className={styles.sections}>
        {form.sections.map((sectionState) => (
          <RequestFormSectionView
            key={sectionState.section.id}
            state={sectionState}
            form={form}
            labels={labels}
            readOnly={readOnly}
            renderField={renderField}
          />
        ))}
      </div>

      {(errorCount > 0 || form.submitError) && (
        <Alert variant="destructive">
          <AlertTitle>{labels.formError}</AlertTitle>
          <AlertDescription>
            {form.submitError ?? `${errorCount} champ(s) à corriger.`}
          </AlertDescription>
        </Alert>
      )}

      <footer className={styles.footer}>
        {footer}
        <div className="flex items-center gap-2">
          {(onCancel || cancelUrl) && (
            <Button type="button" variant="outline" onClick={handleCancel} disabled={form.submitting}>
              {labels.cancel}
            </Button>
          )}
          <Button type="submit" disabled={form.submitting || readOnly}>
            {form.submitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                {labels.submitting}
              </>
            ) : (
              <>
                <SendIcon className="size-4" />
                {labels.submit}
              </>
            )}
          </Button>
        </div>
      </footer>
    </form>
  );
}

export default RequestForm;
