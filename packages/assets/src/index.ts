/**
 * `@tavola/assets`: reads and checks the asset section of a Tavola file (SL-11). It has no runtime
 * dependency and does no I/O.
 */
export { hasMagicBytes } from "./has-magic-bytes.ts";
export {
  type AssetSection,
  type AssetSectionDiagnostic,
  type AssetSectionEntry,
  type AssetStatus,
  parseAssetSection,
} from "./parse-asset-section.ts";
export { hashSha256 } from "./hash-sha256.ts";
