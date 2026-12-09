export {
  angularCompilationPlugin,
  type AngularCompilationPluginOptions,
} from './lib/compilation-api/index.js';
import { angular } from './lib/angular-vite-plugin.js';
export { angular } from './lib/angular-vite-plugin.js';
export type { PluginOptions } from './lib/angular-vite-plugin.js';
export type {
  TypeCheckerBackend,
  TypeCheckerContext,
  TypeCheckerDiagnostic,
  TypeCheckerFactory,
  TypeCheckerFileChangeEvent,
  TypeCheckerOption,
} from './lib/utils/type-checker.js';
export type {
  AnalogIntegrationPlugin,
  AnalogPluginContext,
  AnalogPluginHooks,
  ComponentRegistryEntries,
  StylesheetRegistryConfigurator,
  StylesheetRegistryContext,
  TransformFilter,
} from './lib/analog-plugin-interop.js';
export {
  findFastCompileApi,
  type FastCompileApi,
  type FastCompileOptions,
  type FastCompileResolve,
  type FastCompileSourceFormat,
  type SourceMapInput,
} from './lib/fast-compile-api.js';
export {
  findNgpCompileApi,
  type NgpCompileApi,
  type NgpLowerContext,
  type NgpLoweredModule,
  type NgpSourceFormat,
} from './lib/ngp-compile-api.js';
export type {
  RegistryEntry as ComponentRegistryEntry,
  RegistryInput as ComponentRegistryInput,
} from './lib/compiler/registry.js';
export type {
  StylePreprocessor,
  StylesheetDependency,
  StylesheetDiagnostic,
  StylesheetRegistryReader,
  StylesheetTransformContext,
  StylesheetTransformResult,
} from './lib/style-preprocessor.js';

export default angular;
