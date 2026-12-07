export { loginSchema, type LoginInput } from "./schemas";
export { useGoogleLogin, useLogin, useLogout, useSession } from "./queries";
export { setLoginScope, type DashboardScope } from "./api";
export { safeNext } from "./next";
export { LoginForm, CLUB_UNDER_REVIEW, type GoogleSignInOptions } from "./components/login-form";
export { UserMenu } from "./components/user-menu";
export { AuthenticatorSetup, type AuthenticatorSetupProps } from "./components/authenticator-setup";
export { SessionEndHost, type SessionEndHostProps } from "./components/session-end-host";
export { useUnsavedWork, hasUnsavedWork, signInAgainPath, SESSION_RENEWAL, RENEW_PATH } from "./session-end";
// For dashboards that draw their own sign-in (admin v2): Google's button and the QR drawing.
export {
  renderGoogleButton,
  setCredentialHandler,
  googleClientId,
  credentialEmail,
  googleCredentialExpired,
  googleSignInMissing,
  markGoogleSignInMissing,
  subscribeGoogleSignInMissing,
} from "./google";
export { login, googleLogin, type GoogleLoginInput, type TokenResponse } from "./api";
export { drawQr, groupKey } from "./components/authenticator-setup";
