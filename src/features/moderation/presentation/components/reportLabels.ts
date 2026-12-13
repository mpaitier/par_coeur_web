import type { ReportReason } from '../../domain/entities/Report'

// Same texts as the report_reason_* strings of the app
export const REASON_LABELS: Record<ReportReason, string> = {
  INAPPROPRIATE: 'Contenu sexuel, violent ou choquant',
  HARASSMENT: 'Insultes, harcèlement ou propos haineux',
  PERSONAL_DATA: 'Informations personnelles sur quelqu’un',
  COPYRIGHT: 'Contenu protégé (manuel, sujet d’examen…)',
  SPAM: 'Publicité ou spam',
  OTHER: 'Autre chose',
}
