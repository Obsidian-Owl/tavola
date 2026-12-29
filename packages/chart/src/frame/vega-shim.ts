/**
 * The `vega` import of Vega-Lite in the frame bundle. Vega-Lite takes only four `vega-util` helpers
 * from `vega` at run time, so the build points `vega` here instead of at the full package (U82
 * research: the module build).
 */
export { hasOwnProperty, isObject, isString, stringValue } from "vega-util";
