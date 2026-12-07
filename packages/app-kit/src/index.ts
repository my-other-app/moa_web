export { getQueryClient, staleTimes } from "./query-client";
export { api } from "./client";
export {
  toCsv,
  tableOf,
  downloadCsv,
  timestampedName,
  fetchAllPages,
  EXPORT_MAX_ROWS,
  type CsvColumn,
  type ExportColumn,
} from "./csv";
// Not "./xlsx": the writer is imported on the click, inside these.
export { downloadXlsx, toXlsxBytes } from "./table-export";
export { saveZip, type ZipEntry } from "./zip-files";
export {
  EXPORT_CHOICE_LABEL,
  EXPORT_FORMATS,
  EXPORT_MIME,
  dispositionFilename,
  exportFilename,
  fetchExport,
  responseFormat,
  saveBlob,
  withFormat,
  type ExportFormat,
} from "./export-format";
export { ExportMenu, type ExportMenuProps } from "./components/export-menu";
export {
  formatDate,
  formatDateTime,
  formatNumber,
  formatCurrency,
  formatTime,
  formatWindow,
  initials,
  pct,
  plural,
  relativeTime,
  timeUntil,
  minutesBetween,
  EVENT_TIMEZONE,
} from "./format";
export * from "./analytics";
export {
  imageFieldSchema,
  namedRefSchema,
  pickImage,
  pictureSchema,
  profilePicturesSchema,
  type ImageField,
  type ProfilePictures,
} from "./image";
export {
  PersonAvatar,
  pictureUrls,
  type Picture,
  type PictureSize,
  type PersonAvatarProps,
} from "./components/person-avatar";
export {
  PICTURE_SPECS,
  POSTER_SHAPE_NOTE,
  SQUARE_ENOUGH,
  bannerSizes,
  hasShape,
  isSquareEnough,
  logoSizes,
  posterSizes,
  shapeOff,
  type PictureKind,
  type PictureSpec,
} from "./picture-specs";
export {
  PosterFrame,
  LogoTile,
  BannerFrame,
  type PosterFrameProps,
  type LogoTileProps,
  type BannerFrameProps,
} from "./components/picture-frames";
export { CropHost, cropToShape, useShapedFile, type CropDeps, type LoadedPicture } from "./components/crop-dialog";
export {
  MAX_ZOOM,
  WHOLE_PADDING,
  centred,
  clampPlacement,
  croppedName,
  drawCrop,
  moveBy,
  outputType,
  planCrop,
  planWhole,
  scaleOf,
  zoomTo,
  type CropPlan,
  type Placement,
} from "./crop";
export * from "./topics";
export * from "./cohosts";
export { useListParams, type ListParams } from "./hooks/use-list-params";
export { useLocalPage } from "./hooks/use-local-page";
export { ResourceList, sortOf, type ResourceListProps } from "./components/resource-list";
export { PageHeader } from "./components/page-header";
export { SectionTitle } from "./components/section-title";
export {
  ListFilters,
  type FilterSpec,
  type SortSpec,
} from "./components/list-filters";
export {
  loginSchema,
  type LoginInput,
  useLogin,
  useGoogleLogin,
  useLogout,
  useSession,
  LoginForm,
  CLUB_UNDER_REVIEW,
  type GoogleSignInOptions,
  type DashboardScope,
  UserMenu,
  AuthenticatorSetup,
  type AuthenticatorSetupProps,
  setLoginScope,
  safeNext,
  SessionEndHost,
  type SessionEndHostProps,
  useUnsavedWork,
  hasUnsavedWork,
  signInAgainPath,
  SESSION_RENEWAL,
  renderGoogleButton,
  setCredentialHandler,
  googleClientId,
  credentialEmail,
  googleCredentialExpired,
  googleSignInMissing,
  markGoogleSignInMissing,
  subscribeGoogleSignInMissing,
  googleLogin,
  type GoogleLoginInput,
  drawQr,
  groupKey,
} from "./auth";
