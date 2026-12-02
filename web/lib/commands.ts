/** Install commands shown in copy boxes (client-safe: no data imports). */
export const REPO_URL = "https://github.com/vr24242/mogulos";
export const CLONE_COMMAND = `git clone ${REPO_URL}`;
export const IMPORT_COMMAND = "npx paperclipai company import ./mogulos/company --target new --yes";
/** Paperclip's GitHub importer only brings the company record, so clone first and import the local folder. */
export const QUICKSTART_COMMAND = `${CLONE_COMMAND} && ${IMPORT_COMMAND}`;
export const hireCommand = (brand: string) =>
  `npx paperclipai company import ./mogulos/company --target new --new-company-name "${brand.replace(/["\\$`]/g, "")}" --yes`;
