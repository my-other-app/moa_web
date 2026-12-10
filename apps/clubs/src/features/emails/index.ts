export { EmailsPage } from "./components/emails-page";
export { EmailEditor, EventReviewEditor } from "./components/email-editor";
export { ReviewSection } from "./components/review-section";
export { MessagesPage } from "./components/messages-page";
export { EmailLibraryPage } from "./components/library-page";
export {
  EMAIL_STAGES,
  JOURNEY_STAGES,
  REQUEST_STAGES,
  STAGE_META,
  isRequestStage,
  stageLabel,
  stageOf,
  BLOCK_META,
  emailDesignSchema,
  emailTemplateSchema,
  newBlock,
  triggerSummary,
  audienceSummary,
  type EmailBlock,
  type EmailDesign,
  type EmailScope,
  type EmailStage,
  type EmailTemplate,
  type Message,
  libraryOverviewSchema,
  type LibraryOverview,
  type LibraryTemplate,
} from "./schemas";
export { sendMessage } from "./api";
// The redesign (/v2) draws its own Messages page over the same hooks.
export { newClientRef, type MessageBody } from "./api";
export { useAfterEvent, useAudienceCount, useEmailContext, useMessages, useMessage, useSaveTemplate, useCreateTemplate, useSendMessage, useTemplates, emailsKey, useReviewEmails, useReviewResendCount, useResendReviewEmail, reviewEmailsKey } from "./queries";
export { afterEventSchema, type AfterEvent, emailTemplateFieldsSchema, messagePageSchema, templatesSchema, emailContextSchema, audienceCountSchema, reviewEmailsSchema, REVIEW_RESEND_WHO, type JourneyStage, type ReviewEmail } from "./schemas";
