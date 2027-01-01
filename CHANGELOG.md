## [3.2.2-beta.2](https://github.com/analogjs/analog/compare/v3.2.2-beta.1...v3.2.2-beta.2) (2027-01-01)

### Performance Improvements

- **vite-plugin-angular:** reuse the compilation across vite build --watch rebuilds ([#3048](https://github.com/analogjs/analog/issues/3048)) ([7d8422c](https://github.com/analogjs/analog/commit/7d8422c9fcedd899b358d96d7a8b23361a296a16))
- **vite-plugin-angular:** skip TypeScript's check on emit when type checking is off ([#3050](https://github.com/analogjs/analog/issues/3050)) ([bcb4eeb](https://github.com/analogjs/analog/commit/bcb4eeba429e26619b3a0734bed4ba261e69a726))

## [3.2.2-beta.1](https://github.com/analogjs/analog/compare/v3.2.1...v3.2.2-beta.1) (2026-12-30)

### Bug Fixes

- **vite-plugin-angular:** keep inherited constructor DI under fastCompile JIT ([#3047](https://github.com/analogjs/analog/issues/3047)) ([7780f18](https://github.com/analogjs/analog/commit/7780f18c68cf2beaa260e5e7dbbe28d23a3a386f))
- **vite-plugin-angular:** keep member decorators that are not Angular's in fastCompile ([#3045](https://github.com/analogjs/analog/issues/3045)) ([ea21ab9](https://github.com/analogjs/analog/commit/ea21ab9d625068f7acc549ced3a61ec653fae912))

## [3.2.1](https://github.com/analogjs/analog/compare/v3.2.0...v3.2.1) (2026-12-22)

### Bug Fixes

- **platform:** trace rxjs into the Nitro v3 server output on Node presets ([#3037](https://github.com/analogjs/analog/issues/3037)) ([1da9674](https://github.com/analogjs/analog/commit/1da9674e2de81eb6207c621a054edb76f323e806))
- **router:** load index pages only at their own URL ([#3026](https://github.com/analogjs/analog/issues/3026)) ([73bded8](https://github.com/analogjs/analog/commit/73bded8bd6cc9fa5bb1157dbaccd6b65924cf0d0))
- **vite-plugin-angular:** add externalizeStyles option ([#3015](https://github.com/analogjs/analog/issues/3015)) ([f10a85f](https://github.com/analogjs/analog/commit/f10a85fd0c534a82e71c1a46e64ddc4f4980b56f))
- **vite-plugin-angular:** clear NGP hostFs cache on incremental updates ([#3018](https://github.com/analogjs/analog/issues/3018)) ([85beed5](https://github.com/analogjs/analog/commit/85beed5d1bc66e3bb925ee257ebecdce3dd7f6a9))
- **vite-plugin-angular:** invalidate inline stylesheet modules on compilation-api HMR ([#3027](https://github.com/analogjs/analog/issues/3027)) ([d9cd766](https://github.com/analogjs/analog/commit/d9cd7663678ff97f0d253b1264a4f0857592db81))
- **vite-plugin-angular:** invalidate inline stylesheet modules on component HMR ([#3023](https://github.com/analogjs/analog/issues/3023)) ([c0595f8](https://github.com/analogjs/analog/commit/c0595f89ff972d3848b4418be9eba03cf4701692))
- **vite-plugin-angular:** link partial declarations outside fesm20 paths ([#3028](https://github.com/analogjs/analog/issues/3028)) ([dc0429f](https://github.com/analogjs/analog/commit/dc0429f4ff4dcd46666926f90295985918779fec))
- **vite-plugin-angular:** recompile inlined stylesheets when liveReload is false ([#3019](https://github.com/analogjs/analog/issues/3019)) ([2c0da8d](https://github.com/analogjs/analog/commit/2c0da8d60ac2e71b680e75c9b250ea8a391bdf43))
- **vite-plugin-angular:** resolve HMR component update ids relative to tsconfig rootDirs ([#3013](https://github.com/analogjs/analog/issues/3013)) ([06e0929](https://github.com/analogjs/analog/commit/06e0929ba1d8a300cae559e6b456a1ac85f47de1))
- **vite-plugin-angular:** resolve NGP HMR ids relative to rootDirs ([#3029](https://github.com/analogjs/analog/issues/3029)) ([dc78edd](https://github.com/analogjs/analog/commit/dc78edd24d60c79f1e393e320c0b04b9875d507b))
- **vite-plugin-angular:** update oxc-parser to ^0.158.0 ([#3021](https://github.com/analogjs/analog/issues/3021)) ([d0c4cec](https://github.com/analogjs/analog/commit/d0c4cec30f42adefaedec12ee0cc0faa6bbdd888))

## [3.2.1-beta.11](https://github.com/analogjs/analog/compare/v3.2.1-beta.10...v3.2.1-beta.11) (2026-12-21)

### Bug Fixes

- **platform:** trace rxjs into the Nitro v3 server output on Node presets ([#3037](https://github.com/analogjs/analog/issues/3037)) ([1da9674](https://github.com/analogjs/analog/commit/1da9674e2de81eb6207c621a054edb76f323e806))

## [3.2.1-beta.10](https://github.com/analogjs/analog/compare/v3.2.1-beta.9...v3.2.1-beta.10) (2026-12-18)

### Bug Fixes

- **vite-plugin-angular:** resolve NGP HMR ids relative to rootDirs ([#3029](https://github.com/analogjs/analog/issues/3029)) ([dc78edd](https://github.com/analogjs/analog/commit/dc78edd24d60c79f1e393e320c0b04b9875d507b))

## [3.2.1-beta.9](https://github.com/analogjs/analog/compare/v3.2.1-beta.8...v3.2.1-beta.9) (2026-12-18)

### Bug Fixes

- **vite-plugin-angular:** link partial declarations outside fesm20 paths ([#3028](https://github.com/analogjs/analog/issues/3028)) ([dc0429f](https://github.com/analogjs/analog/commit/dc0429f4ff4dcd46666926f90295985918779fec))

## [3.2.1-beta.8](https://github.com/analogjs/analog/compare/v3.2.1-beta.7...v3.2.1-beta.8) (2026-12-17)

### Bug Fixes

- **router:** load index pages only at their own URL ([#3026](https://github.com/analogjs/analog/issues/3026)) ([73bded8](https://github.com/analogjs/analog/commit/73bded8bd6cc9fa5bb1157dbaccd6b65924cf0d0))

## [3.2.1-beta.7](https://github.com/analogjs/analog/compare/v3.2.1-beta.6...v3.2.1-beta.7) (2026-12-17)

### Bug Fixes

- **vite-plugin-angular:** invalidate inline stylesheet modules on compilation-api HMR ([#3027](https://github.com/analogjs/analog/issues/3027)) ([d9cd766](https://github.com/analogjs/analog/commit/d9cd7663678ff97f0d253b1264a4f0857592db81))

## [3.2.1-beta.6](https://github.com/analogjs/analog/compare/v3.2.1-beta.5...v3.2.1-beta.6) (2026-12-17)

### Bug Fixes

- **vite-plugin-angular:** invalidate inline stylesheet modules on component HMR ([#3023](https://github.com/analogjs/analog/issues/3023)) ([c0595f8](https://github.com/analogjs/analog/commit/c0595f89ff972d3848b4418be9eba03cf4701692))

## [3.2.1-beta.5](https://github.com/analogjs/analog/compare/v3.2.1-beta.4...v3.2.1-beta.5) (2026-12-16)

### Bug Fixes

- **vite-plugin-angular:** update oxc-parser to ^0.158.0 ([#3021](https://github.com/analogjs/analog/issues/3021)) ([d0c4cec](https://github.com/analogjs/analog/commit/d0c4cec30f42adefaedec12ee0cc0faa6bbdd888))

## [3.2.1-beta.4](https://github.com/analogjs/analog/compare/v3.2.1-beta.3...v3.2.1-beta.4) (2026-12-15)

### Bug Fixes

- **vite-plugin-angular:** recompile inlined stylesheets when liveReload is false ([#3019](https://github.com/analogjs/analog/issues/3019)) ([2c0da8d](https://github.com/analogjs/analog/commit/2c0da8d60ac2e71b680e75c9b250ea8a391bdf43))

## [3.2.1-beta.3](https://github.com/analogjs/analog/compare/v3.2.1-beta.2...v3.2.1-beta.3) (2026-12-15)

### Bug Fixes

- **vite-plugin-angular:** clear NGP hostFs cache on incremental updates ([#3018](https://github.com/analogjs/analog/issues/3018)) ([85beed5](https://github.com/analogjs/analog/commit/85beed5d1bc66e3bb925ee257ebecdce3dd7f6a9))

## [3.2.1-beta.2](https://github.com/analogjs/analog/compare/v3.2.1-beta.1...v3.2.1-beta.2) (2026-12-15)

### Bug Fixes

- **vite-plugin-angular:** add externalizeStyles option ([#3015](https://github.com/analogjs/analog/issues/3015)) ([f10a85f](https://github.com/analogjs/analog/commit/f10a85fd0c534a82e71c1a46e64ddc4f4980b56f))

## [3.2.1-beta.1](https://github.com/analogjs/analog/compare/v3.2.0...v3.2.1-beta.1) (2026-12-14)

### Bug Fixes

- **vite-plugin-angular:** resolve HMR component update ids relative to tsconfig rootDirs ([#3013](https://github.com/analogjs/analog/issues/3013)) ([06e0929](https://github.com/analogjs/analog/commit/06e0929ba1d8a300cae559e6b456a1ac85f47de1))

# [3.2.0](https://github.com/analogjs/analog/compare/v3.1.0...v3.2.0) (2026-12-14)

### Bug Fixes

- **platform:** only exclude Vite JS/TS transform when an Angular compiler plugin is present ([#2992](https://github.com/analogjs/analog/issues/2992)) ([4416ad0](https://github.com/analogjs/analog/commit/4416ad0060000fa49154b49730d40cffa97c6ab5))
- **platform:** preserve literal question marks in sitemap queries ([#2989](https://github.com/analogjs/analog/issues/2989)) ([7472d28](https://github.com/analogjs/analog/commit/7472d28a0fdce52016667091fc8a8431cddb4bfc))
- **platform:** return 404 for unmatched API routes in Nitro v3 renderer ([#3006](https://github.com/analogjs/analog/issues/3006)) ([131cd98](https://github.com/analogjs/analog/commit/131cd9894dc29d67952650825afb79fdaf2d00a1))
- **platform:** skip non-source directories in v3 migrations ([#3005](https://github.com/analogjs/analog/issues/3005)) ([29accb0](https://github.com/analogjs/analog/commit/29accb0225f28aca64fd0cc74df03cd7166a5670))
- **router:** forward request cookies to internal SSR page endpoints ([#3008](https://github.com/analogjs/analog/issues/3008)) ([0c7bd74](https://github.com/analogjs/analog/commit/0c7bd74dbf042c3d71494d9d2e282dbb8e9b62b8))
- **router:** guard against circular SSR render loops ([#3007](https://github.com/analogjs/analog/issues/3007)) ([79026c0](https://github.com/analogjs/analog/commit/79026c08d3bc1bbb824fe98ae1b9508dcf835453))
- **vite-plugin-angular:** fix implicit any types and leaked compiler-cli types ([#2999](https://github.com/analogjs/analog/issues/2999)) ([ce2e537](https://github.com/analogjs/analog/commit/ce2e5372278d62e10161db1ddc2d3af95219eae2))
- **vite-plugin-angular:** honor preserveSymlinks in ngtsc and Vitest cache keys ([#2988](https://github.com/analogjs/analog/issues/2988)) ([269714a](https://github.com/analogjs/analog/commit/269714a887db35d47b8e55dc74c0e37745771c5d))
- **vite-plugin-angular:** mark InjectionToken instantiations as pure in prod builds ([#3002](https://github.com/analogjs/analog/issues/3002)) ([21478da](https://github.com/analogjs/analog/commit/21478da4230d324db73635e459c580c6eb7703b1))
- **vite-plugin-angular:** normalize declaration output paths in ngtsc compile plugin ([#3001](https://github.com/analogjs/analog/issues/3001)) ([2d03b90](https://github.com/analogjs/analog/commit/2d03b908ce4c58e341dced39c535652ff5a4c93f))
- **vite-plugin-angular:** omit non-runtime types from fastCompile constructor DI metadata ([#2997](https://github.com/analogjs/analog/issues/2997)) ([e4a9cf4](https://github.com/analogjs/analog/commit/e4a9cf48d863d0cb0cdcaf62594420e7700b6d23))
- **vite-plugin-angular:** skip non-source directories in setup-vitest migration ([#3003](https://github.com/analogjs/analog/issues/3003)) ([3348a47](https://github.com/analogjs/analog/commit/3348a47ece7ec4c2e3efb6bc81378cde577fb18b))
- **vite-plugin-angular:** strip TypeScript for non-program files in nitro dev environment ([#2991](https://github.com/analogjs/analog/issues/2991)) ([edd251f](https://github.com/analogjs/analog/commit/edd251fc7bea5ea519cf329cd82c43ec6bb48237))
- **vite-plugin-nitro:** return 404 for unmatched API routes in renderers ([#3004](https://github.com/analogjs/analog/issues/3004)) ([4075be2](https://github.com/analogjs/analog/commit/4075be224b1302152721d642f0471fcf6d01601d))
- **vitest-angular:** restore snapshot-serializers subpath export ([#2987](https://github.com/analogjs/analog/issues/2987)) ([0d01e03](https://github.com/analogjs/analog/commit/0d01e030293838e3987952715bdd93d32439d231))

### Features

- **vite-plugin-angular:** integrate async WasmCompiler support and optimize NGP plugin ([#3010](https://github.com/analogjs/analog/issues/3010)) ([d4a67f9](https://github.com/analogjs/analog/commit/d4a67f91bb32a768b38a58d53c2b99bb2bf081e3))

# [3.2.0-beta.1](https://github.com/analogjs/analog/compare/v3.1.1-beta.10...v3.2.0-beta.1) (2026-12-14)

### Features

- **vite-plugin-angular:** integrate async WasmCompiler support and optimize NGP plugin ([#3010](https://github.com/analogjs/analog/issues/3010)) ([d4a67f9](https://github.com/analogjs/analog/commit/d4a67f91bb32a768b38a58d53c2b99bb2bf081e3))

## [3.1.1-beta.10](https://github.com/analogjs/analog/compare/v3.1.1-beta.9...v3.1.1-beta.10) (2026-12-14)

### Bug Fixes

- **platform:** return 404 for unmatched API routes in Nitro v3 renderer ([#3006](https://github.com/analogjs/analog/issues/3006)) ([131cd98](https://github.com/analogjs/analog/commit/131cd9894dc29d67952650825afb79fdaf2d00a1))
- **platform:** skip non-source directories in v3 migrations ([#3005](https://github.com/analogjs/analog/issues/3005)) ([29accb0](https://github.com/analogjs/analog/commit/29accb0225f28aca64fd0cc74df03cd7166a5670))
- **router:** forward request cookies to internal SSR page endpoints ([#3008](https://github.com/analogjs/analog/issues/3008)) ([0c7bd74](https://github.com/analogjs/analog/commit/0c7bd74dbf042c3d71494d9d2e282dbb8e9b62b8))
- **router:** guard against circular SSR render loops ([#3007](https://github.com/analogjs/analog/issues/3007)) ([79026c0](https://github.com/analogjs/analog/commit/79026c08d3bc1bbb824fe98ae1b9508dcf835453))
- **vite-plugin-angular:** skip non-source directories in setup-vitest migration ([#3003](https://github.com/analogjs/analog/issues/3003)) ([3348a47](https://github.com/analogjs/analog/commit/3348a47ece7ec4c2e3efb6bc81378cde577fb18b))
- **vite-plugin-nitro:** return 404 for unmatched API routes in renderers ([#3004](https://github.com/analogjs/analog/issues/3004)) ([4075be2](https://github.com/analogjs/analog/commit/4075be224b1302152721d642f0471fcf6d01601d))

## [3.1.1-beta.9](https://github.com/analogjs/analog/compare/v3.1.1-beta.8...v3.1.1-beta.9) (2026-12-13)

### Bug Fixes

- **vite-plugin-angular:** mark InjectionToken instantiations as pure in prod builds ([#3002](https://github.com/analogjs/analog/issues/3002)) ([21478da](https://github.com/analogjs/analog/commit/21478da4230d324db73635e459c580c6eb7703b1))

## [3.1.1-beta.8](https://github.com/analogjs/analog/compare/v3.1.1-beta.7...v3.1.1-beta.8) (2026-12-13)

### Bug Fixes

- **vite-plugin-angular:** fix implicit any types and leaked compiler-cli types ([#2999](https://github.com/analogjs/analog/issues/2999)) ([ce2e537](https://github.com/analogjs/analog/commit/ce2e5372278d62e10161db1ddc2d3af95219eae2))

## [3.1.1-beta.7](https://github.com/analogjs/analog/compare/v3.1.1-beta.6...v3.1.1-beta.7) (2026-12-12)

### Bug Fixes

- **vite-plugin-angular:** normalize declaration output paths in ngtsc compile plugin ([#3001](https://github.com/analogjs/analog/issues/3001)) ([2d03b90](https://github.com/analogjs/analog/commit/2d03b908ce4c58e341dced39c535652ff5a4c93f))

## [3.1.1-beta.6](https://github.com/analogjs/analog/compare/v3.1.1-beta.5...v3.1.1-beta.6) (2026-12-11)

### Bug Fixes

- **vite-plugin-angular:** omit non-runtime types from fastCompile constructor DI metadata ([#2997](https://github.com/analogjs/analog/issues/2997)) ([e4a9cf4](https://github.com/analogjs/analog/commit/e4a9cf48d863d0cb0cdcaf62594420e7700b6d23))

## [3.1.1-beta.5](https://github.com/analogjs/analog/compare/v3.1.1-beta.4...v3.1.1-beta.5) (2026-12-11)

### Bug Fixes

- **platform:** preserve literal question marks in sitemap queries ([#2989](https://github.com/analogjs/analog/issues/2989)) ([7472d28](https://github.com/analogjs/analog/commit/7472d28a0fdce52016667091fc8a8431cddb4bfc))

## [3.1.1-beta.4](https://github.com/analogjs/analog/compare/v3.1.1-beta.3...v3.1.1-beta.4) (2026-12-10)

### Bug Fixes

- **vite-plugin-angular:** strip TypeScript for non-program files in nitro dev environment ([#2991](https://github.com/analogjs/analog/issues/2991)) ([edd251f](https://github.com/analogjs/analog/commit/edd251fc7bea5ea519cf329cd82c43ec6bb48237))

## [3.1.1-beta.3](https://github.com/analogjs/analog/compare/v3.1.1-beta.2...v3.1.1-beta.3) (2026-12-10)

### Bug Fixes

- **platform:** only exclude Vite JS/TS transform when an Angular compiler plugin is present ([#2992](https://github.com/analogjs/analog/issues/2992)) ([4416ad0](https://github.com/analogjs/analog/commit/4416ad0060000fa49154b49730d40cffa97c6ab5))

## [3.1.1-beta.2](https://github.com/analogjs/analog/compare/v3.1.1-beta.1...v3.1.1-beta.2) (2026-12-10)

### Bug Fixes

- **vite-plugin-angular:** honor preserveSymlinks in ngtsc and Vitest cache keys ([#2988](https://github.com/analogjs/analog/issues/2988)) ([269714a](https://github.com/analogjs/analog/commit/269714a887db35d47b8e55dc74c0e37745771c5d))

## [3.1.1-beta.1](https://github.com/analogjs/analog/compare/v3.1.0...v3.1.1-beta.1) (2026-12-10)

### Bug Fixes

- **vitest-angular:** restore snapshot-serializers subpath export ([#2987](https://github.com/analogjs/analog/issues/2987)) ([0d01e03](https://github.com/analogjs/analog/commit/0d01e030293838e3987952715bdd93d32439d231))

# [3.1.0](https://github.com/analogjs/analog/compare/v3.0.1...v3.1.0) (2026-12-09)

### Bug Fixes

- **astro-angular:** avoid destroying the SSR platform twice ([#2903](https://github.com/analogjs/analog/issues/2903)) ([68168e1](https://github.com/analogjs/analog/commit/68168e1e720f015715acb67f61be162615ed970e))
- **platform:** emit hreflang alternate links in Nitro v3 localized sitemaps ([#2945](https://github.com/analogjs/analog/issues/2945)) ([116298f](https://github.com/analogjs/analog/commit/116298f5690da4107a1914fff3f513540f87c1b3))
- **platform:** escape directory paths in route discovery globs ([#2939](https://github.com/analogjs/analog/issues/2939)) ([152ac6c](https://github.com/analogjs/analog/commit/152ac6c4fca036af01125fa83932b9070f0104d0))
- **platform:** match page endpoints with dot-delimited route groups ([#2980](https://github.com/analogjs/analog/issues/2980)) ([47658a4](https://github.com/analogjs/analog/commit/47658a41fd63809ac13715f1029078006ead5d6e))
- **platform:** opt glob-expanded route and content placeholders out of Vitest fsModuleCache ([#2973](https://github.com/analogjs/analog/issues/2973)) ([95b557d](https://github.com/analogjs/analog/commit/95b557d619c498f44ec99d61d50a5d231ad632ec))
- **platform:** register and fix i18n message extraction ([#2948](https://github.com/analogjs/analog/issues/2948)) ([480e211](https://github.com/analogjs/analog/commit/480e21165f5d8016f8e07634373fd2d6dcf06311))
- **router:** avoid Rolldown IMPORT_IS_UNDEFINED warning for h3.createEvent ([#2965](https://github.com/analogjs/analog/issues/2965)) ([d99f46b](https://github.com/analogjs/analog/commit/d99f46beaf97100239a6b25662bbb15e2c834c67))
- **router:** respect per-link preload settings in TanStack Angular Router ([#2912](https://github.com/analogjs/analog/issues/2912)) ([c675389](https://github.com/analogjs/analog/commit/c675389ca9b29db52be83e60e2475544219dc755))
- **router:** use v{version} tag in angular-router-signals-parity graft ([#2927](https://github.com/analogjs/analog/issues/2927)) ([175c126](https://github.com/analogjs/analog/commit/175c12616bd11939edf1c1d77566423d88a7a5d3))
- **storybook-angular:** support Storybook 10 and 11 ([#2982](https://github.com/analogjs/analog/issues/2982)) ([dbfdc0d](https://github.com/analogjs/analog/commit/dbfdc0d6938fe0fb7270817ee3984b8325accfc4))
- update stylesheet media on TanStack Start navigation ([#2900](https://github.com/analogjs/analog/issues/2900)) ([ab1aac2](https://github.com/analogjs/analog/commit/ab1aac25a3c6fcbacb3cc9c520fdbc4b10f8a896))
- **vite-plugin-angular:** alias synthetic NgModule imports when local name is occupied ([#2960](https://github.com/analogjs/analog/issues/2960)) ([c3f8aaf](https://github.com/analogjs/analog/commit/c3f8aafa6967f9107c15b2de642ca826c4ef2cbd))
- **vite-plugin-angular:** align HMR lifecycle, gating, and style updates ([#2953](https://github.com/analogjs/analog/issues/2953)) ([1718d1a](https://github.com/analogjs/analog/commit/1718d1ad5373b16deee20ab26251dd5d829c0610))
- **vite-plugin-angular:** align NGP type checking and component styles with Angular ([#2887](https://github.com/analogjs/analog/issues/2887)) ([de584fe](https://github.com/analogjs/analog/commit/de584fed0f7ed13ff29c93278e9ca88f15a7df38))
- **vite-plugin-angular:** detect Rolldown from Vite plugin context meta ([#2918](https://github.com/analogjs/analog/issues/2918)) ([b16a6cc](https://github.com/analogjs/analog/commit/b16a6cc24099fa07d4aab777483320de6e3c52d1))
- **vite-plugin-angular:** don't skip compiled output for paths containing '.d.' ([#2783](https://github.com/analogjs/analog/issues/2783)) ([75b24e0](https://github.com/analogjs/analog/commit/75b24e09f3468b158ebd59fb46b5de1ec2172d8b))
- **vite-plugin-angular:** exclude ?raw .ts imports in ngtsc compile plugin ([#2904](https://github.com/analogjs/analog/issues/2904)) ([8f26e31](https://github.com/analogjs/analog/commit/8f26e319ff50bfd24327d2403ea631bd502d61c7))
- **vite-plugin-angular:** fall back to env.mode in config hooks ([#2964](https://github.com/analogjs/analog/issues/2964)) ([9003f51](https://github.com/analogjs/analog/commit/9003f516912b8bbd6395d489557552a22eb1bf66))
- **vite-plugin-angular:** guard NGP TCB relocation when bare imports resolve differently ([#2947](https://github.com/analogjs/analog/issues/2947)) ([5172024](https://github.com/analogjs/analog/commit/5172024602dd9a21b9029a8b63db3017c3db720e))
- **vite-plugin-angular:** include fileReplacements targets in NGP program and type checker ([#2981](https://github.com/analogjs/analog/issues/2981)) ([2556775](https://github.com/analogjs/analog/commit/25567759290b72dc5f721ce7be2630c7cb316ee3))
- **vite-plugin-angular:** match Angular HMR IDs on case-insensitive file systems ([#2937](https://github.com/analogjs/analog/issues/2937)) ([2e31b0b](https://github.com/analogjs/analog/commit/2e31b0bfd83f1cdf6febfb10ac72575835f36159))
- **vite-plugin-angular:** match fileReplacements by resolved path ([#2879](https://github.com/analogjs/analog/issues/2879)) ([040feb1](https://github.com/analogjs/analog/commit/040feb103ef33eb2c7b110ed3b6e7698f4962c10))
- **vite-plugin-angular:** pass configured tsconfig name to NGP LSP type checker ([#2946](https://github.com/analogjs/analog/issues/2946)) ([e0508d6](https://github.com/analogjs/analog/commit/e0508d6223971f62a9a475d6fd49345cb4442c8c))
- **vite-plugin-angular:** prevent stale Vitest fsModuleCache and watch-mode transforms ([#2971](https://github.com/analogjs/analog/issues/2971)) ([74a1458](https://github.com/analogjs/analog/commit/74a1458e1eea8b47bd0790c42140449a13619e62))
- **vite-plugin-angular:** report every build diagnostic with its location ([#2890](https://github.com/analogjs/analog/issues/2890)) ([afb17f0](https://github.com/analogjs/analog/commit/afb17f0ede640a71c49dcb478266e42a70cd0ac7))
- **vite-plugin-angular:** report type diagnostics during vite build ([#2880](https://github.com/analogjs/analog/issues/2880)) ([37ccf1f](https://github.com/analogjs/analog/commit/37ccf1f55b7f714de88ef29e062f76c14b7f795d))
- **vite-plugin-angular:** require @ prefix when detecting Angular decorators ([#2906](https://github.com/analogjs/analog/issues/2906)) ([292c297](https://github.com/analogjs/analog/commit/292c297865b3302349fc6534c0122f408cfdc907))
- **vite-plugin-angular:** resolve aliased exports and cross-file NgModule tuples in fastCompile ([#2935](https://github.com/analogjs/analog/issues/2935)) ([ac637ac](https://github.com/analogjs/analog/commit/ac637ace1b8cc542a62bc16770f55e5214ba7e95))
- **vite-plugin-angular:** resolve local arrays in fastCompile NgModule metadata ([#2929](https://github.com/analogjs/analog/issues/2929)) ([167a1f0](https://github.com/analogjs/analog/commit/167a1f0b8b918b82f52298d28b02f4fa725c3fa3))
- **vite-plugin-angular:** restrict virtual raw module loading to registered paths ([#2922](https://github.com/analogjs/analog/issues/2922)) ([b4d5e8e](https://github.com/analogjs/analog/commit/b4d5e8ee95d5c492484cb1c144d56371ab087a2e))
- **vite-plugin-angular:** serve empty externalized component styles ([#2952](https://github.com/analogjs/analog/issues/2952)) ([ff4a6a7](https://github.com/analogjs/analog/commit/ff4a6a76715ee1682142767935e4c2f923436f96))
- **vite-plugin-angular:** serve styles requested without a component id ([#2889](https://github.com/analogjs/analog/issues/2889)) ([14e67ce](https://github.com/analogjs/analog/commit/14e67ced48a3269fc41b4605ba0c8a0003f25242))
- **vite-plugin-angular:** unwrap defaulted constructor params for fastCompile DI ([#2954](https://github.com/analogjs/analog/issues/2954)) ([2737194](https://github.com/analogjs/analog/commit/27371942e266198549147fe2b4376d633530fad3))
- **vite-plugin-angular:** use unique synthetic paths for inline component styles ([#2949](https://github.com/analogjs/analog/issues/2949)) ([d765c8b](https://github.com/analogjs/analog/commit/d765c8bd4a7267d75a69346d49de1b5ed0e2a405))
- **vite-plugin-nitro:** match page endpoints in nested route groups ([#2974](https://github.com/analogjs/analog/issues/2974)) ([5b5aeca](https://github.com/analogjs/analog/commit/5b5aeca28cb9a76614f199a800c97748686b84dd))
- **vite-plugin-nitro:** match page endpoints with dot-delimited route groups ([#2979](https://github.com/analogjs/analog/issues/2979)) ([591f27a](https://github.com/analogjs/analog/commit/591f27a2d1fd33e829b7aefd7f33e0705999e94b)), closes [analogjs/analog#2978](https://github.com/analogjs/analog/issues/2978)
- **vitest-angular:** disable Vitest fsModuleCache in pre-bundled build builder ([#2972](https://github.com/analogjs/analog/issues/2972)) ([dd22c7d](https://github.com/analogjs/analog/commit/dd22c7d1ca893873c9f35b2236a5f80166c12301))

### Features

- **platform:** expose read-only discoverFileRoutes API ([#2897](https://github.com/analogjs/analog/issues/2897)) ([70f75a0](https://github.com/analogjs/analog/commit/70f75a0c0b59e0ea2b373440693d1f37429719c5))
- **router:** add @analogjs/router/signals secondary entry point ([#2920](https://github.com/analogjs/analog/issues/2920)) ([40f677f](https://github.com/analogjs/analog/commit/40f677ff3ff8384be14f65b7c8e4b884698c4a95))
- **router:** add modern Angular 22.3 parity features to @analogjs/router/signals ([#2933](https://github.com/analogjs/analog/issues/2933)) ([89648ac](https://github.com/analogjs/analog/commit/89648ac17ec08de31281548944c9a88f917613bd))
- **router:** add pure toUrlTree() helper returning Angular UrlTree ([#2977](https://github.com/analogjs/analog/issues/2977)) ([d45e087](https://github.com/analogjs/analog/commit/d45e087149f9d41fb693896230b7893c1baac6b2))
- **router:** add TanStack Start and TanStack Router packages for Angular ([#2898](https://github.com/analogjs/analog/issues/2898)) ([c513d40](https://github.com/analogjs/analog/commit/c513d406aa06927f722b5f7df274b85a5cdddf39))
- **router:** forward RouterLink info input from LinkTo ([#2893](https://github.com/analogjs/analog/issues/2893)) ([07b77e9](https://github.com/analogjs/analog/commit/07b77e973cf84dc3a1e517169ff640270f0b59eb)), closes [analogjs/analog#2892](https://github.com/analogjs/analog/issues/2892)
- **vite-plugin-angular:** add backgroundTypeChecking for the NGP dev server ([#2934](https://github.com/analogjs/analog/issues/2934)) ([66a0190](https://github.com/analogjs/analog/commit/66a0190524f38c30f449e66dc4c5229b64fc46ae))
- **vite-plugin-angular:** support custom NGP type checker backends ([#2914](https://github.com/analogjs/analog/issues/2914)) ([42c8731](https://github.com/analogjs/analog/commit/42c8731d742e070dc23f120a0aca087795e34156))

### Performance Improvements

- **platform:** add Vite 8 / Rolldown hook filters to platform plugins ([#2966](https://github.com/analogjs/analog/issues/2966)) ([0b0aec5](https://github.com/analogjs/analog/commit/0b0aec5f230a1062d6b3ec8d315767190dfa0198))
- **router:** improve tree-shaking, APF output, and SSR subpath bundling ([#2919](https://github.com/analogjs/analog/issues/2919)) ([0ecdc5d](https://github.com/analogjs/analog/commit/0ecdc5d4dfc62fa17da3e91d27a94aeed34fc273))
- **vite-plugin-angular:** add Vite 8 / Rolldown hook filters ([#2967](https://github.com/analogjs/analog/issues/2967)) ([fe5cd89](https://github.com/analogjs/analog/commit/fe5cd89ed192b6291369b0c36d25d4bb43e8f161))
- **vite-plugin-angular:** batch watch-mode NGP type checks ([#2921](https://github.com/analogjs/analog/issues/2921)) ([51253d2](https://github.com/analogjs/analog/commit/51253d26ae025fc57cfa42d6b050da535289e76e))

# [3.1.0-beta.36](https://github.com/analogjs/analog/compare/v3.1.0-beta.35...v3.1.0-beta.36) (2026-12-09)

### Bug Fixes

- **storybook-angular:** support Storybook 10 and 11 ([#2982](https://github.com/analogjs/analog/issues/2982)) ([dbfdc0d](https://github.com/analogjs/analog/commit/dbfdc0d6938fe0fb7270817ee3984b8325accfc4))

# [3.1.0-beta.35](https://github.com/analogjs/analog/compare/v3.1.0-beta.34...v3.1.0-beta.35) (2026-12-09)

### Bug Fixes

- **vite-plugin-angular:** include fileReplacements targets in NGP program and type checker ([#2981](https://github.com/analogjs/analog/issues/2981)) ([2556775](https://github.com/analogjs/analog/commit/25567759290b72dc5f721ce7be2630c7cb316ee3))

# [3.1.0-beta.34](https://github.com/analogjs/analog/compare/v3.1.0-beta.33...v3.1.0-beta.34) (2026-12-09)

### Bug Fixes

- **platform:** match page endpoints with dot-delimited route groups ([#2980](https://github.com/analogjs/analog/issues/2980)) ([47658a4](https://github.com/analogjs/analog/commit/47658a41fd63809ac13715f1029078006ead5d6e))

# [3.1.0-beta.33](https://github.com/analogjs/analog/compare/v3.1.0-beta.32...v3.1.0-beta.33) (2026-12-09)

### Bug Fixes

- **vite-plugin-nitro:** match page endpoints with dot-delimited route groups ([#2979](https://github.com/analogjs/analog/issues/2979)) ([591f27a](https://github.com/analogjs/analog/commit/591f27a2d1fd33e829b7aefd7f33e0705999e94b)), closes [analogjs/analog#2978](https://github.com/analogjs/analog/issues/2978)

# [3.1.0-beta.32](https://github.com/analogjs/analog/compare/v3.1.0-beta.31...v3.1.0-beta.32) (2026-12-09)

### Bug Fixes

- **vite-plugin-nitro:** match page endpoints in nested route groups ([#2974](https://github.com/analogjs/analog/issues/2974)) ([5b5aeca](https://github.com/analogjs/analog/commit/5b5aeca28cb9a76614f199a800c97748686b84dd))

# [3.1.0-beta.31](https://github.com/analogjs/analog/compare/v3.1.0-beta.30...v3.1.0-beta.31) (2026-12-08)

### Features

- **router:** add pure toUrlTree() helper returning Angular UrlTree ([#2977](https://github.com/analogjs/analog/issues/2977)) ([d45e087](https://github.com/analogjs/analog/commit/d45e087149f9d41fb693896230b7893c1baac6b2))

# [3.1.0-beta.30](https://github.com/analogjs/analog/compare/v3.1.0-beta.29...v3.1.0-beta.30) (2026-12-08)

### Bug Fixes

- **platform:** opt glob-expanded route and content placeholders out of Vitest fsModuleCache ([#2973](https://github.com/analogjs/analog/issues/2973)) ([95b557d](https://github.com/analogjs/analog/commit/95b557d619c498f44ec99d61d50a5d231ad632ec))
- **vite-plugin-angular:** prevent stale Vitest fsModuleCache and watch-mode transforms ([#2971](https://github.com/analogjs/analog/issues/2971)) ([74a1458](https://github.com/analogjs/analog/commit/74a1458e1eea8b47bd0790c42140449a13619e62))
- **vitest-angular:** disable Vitest fsModuleCache in pre-bundled build builder ([#2972](https://github.com/analogjs/analog/issues/2972)) ([dd22c7d](https://github.com/analogjs/analog/commit/dd22c7d1ca893873c9f35b2236a5f80166c12301))

# [3.1.0-beta.29](https://github.com/analogjs/analog/compare/v3.1.0-beta.28...v3.1.0-beta.29) (2026-12-08)

### Features

- **vite-plugin-angular:** add backgroundTypeChecking for the NGP dev server ([#2934](https://github.com/analogjs/analog/issues/2934)) ([66a0190](https://github.com/analogjs/analog/commit/66a0190524f38c30f449e66dc4c5229b64fc46ae))

# [3.1.0-beta.28](https://github.com/analogjs/analog/compare/v3.1.0-beta.27...v3.1.0-beta.28) (2026-12-07)

### Bug Fixes

- **router:** avoid Rolldown IMPORT_IS_UNDEFINED warning for h3.createEvent ([#2965](https://github.com/analogjs/analog/issues/2965)) ([d99f46b](https://github.com/analogjs/analog/commit/d99f46beaf97100239a6b25662bbb15e2c834c67))
- **vite-plugin-angular:** fall back to env.mode in config hooks ([#2964](https://github.com/analogjs/analog/issues/2964)) ([9003f51](https://github.com/analogjs/analog/commit/9003f516912b8bbd6395d489557552a22eb1bf66))

### Performance Improvements

- **platform:** add Vite 8 / Rolldown hook filters to platform plugins ([#2966](https://github.com/analogjs/analog/issues/2966)) ([0b0aec5](https://github.com/analogjs/analog/commit/0b0aec5f230a1062d6b3ec8d315767190dfa0198))
- **vite-plugin-angular:** add Vite 8 / Rolldown hook filters ([#2967](https://github.com/analogjs/analog/issues/2967)) ([fe5cd89](https://github.com/analogjs/analog/commit/fe5cd89ed192b6291369b0c36d25d4bb43e8f161))

# [3.1.0-beta.27](https://github.com/analogjs/analog/compare/v3.1.0-beta.26...v3.1.0-beta.27) (2026-12-07)

### Bug Fixes

- **vite-plugin-angular:** alias synthetic NgModule imports when local name is occupied ([#2960](https://github.com/analogjs/analog/issues/2960)) ([c3f8aaf](https://github.com/analogjs/analog/commit/c3f8aafa6967f9107c15b2de642ca826c4ef2cbd))

# [3.1.0-beta.26](https://github.com/analogjs/analog/compare/v3.1.0-beta.25...v3.1.0-beta.26) (2026-12-07)

### Bug Fixes

- **platform:** escape directory paths in route discovery globs ([#2939](https://github.com/analogjs/analog/issues/2939)) ([152ac6c](https://github.com/analogjs/analog/commit/152ac6c4fca036af01125fa83932b9070f0104d0))

# [3.1.0-beta.25](https://github.com/analogjs/analog/compare/v3.1.0-beta.24...v3.1.0-beta.25) (2026-12-07)

### Bug Fixes

- **vite-plugin-angular:** align HMR lifecycle, gating, and style updates ([#2953](https://github.com/analogjs/analog/issues/2953)) ([1718d1a](https://github.com/analogjs/analog/commit/1718d1ad5373b16deee20ab26251dd5d829c0610))

# [3.1.0-beta.24](https://github.com/analogjs/analog/compare/v3.1.0-beta.23...v3.1.0-beta.24) (2026-12-07)

### Bug Fixes

- **vite-plugin-angular:** unwrap defaulted constructor params for fastCompile DI ([#2954](https://github.com/analogjs/analog/issues/2954)) ([2737194](https://github.com/analogjs/analog/commit/27371942e266198549147fe2b4376d633530fad3))

# [3.1.0-beta.23](https://github.com/analogjs/analog/compare/v3.1.0-beta.22...v3.1.0-beta.23) (2026-12-06)

### Bug Fixes

- **vite-plugin-angular:** serve empty externalized component styles ([#2952](https://github.com/analogjs/analog/issues/2952)) ([ff4a6a7](https://github.com/analogjs/analog/commit/ff4a6a76715ee1682142767935e4c2f923436f96))

# [3.1.0-beta.22](https://github.com/analogjs/analog/compare/v3.1.0-beta.21...v3.1.0-beta.22) (2026-12-06)

### Bug Fixes

- **platform:** register and fix i18n message extraction ([#2948](https://github.com/analogjs/analog/issues/2948)) ([480e211](https://github.com/analogjs/analog/commit/480e21165f5d8016f8e07634373fd2d6dcf06311))
- **vite-plugin-angular:** use unique synthetic paths for inline component styles ([#2949](https://github.com/analogjs/analog/issues/2949)) ([d765c8b](https://github.com/analogjs/analog/commit/d765c8bd4a7267d75a69346d49de1b5ed0e2a405))

# [3.1.0-beta.21](https://github.com/analogjs/analog/compare/v3.1.0-beta.20...v3.1.0-beta.21) (2026-12-06)

### Bug Fixes

- **platform:** emit hreflang alternate links in Nitro v3 localized sitemaps ([#2945](https://github.com/analogjs/analog/issues/2945)) ([116298f](https://github.com/analogjs/analog/commit/116298f5690da4107a1914fff3f513540f87c1b3))

# [3.1.0-beta.20](https://github.com/analogjs/analog/compare/v3.1.0-beta.19...v3.1.0-beta.20) (2026-12-06)

### Bug Fixes

- **vite-plugin-angular:** guard NGP TCB relocation when bare imports resolve differently ([#2947](https://github.com/analogjs/analog/issues/2947)) ([5172024](https://github.com/analogjs/analog/commit/5172024602dd9a21b9029a8b63db3017c3db720e))
- **vite-plugin-angular:** pass configured tsconfig name to NGP LSP type checker ([#2946](https://github.com/analogjs/analog/issues/2946)) ([e0508d6](https://github.com/analogjs/analog/commit/e0508d6223971f62a9a475d6fd49345cb4442c8c))

# [3.1.0-beta.19](https://github.com/analogjs/analog/compare/v3.1.0-beta.18...v3.1.0-beta.19) (2026-12-06)

### Bug Fixes

- **vite-plugin-angular:** match Angular HMR IDs on case-insensitive file systems ([#2937](https://github.com/analogjs/analog/issues/2937)) ([2e31b0b](https://github.com/analogjs/analog/commit/2e31b0bfd83f1cdf6febfb10ac72575835f36159))

### Performance Improvements

- **vite-plugin-angular:** batch watch-mode NGP type checks ([#2921](https://github.com/analogjs/analog/issues/2921)) ([51253d2](https://github.com/analogjs/analog/commit/51253d26ae025fc57cfa42d6b050da535289e76e))

# [3.1.0-beta.18](https://github.com/analogjs/analog/compare/v3.1.0-beta.17...v3.1.0-beta.18) (2026-12-06)

### Bug Fixes

- **vite-plugin-angular:** resolve aliased exports and cross-file NgModule tuples in fastCompile ([#2935](https://github.com/analogjs/analog/issues/2935)) ([ac637ac](https://github.com/analogjs/analog/commit/ac637ace1b8cc542a62bc16770f55e5214ba7e95))

# [3.1.0-beta.17](https://github.com/analogjs/analog/compare/v3.1.0-beta.16...v3.1.0-beta.17) (2026-12-06)

### Bug Fixes

- **vite-plugin-angular:** resolve local arrays in fastCompile NgModule metadata ([#2929](https://github.com/analogjs/analog/issues/2929)) ([167a1f0](https://github.com/analogjs/analog/commit/167a1f0b8b918b82f52298d28b02f4fa725c3fa3))

# [3.1.0-beta.16](https://github.com/analogjs/analog/compare/v3.1.0-beta.15...v3.1.0-beta.16) (2026-12-05)

### Features

- **router:** add modern Angular 22.3 parity features to @analogjs/router/signals ([#2933](https://github.com/analogjs/analog/issues/2933)) ([89648ac](https://github.com/analogjs/analog/commit/89648ac17ec08de31281548944c9a88f917613bd))

# [3.1.0-beta.15](https://github.com/analogjs/analog/compare/v3.1.0-beta.14...v3.1.0-beta.15) (2026-12-05)

### Bug Fixes

- **router:** use v{version} tag in angular-router-signals-parity graft ([#2927](https://github.com/analogjs/analog/issues/2927)) ([175c126](https://github.com/analogjs/analog/commit/175c12616bd11939edf1c1d77566423d88a7a5d3))

# [3.1.0-beta.14](https://github.com/analogjs/analog/compare/v3.1.0-beta.13...v3.1.0-beta.14) (2026-12-04)

### Features

- **router:** add @analogjs/router/signals secondary entry point ([#2920](https://github.com/analogjs/analog/issues/2920)) ([40f677f](https://github.com/analogjs/analog/commit/40f677ff3ff8384be14f65b7c8e4b884698c4a95))

# [3.1.0-beta.13](https://github.com/analogjs/analog/compare/v3.1.0-beta.12...v3.1.0-beta.13) (2026-12-04)

### Bug Fixes

- **vite-plugin-angular:** restrict virtual raw module loading to registered paths ([#2922](https://github.com/analogjs/analog/issues/2922)) ([b4d5e8e](https://github.com/analogjs/analog/commit/b4d5e8ee95d5c492484cb1c144d56371ab087a2e))

# [3.1.0-beta.12](https://github.com/analogjs/analog/compare/v3.1.0-beta.11...v3.1.0-beta.12) (2026-12-04)

### Performance Improvements

- **router:** improve tree-shaking, APF output, and SSR subpath bundling ([#2919](https://github.com/analogjs/analog/issues/2919)) ([0ecdc5d](https://github.com/analogjs/analog/commit/0ecdc5d4dfc62fa17da3e91d27a94aeed34fc273))

# [3.1.0-beta.11](https://github.com/analogjs/analog/compare/v3.1.0-beta.10...v3.1.0-beta.11) (2026-12-04)

### Bug Fixes

- **vite-plugin-angular:** don't skip compiled output for paths containing '.d.' ([#2783](https://github.com/analogjs/analog/issues/2783)) ([75b24e0](https://github.com/analogjs/analog/commit/75b24e09f3468b158ebd59fb46b5de1ec2172d8b))

# [3.1.0-beta.10](https://github.com/analogjs/analog/compare/v3.1.0-beta.9...v3.1.0-beta.10) (2026-12-04)

### Bug Fixes

- **vite-plugin-angular:** detect Rolldown from Vite plugin context meta ([#2918](https://github.com/analogjs/analog/issues/2918)) ([b16a6cc](https://github.com/analogjs/analog/commit/b16a6cc24099fa07d4aab777483320de6e3c52d1))

# [3.1.0-beta.9](https://github.com/analogjs/analog/compare/v3.1.0-beta.8...v3.1.0-beta.9) (2026-12-03)

### Features

- **vite-plugin-angular:** support custom NGP type checker backends ([#2914](https://github.com/analogjs/analog/issues/2914)) ([42c8731](https://github.com/analogjs/analog/commit/42c8731d742e070dc23f120a0aca087795e34156))

# [3.1.0-beta.8](https://github.com/analogjs/analog/compare/v3.1.0-beta.7...v3.1.0-beta.8) (2026-12-03)

### Bug Fixes

- **vite-plugin-angular:** require @ prefix when detecting Angular decorators ([#2906](https://github.com/analogjs/analog/issues/2906)) ([292c297](https://github.com/analogjs/analog/commit/292c297865b3302349fc6534c0122f408cfdc907))

# [3.1.0-beta.7](https://github.com/analogjs/analog/compare/v3.1.0-beta.6...v3.1.0-beta.7) (2026-12-03)

### Bug Fixes

- **router:** respect per-link preload settings in TanStack Angular Router ([#2912](https://github.com/analogjs/analog/issues/2912)) ([c675389](https://github.com/analogjs/analog/commit/c675389ca9b29db52be83e60e2475544219dc755))

# [3.1.0-beta.6](https://github.com/analogjs/analog/compare/v3.1.0-beta.5...v3.1.0-beta.6) (2026-12-02)

### Bug Fixes

- **astro-angular:** avoid destroying the SSR platform twice ([#2903](https://github.com/analogjs/analog/issues/2903)) ([68168e1](https://github.com/analogjs/analog/commit/68168e1e720f015715acb67f61be162615ed970e))

# [3.1.0-beta.5](https://github.com/analogjs/analog/compare/v3.1.0-beta.4...v3.1.0-beta.5) (2026-12-02)

### Bug Fixes

- **vite-plugin-angular:** exclude ?raw .ts imports in ngtsc compile plugin ([#2904](https://github.com/analogjs/analog/issues/2904)) ([8f26e31](https://github.com/analogjs/analog/commit/8f26e319ff50bfd24327d2403ea631bd502d61c7))

# [3.1.0-beta.4](https://github.com/analogjs/analog/compare/v3.1.0-beta.3...v3.1.0-beta.4) (2026-12-02)

### Bug Fixes

- update stylesheet media on TanStack Start navigation ([#2900](https://github.com/analogjs/analog/issues/2900)) ([ab1aac2](https://github.com/analogjs/analog/commit/ab1aac25a3c6fcbacb3cc9c520fdbc4b10f8a896))

### Features

- **router:** add TanStack Start and TanStack Router packages for Angular ([#2898](https://github.com/analogjs/analog/issues/2898)) ([c513d40](https://github.com/analogjs/analog/commit/c513d406aa06927f722b5f7df274b85a5cdddf39))

# [3.1.0-beta.3](https://github.com/analogjs/analog/compare/v3.1.0-beta.2...v3.1.0-beta.3) (2026-12-02)

### Features

- **platform:** expose read-only discoverFileRoutes API ([#2897](https://github.com/analogjs/analog/issues/2897)) ([70f75a0](https://github.com/analogjs/analog/commit/70f75a0c0b59e0ea2b373440693d1f37429719c5))

# [3.1.0-beta.2](https://github.com/analogjs/analog/compare/v3.1.0-beta.1...v3.1.0-beta.2) (2026-12-02)

### Bug Fixes

- **vite-plugin-angular:** align NGP type checking and component styles with Angular ([#2887](https://github.com/analogjs/analog/issues/2887)) ([de584fe](https://github.com/analogjs/analog/commit/de584fed0f7ed13ff29c93278e9ca88f15a7df38))

# [3.1.0-beta.1](https://github.com/analogjs/analog/compare/v3.0.2-beta.4...v3.1.0-beta.1) (2026-12-01)

### Features

- **router:** forward RouterLink info input from LinkTo ([#2893](https://github.com/analogjs/analog/issues/2893)) ([07b77e9](https://github.com/analogjs/analog/commit/07b77e973cf84dc3a1e517169ff640270f0b59eb)), closes [analogjs/analog#2892](https://github.com/analogjs/analog/issues/2892)

## [3.0.2-beta.4](https://github.com/analogjs/analog/compare/v3.0.2-beta.3...v3.0.2-beta.4) (2026-12-01)

### Bug Fixes

- **vite-plugin-angular:** report every build diagnostic with its location ([#2890](https://github.com/analogjs/analog/issues/2890)) ([afb17f0](https://github.com/analogjs/analog/commit/afb17f0ede640a71c49dcb478266e42a70cd0ac7))

## [3.0.2-beta.3](https://github.com/analogjs/analog/compare/v3.0.2-beta.2...v3.0.2-beta.3) (2026-12-01)

### Bug Fixes

- **vite-plugin-angular:** serve styles requested without a component id ([#2889](https://github.com/analogjs/analog/issues/2889)) ([14e67ce](https://github.com/analogjs/analog/commit/14e67ced48a3269fc41b4605ba0c8a0003f25242))

## [3.0.2-beta.2](https://github.com/analogjs/analog/compare/v3.0.2-beta.1...v3.0.2-beta.2) (2026-12-01)

### Bug Fixes

- **vite-plugin-angular:** report type diagnostics during vite build ([#2880](https://github.com/analogjs/analog/issues/2880)) ([37ccf1f](https://github.com/analogjs/analog/commit/37ccf1f55b7f714de88ef29e062f76c14b7f795d))

## [3.0.2-beta.1](https://github.com/analogjs/analog/compare/v3.0.1...v3.0.2-beta.1) (2026-11-30)

### Bug Fixes

- **vite-plugin-angular:** match fileReplacements by resolved path ([#2879](https://github.com/analogjs/analog/issues/2879)) ([040feb1](https://github.com/analogjs/analog/commit/040feb103ef33eb2c7b110ed3b6e7698f4962c10))

## [3.0.1](https://github.com/analogjs/analog/compare/v3.0.0...v3.0.1) (2026-11-30)

### Bug Fixes

- **platform:** ship AGENTS.md, plugin.json, and agent skill ([#2860](https://github.com/analogjs/analog/issues/2860)) ([5ae6b79](https://github.com/analogjs/analog/commit/5ae6b793518fecd4f73db794f9e47ca650da8eb4))
- **storybook-angular:** update preset file location ([#2885](https://github.com/analogjs/analog/issues/2885)) ([0bf5b6f](https://github.com/analogjs/analog/commit/0bf5b6feac2fb83ab3125abcc4700bcea21b3a73))
- **vite-plugin-angular:** allow host option to vite-dev-server builder ([#2863](https://github.com/analogjs/analog/issues/2863)) ([2fcbf3c](https://github.com/analogjs/analog/commit/2fcbf3cd6854d76bdd1e8a6a35c204bde0d2f119))
- **vite-plugin-angular:** keep component stylesheet edits in place for direct stylesheet requests ([#2857](https://github.com/analogjs/analog/issues/2857)) ([09c3037](https://github.com/analogjs/analog/commit/09c3037221f98b6fd4541b7a184833c10862db19))
- **vite-plugin-angular:** prefix the ngp fallback warning like the plugin's other warnings ([#2875](https://github.com/analogjs/analog/issues/2875)) ([1f4b3a7](https://github.com/analogjs/analog/commit/1f4b3a7bec24b7e28825026a14eda24636a55f6c))
- **vite-plugin-angular:** support multi-component HMR updates and pass through unknown @ng/component requests ([#2854](https://github.com/analogjs/analog/issues/2854)) ([2663eb4](https://github.com/analogjs/analog/commit/2663eb4a9f716209e654a4d28a78c1b9a52f9716))
- **vite-plugin-angular:** warn when ngp falls back to ngtsc in tests ([#2870](https://github.com/analogjs/analog/issues/2870)) ([dbf0fd3](https://github.com/analogjs/analog/commit/dbf0fd366dae1537370211484a037900000b4c87))
- **vite-plugin-nitro:** stop the SSR build from loading the config file ([#2859](https://github.com/analogjs/analog/issues/2859)) ([2d5042e](https://github.com/analogjs/analog/commit/2d5042ee28f7cad3ff358e39fd5a94fd7f220ac6))

## [3.0.1-beta.8](https://github.com/analogjs/analog/compare/v3.0.1-beta.7...v3.0.1-beta.8) (2026-11-30)

### Bug Fixes

- **storybook-angular:** update preset file location ([#2885](https://github.com/analogjs/analog/issues/2885)) ([0bf5b6f](https://github.com/analogjs/analog/commit/0bf5b6feac2fb83ab3125abcc4700bcea21b3a73))

## [3.0.1-beta.7](https://github.com/analogjs/analog/compare/v3.0.1-beta.6...v3.0.1-beta.7) (2026-11-27)

### Bug Fixes

- **vite-plugin-angular:** prefix the ngp fallback warning like the plugin's other warnings ([#2875](https://github.com/analogjs/analog/issues/2875)) ([1f4b3a7](https://github.com/analogjs/analog/commit/1f4b3a7bec24b7e28825026a14eda24636a55f6c))

## [3.0.1-beta.6](https://github.com/analogjs/analog/compare/v3.0.1-beta.5...v3.0.1-beta.6) (2026-11-27)

### Bug Fixes

- **vite-plugin-angular:** warn when ngp falls back to ngtsc in tests ([#2870](https://github.com/analogjs/analog/issues/2870)) ([dbf0fd3](https://github.com/analogjs/analog/commit/dbf0fd366dae1537370211484a037900000b4c87))

## [3.0.1-beta.5](https://github.com/analogjs/analog/compare/v3.0.1-beta.4...v3.0.1-beta.5) (2026-11-25)

### Bug Fixes

- **vite-plugin-angular:** allow host option to vite-dev-server builder ([#2863](https://github.com/analogjs/analog/issues/2863)) ([2fcbf3c](https://github.com/analogjs/analog/commit/2fcbf3cd6854d76bdd1e8a6a35c204bde0d2f119))

## [3.0.1-beta.4](https://github.com/analogjs/analog/compare/v3.0.1-beta.3...v3.0.1-beta.4) (2026-11-25)

### Bug Fixes

- **vite-plugin-nitro:** stop the SSR build from loading the config file ([#2859](https://github.com/analogjs/analog/issues/2859)) ([2d5042e](https://github.com/analogjs/analog/commit/2d5042ee28f7cad3ff358e39fd5a94fd7f220ac6))

## [3.0.1-beta.3](https://github.com/analogjs/analog/compare/v3.0.1-beta.2...v3.0.1-beta.3) (2026-11-25)

### Bug Fixes

- **platform:** ship AGENTS.md, plugin.json, and agent skill ([#2860](https://github.com/analogjs/analog/issues/2860)) ([5ae6b79](https://github.com/analogjs/analog/commit/5ae6b793518fecd4f73db794f9e47ca650da8eb4))

## [3.0.1-beta.2](https://github.com/analogjs/analog/compare/v3.0.1-beta.1...v3.0.1-beta.2) (2026-11-24)

### Bug Fixes

- **vite-plugin-angular:** keep component stylesheet edits in place for direct stylesheet requests ([#2857](https://github.com/analogjs/analog/issues/2857)) ([09c3037](https://github.com/analogjs/analog/commit/09c3037221f98b6fd4541b7a184833c10862db19))

## [3.0.1-beta.1](https://github.com/analogjs/analog/compare/v3.0.0...v3.0.1-beta.1) (2026-11-24)

### Bug Fixes

- **vite-plugin-angular:** support multi-component HMR updates and pass through unknown @ng/component requests ([#2854](https://github.com/analogjs/analog/issues/2854)) ([2663eb4](https://github.com/analogjs/analog/commit/2663eb4a9f716209e654a4d28a78c1b9a52f9716))

# [3.0.0](https://github.com/analogjs/analog/compare/v2.9.8...v3.0.0) (2026-11-24)

- feat(platform)!: register library page globs with Angular through analog.setup ([88ee690](https://github.com/analogjs/analog/commit/88ee690742a3d66adcd65ae6ffcc71ea2f5a9452))
- feat(platform)!: remove the style preprocessor module and tailwindPreprocessor ([2f07506](https://github.com/analogjs/analog/commit/2f075063b44851871ef2431d2b280343a45eb8d7))
- feat(router)!: align alpha typed routing with beta ([04fb0e9](https://github.com/analogjs/analog/commit/04fb0e93a3276948038f08d8c318c909b37bbc5c))
- feat(vite-plugin-nitro)!: take the Nitro config as the only argument ([23b6e55](https://github.com/analogjs/analog/commit/23b6e554c51207d6e7121df06391f8428c9b55f3))

### Bug Fixes

- add blog-app e2e post listing test and continuous serve config ([273b143](https://github.com/analogjs/analog/commit/273b14324855cb17d4f0b53199ee754c0a6fc85e))
- add CLAUDE.md to reference AGENTS.md ([715ec17](https://github.com/analogjs/analog/commit/715ec17b69b8947a37a7d7761ff559533c510671))
- **angular-compiler:** add package.json to release config ([e219ba2](https://github.com/analogjs/analog/commit/e219ba2ed9a20acb427acda2c8a5ac7c6edc04bd))
- **astro-angular:** add NGH client/server entries and focus hydration directive ([9317bc9](https://github.com/analogjs/analog/commit/9317bc9dd2847649e55a507f6a7e5592c4bc4d10))
- **astro-angular:** fix type and argument errors in getViteConfiguration ([3f36931](https://github.com/analogjs/analog/commit/3f3693137cbf25487ab6178fe95da7623ba3161b))
- **astro-angular:** make Astro Angular builds work on Windows CI ([e45fb72](https://github.com/analogjs/analog/commit/e45fb72c3afe63cb6449df2ac50d7021507b86e3))
- **astro-angular:** preserve rehype import in published middleware ([#2727](https://github.com/analogjs/analog/issues/2727)) ([cc8396d](https://github.com/analogjs/analog/commit/cc8396d61b0ebea4d09e1cf8c399f531bd73dba3))
- **astro-angular:** restore the server optimizeDeps entry lists ([3c2cdae](https://github.com/analogjs/analog/commit/3c2cdaed9a4cbe0409f801789b5c77565c664aa2))
- **astro-angular:** stop forcing JSX dev mode in production builds ([#2692](https://github.com/analogjs/analog/issues/2692)) ([0756b38](https://github.com/analogjs/analog/commit/0756b38060b03a008e7d22f59f1d5bf5d4aad61a))
- **astro-angular:** support signal and aliased outputs in client bootstrap ([#2684](https://github.com/analogjs/analog/issues/2684)) ([18ce97e](https://github.com/analogjs/analog/commit/18ce97e859770e719bbe8dfefa87e97d6f7db3d2)), closes [#2683](https://github.com/analogjs/analog/issues/2683)
- **content-plugin:** use type-only Tree import and update eslint config ([#2154](https://github.com/analogjs/analog/issues/2154)) ([aa42f02](https://github.com/analogjs/analog/commit/aa42f024d36c673e8dd9d2e1a268ee67ca038da0))
- **content:** align md4x and content tests with local renderer APIs ([eff74be](https://github.com/analogjs/analog/commit/eff74be679b0e62410c1da362d2bc6be3867cf7d))
- **content:** decode HTML entities in OG image markup ([#2774](https://github.com/analogjs/analog/issues/2774)) ([3f9677f](https://github.com/analogjs/analog/commit/3f9677f27ae6625e447101aa915959a1e01b5988))
- **content:** handle nested link targets and modified clicks in anchor navigation ([#2768](https://github.com/analogjs/analog/issues/2768)) ([a47a164](https://github.com/analogjs/analog/commit/a47a1644f27946e6f41eb9c09c268152820e849a))
- **content:** hoist content file bindings to module scope for Rolldown compatibility ([efc9767](https://github.com/analogjs/analog/commit/efc97673a5d73c37f59503626604f94b5b636e5e))
- **content:** load content resources inside the resource loader ([#2776](https://github.com/analogjs/analog/issues/2776)) ([c3189a5](https://github.com/analogjs/analog/commit/c3189a54134fbf329be3ec5e4a25ff0387576b72))
- **content:** make content packages build on Windows CI ([ea57af6](https://github.com/analogjs/analog/commit/ea57af69e81094e8f7df8fd069aaeda177a8a35b))
- **content:** md4x follow-ups for heal TOC, stream cancel and peer floor ([#2778](https://github.com/analogjs/analog/issues/2778)) ([ed452c6](https://github.com/analogjs/analog/commit/ed452c6561968a8c22db920736af0f364740d6c0))
- **content:** split devtools into a dedicated entrypoint ([8fcf903](https://github.com/analogjs/analog/commit/8fcf90344885549431a2f195d7f12434ce8aa2aa))
- **content:** use md4x heading ids and release the streamMarkdown reader ([#2770](https://github.com/analogjs/analog/issues/2770)) ([0c36d38](https://github.com/analogjs/analog/commit/0c36d38ec7f6206ab60ea10ec4f9c71a47257860))
- **create-analog:** accept versioned Angular templates ([#2639](https://github.com/analogjs/analog/issues/2639)) ([90bc193](https://github.com/analogjs/analog/commit/90bc193d973f03670ef47ef295719f5b298a3181))
- **create-analog:** add nitro and ofetch to dependencies when using pnpm ([9654db2](https://github.com/analogjs/analog/commit/9654db2b9478085e015ee0ecf174ae3ad3f581e9))
- **create-analog:** add rollup to devDependencies in latest, blog, and minimal templates ([54da765](https://github.com/analogjs/analog/commit/54da7659b5904f85150aec036d64b10dc4c71a44))
- **create-analog:** describe the build without Nitro-specific paths ([2118521](https://github.com/analogjs/analog/commit/2118521bb8595188a4bfb0c8644cd15dbe4abb56))
- **create-analog:** drop the vitest override from templates ([#2803](https://github.com/analogjs/analog/issues/2803)) ([48064b9](https://github.com/analogjs/analog/commit/48064b93181233c62c1fa2367d77e8ee1c427aa7))
- **create-analog:** pin nitro and ofetch to current prerelease versions ([a57018a](https://github.com/analogjs/analog/commit/a57018a86ab31d229c4bcad053afdbb9ae6ded54))
- **create-analog:** pin typescript to ~5.9.0 in templates ([4b45a59](https://github.com/analogjs/analog/commit/4b45a5959dbc497eb66cd437d1ae73a488cf9a87))
- **create-analog:** publish template-angular-v21 ([#2630](https://github.com/analogjs/analog/issues/2630)) ([287e8a7](https://github.com/analogjs/analog/commit/287e8a71f581fbc019ffdf3d8f16f50c03b120e5))
- **create-analog:** scaffold Tailwind v4 PostCSS config ([2681c11](https://github.com/analogjs/analog/commit/2681c11b7e8c8aa17ffdafb31cfac957173ed703))
- **create-analog:** scaffold vite-tsconfig-paths 6.1.1 and nitro 3.0.260903-beta ([99d992c](https://github.com/analogjs/analog/commit/99d992c98dea4e0d305eb2c4522b607f9d6b170c))
- declare the workspace packages docs-analog imports ([7d2f649](https://github.com/analogjs/analog/commit/7d2f6494bbc9bf737e0b21316086d4f8abb68bdc))
- declare the workspace packages streaming-app imports ([91b94a9](https://github.com/analogjs/analog/commit/91b94a9b39e38ff1f4f490e79d877d7a07269162))
- disable route type gen in blog app ([aad8a55](https://github.com/analogjs/analog/commit/aad8a55607898d2b42c93c3be27d21b9371d5eb2))
- fix overrides for nitropack ([0eb4274](https://github.com/analogjs/analog/commit/0eb42742857696c6c0843102af8eaeb1a930d64d))
- fix release process ([4c610db](https://github.com/analogjs/analog/commit/4c610db4e1e609cd9b6a13fb0f392b3fc76d305e))
- harden tailwind debug app HMR diagnostics ([aea14b1](https://github.com/analogjs/analog/commit/aea14b1aaf5a7ccb0e3e86a168af0a19fcfe9a81))
- isolate QueryClient per SSR request via InjectionToken factory ([b382293](https://github.com/analogjs/analog/commit/b382293b581b30164d50456601f481e9c4179ae4))
- **nx-plugin:** fall back to CJS require when loading @nx/angular/generators ([#2819](https://github.com/analogjs/analog/issues/2819)) ([69e06d5](https://github.com/analogjs/analog/commit/69e06d585ba1e4c8d7de2ecbb760fc32200c2298))
- **nx-plugin:** make generator and build configs work on Windows CI ([c9102ae](https://github.com/analogjs/analog/commit/c9102aeb6a75729099e9fabddadf4616aea60d9a))
- **nx-plugin:** register angular and nitro plugins in init generator template ([#2823](https://github.com/analogjs/analog/issues/2823)) ([30c5098](https://github.com/analogjs/analog/commit/30c5098e8f1c52c4e5efa5d08051b331ebc579ee))
- **nx-plugin:** restore Angular schematic compatibility with named exports ([#2183](https://github.com/analogjs/analog/issues/2183)) ([a546f7d](https://github.com/analogjs/analog/commit/a546f7d874e7f4f5e17811d7bc9626b0e6980b13))
- **nx-plugin:** seed agent context at the workspace root in the preset ([380fcef](https://github.com/analogjs/analog/commit/380fcefefe91a8b26f4d706e1a5b3bf855684663))
- **platform:** add tailwindCss to options interface ([a7ba1cf](https://github.com/analogjs/analog/commit/a7ba1cfed31071eb0f018051e2c05be881d8c41a))
- **platform:** allow Nitro v3 stable releases in optional peer range ([#2830](https://github.com/analogjs/analog/issues/2830)) ([dcf5ad7](https://github.com/analogjs/analog/commit/dcf5ad7c49c7d8d3b6e482b1f409391aafb172bf))
- **platform:** await async angular() plugin in platformPlugin ([8b339f9](https://github.com/analogjs/analog/commit/8b339f96f7f5d0191ddb842ff5781b58c1bf4a01))
- **platform:** await SSR dependency optimizer readiness in dev ([#2580](https://github.com/analogjs/analog/issues/2580)) ([7eb5d7e](https://github.com/analogjs/analog/commit/7eb5d7e88150ba9d0f70e821212ff1392de3ef20))
- **platform:** build the client environment and render around its output ([1fa842f](https://github.com/analogjs/analog/commit/1fa842f29279d2bd218c4a0d753a343fa84de274))
- **platform:** bundle exports-only Angular libraries for SSR ([#2662](https://github.com/analogjs/analog/issues/2662)) ([f08b0a1](https://github.com/analogjs/analog/commit/f08b0a15aafc324dc7b64398bfe7896d0f0824df))
- **platform:** cache page-route discovery for diagnostics ([d4e2d25](https://github.com/analogjs/analog/commit/d4e2d25c56fa01a118bf8f58f667f85450dd66c9))
- **platform:** declare the http sitemap and xhtml namespaces ([#2765](https://github.com/analogjs/analog/issues/2765)) ([ec66339](https://github.com/analogjs/analog/commit/ec663396f520765af5cb011a6f14b6a3449a7f92))
- **platform:** declare vite-plugin-nitro as a build prerequisite ([de59629](https://github.com/analogjs/analog/commit/de5962948da42ab330721413ab725eb344417568))
- **platform:** define the API prefix and i18n locales for custom servers ([3f8a72a](https://github.com/analogjs/analog/commit/3f8a72a06ae1324009caaebfeb40d85639a40eb5)), closes [analogjs/analog#2720](https://github.com/analogjs/analog/issues/2720)
- **platform:** emit debug reload reasons for content changes ([484d8e9](https://github.com/analogjs/analog/commit/484d8e9a5f4d73f2bfcb7729c1874ab1f2cb2750))
- **platform:** enhance route manifest generation to handle pathless layouts and prevent collisions ([#2181](https://github.com/analogjs/analog/issues/2181)) ([db2de8a](https://github.com/analogjs/analog/commit/db2de8adbcb6de2e3d5f31a111b55c73e4f76fb4))
- **platform:** fail the server build without the built document ([7063ba6](https://github.com/analogjs/analog/commit/7063ba645d93edf82193916f82896d632cc9493e))
- **platform:** honour narrower SSR route rules and give the SSR entry the full render context ([#2754](https://github.com/analogjs/analog/issues/2754)) ([a05a6fb](https://github.com/analogjs/analog/commit/a05a6fb9250e9882c245ad69e180a771fe13222d))
- **platform:** keep a user's esbuild config on Vite 8 ([096cdf8](https://github.com/analogjs/analog/commit/096cdf892ab5e56a7e75871a1b9d820213e0dc63)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **platform:** keep library routes opt-in ([#2421](https://github.com/analogjs/analog/issues/2421)) ([48b69ab](https://github.com/analogjs/analog/commit/48b69ab056f176fa1d90ea1576762001b9f4b704))
- **platform:** keep the transform exclusions for esbuild: false on Vite 8 ([9ae3c59](https://github.com/analogjs/analog/commit/9ae3c59508564928e5c98877bffe0c4d3c18b9b7)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **platform:** keep the user's ts/js transform config ([e749335](https://github.com/analogjs/analog/commit/e7493357dadfd22231bd229d4266627a75565e22)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **platform:** keep the virtual SSR renderer prerendering on nitro 3.0.260903-beta ([6c69681](https://github.com/analogjs/analog/commit/6c696811656514f0199d6348fce2f0591fd898f9))
- **platform:** limit SSR Angular package detection to fesm builds ([#2672](https://github.com/analogjs/analog/issues/2672)) ([cf9b555](https://github.com/analogjs/analog/commit/cf9b555aa26f1fea8adb0a630bd36964ca976b79)), closes [#2671](https://github.com/analogjs/analog/issues/2671)
- **platform:** load the Babel release bundled with the Angular compiler for the SSR linker ([d0ccbaa](https://github.com/analogjs/analog/commit/d0ccbaa87148a11bcff52e2b92f893fd58526eab))
- **platform:** make platform builds work on Windows CI ([5a42fb8](https://github.com/analogjs/analog/commit/5a42fb8616f67e6ed11c6a23e02fb8d74c5e1273))
- **platform:** make the server-fn transforms self-contained ([78c3bb5](https://github.com/analogjs/analog/commit/78c3bb56eec4fec881ec7e707ee11612bf84fc16))
- **platform:** match vitest.config.\* and double-quoted imports in separated plugins migration ([#2846](https://github.com/analogjs/analog/issues/2846)) ([ca3f6ec](https://github.com/analogjs/analog/commit/ca3f6ec4f2d21ae403f5492a47c4f81651aab1f0))
- **platform:** normalize route and content map keys to avoid absolute path leaks ([#2139](https://github.com/analogjs/analog/issues/2139)) ([9b06af1](https://github.com/analogjs/analog/commit/9b06af180526bbc3e4d4cf981545639d03b86bf8))
- **platform:** only generate typed routes when explicitly enabled ([3bded96](https://github.com/analogjs/analog/commit/3bded96b4b663124c4568f175a63710695817d58))
- **platform:** pass the nitro option as the nitro() argument in migration ([a017699](https://github.com/analogjs/analog/commit/a017699af4fa70d3eac80372d59c2f9a017bdc7d))
- **platform:** pre-bundle Angular's secondary entry points for SSR ([387d86c](https://github.com/analogjs/analog/commit/387d86c85c56c0f54911b05056aee07f21ba7796))
- **platform:** prepare Angular SSR independently of the Nitro version ([8668481](https://github.com/analogjs/analog/commit/866848144b8fc6c09739841195e5fe2674d7ce7b))
- **platform:** prerender the root route again ([14dbb1e](https://github.com/analogjs/analog/commit/14dbb1eeb2b66543edd2b25e8b996c5a6090a5bc))
- **platform:** recognize dynamic redirects in route diagnostics ([a1e8136](https://github.com/analogjs/analog/commit/a1e8136791098cc01b6b4eb45eccf9c58f6fcea6)), closes [analogjs/analog#2709](https://github.com/analogjs/analog/issues/2709)
- **platform:** refresh route diagnostics on route graph changes ([2262f54](https://github.com/analogjs/analog/commit/2262f54b3802a258ea3034b014a85086779ee5de))
- **platform:** reject i18n.workers: true with a custom server ([3de828a](https://github.com/analogjs/analog/commit/3de828aaeb99c84b0f8bdc332df0114ced19ae0d))
- **platform:** remove Rolldown replacePlugin from SSR build patch ([#2427](https://github.com/analogjs/analog/issues/2427)) ([1342874](https://github.com/analogjs/analog/commit/13428740fba30e8f55bc784c3611c4c936e6507f))
- **platform:** repair nitro wiring and complete the streaming route rule ([8e3d8db](https://github.com/analogjs/analog/commit/8e3d8dbf0a5b525ca5e5ea7b1fd0db9193b0e4b5))
- **platform:** resolve a relative entryServer for custom servers ([f2f6354](https://github.com/analogjs/analog/commit/f2f63549316dfc52a794bde9371a4dae9aba9d24))
- **platform:** resolve built SSR entry with a .js extension on Nitro v3 ([c2c282c](https://github.com/analogjs/analog/commit/c2c282c3699e979018d2dfb9d3680c8588a780e4))
- **platform:** resolve typed routes workspace root from the project root ([#2756](https://github.com/analogjs/analog/issues/2756)) ([e3e6de0](https://github.com/analogjs/analog/commit/e3e6de040533f491fc6c0abb804145b1043f13c1))
- **platform:** restore analog-app action and content examples ([583f75d](https://github.com/analogjs/analog/commit/583f75d69863da1dd4c96425c05010bac793e875))
- **platform:** run the Nitro dev environment in process ([de516a6](https://github.com/analogjs/analog/commit/de516a6b3d5c63862f33d5533c34d0ac98c71af8))
- **platform:** safe-access event.context.params in page endpoint wrapper ([5e00e91](https://github.com/analogjs/analog/commit/5e00e91596c246df49c413ad64b40f6e99547890))
- **platform:** set ngServerMode before the SSR entry evaluates ([07404f4](https://github.com/analogjs/analog/commit/07404f42f96d2a444d9a86eed1bebbe9071f741b))
- **platform:** set ngServerMode in the SSR entry after Angular compiles it ([#2755](https://github.com/analogjs/analog/issues/2755)) ([1813a4d](https://github.com/analogjs/analog/commit/1813a4d78421b9ef35f2f18f61a42fae0375d037))
- **platform:** ship the separated plugins migration code ([4e5cc00](https://github.com/analogjs/analog/commit/4e5cc0077081e486fb842aaca36085f4318ef30b))
- **platform:** skip localized routes and dedupe i18n prerender routes ([#2807](https://github.com/analogjs/analog/issues/2807)) ([2e0476f](https://github.com/analogjs/analog/commit/2e0476f760c58e39211cadd674514c2141abda06))
- **platform:** skip Nitro integration during tests ([220c6bc](https://github.com/analogjs/analog/commit/220c6bcd3116f936b72d7584ad1b853879c5a699))
- **platform:** stamp server function ids after Angular compilation ([d2ac4ab](https://github.com/analogjs/analog/commit/d2ac4ab982a7b4fe3d46e29cb5921a07e74979b7))
- **platform:** support Nx 24 by using Analog builders for platform targets ([#2674](https://github.com/analogjs/analog/issues/2674)) ([47fddbe](https://github.com/analogjs/analog/commit/47fddbe3d268ba30072dd6c9e1834401feb90c6a))
- **platform:** zone.js detection, worker-preset externals, per-request SSR fetch ([#2772](https://github.com/analogjs/analog/issues/2772)) ([e4b3c45](https://github.com/analogjs/analog/commit/e4b3c4562713f5b63c1c5f717f1610154de06a74))
- remove assert-deps from vite-plugin-angular ([50098fb](https://github.com/analogjs/analog/commit/50098fbbcbaed55129b49dfca176cbbfa620ac83))
- replace @semantic-release/npm with replace-plugin for version bumps ([9c3e4f2](https://github.com/analogjs/analog/commit/9c3e4f2d55c294f5ac6560db118e64004d0654fe))
- resolve all oxlint errors ([3800488](https://github.com/analogjs/analog/commit/3800488860cc0ec810a24256e6006cb18cf8179a))
- resolve stash conflict markers and fix dual Angular version SSR error ([0dfedd3](https://github.com/analogjs/analog/commit/0dfedd35619bf4db6d6e2680079a556409e4fcb7))
- **router,platform:** add vite-ignore to @angular/localize dynamic imports ([ee29c28](https://github.com/analogjs/analog/commit/ee29c282e597e1743f8884d9dd8cb78a8be5c26e))
- **router,platform:** use non-literal expressions for @angular/localize dynamic imports ([e6d1f1d](https://github.com/analogjs/analog/commit/e6d1f1d78fa802c4aee3cf324f86d9b7258b6252))
- **router:** abort a render whose client left before the handler ran ([a90453b](https://github.com/analogjs/analog/commit/a90453bc53fb9b480332dcc0b1e47e51eec15de3))
- **router:** abort renders the client left during setup, report stream errors ([9d8d5af](https://github.com/analogjs/analog/commit/9d8d5af2bf102bf3589a0d7be04441a76a6c0920))
- **router:** accept a redirect function in RedirectRouteMeta ([fc605a5](https://github.com/analogjs/analog/commit/fc605a5285c30a7aff36b4a67ec405a3156a77aa))
- **router:** defer route metadata setup during bootstrap ([e5d81b0](https://github.com/analogjs/analog/commit/e5d81b09c3359c5c4cff1ca653ad4e5528003a19))
- **router:** dehydrate on first post-render app-stable, not BEFORE_APP_SERIALIZED ([c85a625](https://github.com/analogjs/analog/commit/c85a6254ad0a4a7cbd3ddde32049af5efb4686bc))
- **router:** don't report a render the client walked away from ([25fe247](https://github.com/analogjs/analog/commit/25fe24737a8ef67c0c923a93256fdff900b84529))
- **router:** exclude Response from the serverFn result type ([#2703](https://github.com/analogjs/analog/issues/2703)) ([f1541d4](https://github.com/analogjs/analog/commit/f1541d40f93034401d77f387377c6baef2a5f997))
- **router:** export the i18n entry point ([f5b1174](https://github.com/analogjs/analog/commit/f5b117432269f9e0e35a91800c812f0b915695e8))
- **router:** fix SSR error responses, transfer state, request bodies, query keys and meta tags ([#2750](https://github.com/analogjs/analog/issues/2750)) ([9951424](https://github.com/analogjs/analog/commit/99514248fa4d31da4fd11b9a3a4aa3e340e7ba9c))
- **router:** forward prerender params and declare standard-schema peer dependency ([#2247](https://github.com/analogjs/analog/issues/2247)) ([5f8e912](https://github.com/analogjs/analog/commit/5f8e9125540f02211b4aec8b27e75c5eec607e87))
- **router:** import the $Fetch type from ofetch ([68653ae](https://github.com/analogjs/analog/commit/68653ae4b0e21eb23ea5d0cbf281e3bf4d4a6302))
- **router:** include query params in the prerender transfer state cache key ([c692635](https://github.com/analogjs/analog/commit/c6926354655bf03a1b316e3dc6d832bc58929032))
- **router:** keep createRoutes as a public export ([#2645](https://github.com/analogjs/analog/issues/2645)) ([9111f17](https://github.com/analogjs/analog/commit/9111f17458f24bf1606a980f232c802a5ceb991a))
- **router:** keep Node builtins external in the server bundle ([eeeaaf6](https://github.com/analogjs/analog/commit/eeeaaf69cf2f9f1cedae25734878b838ea977629))
- **router:** keep RESPONSE headers when dispatching a fetch-only event ([#2777](https://github.com/analogjs/analog/issues/2777)) ([8a9d240](https://github.com/analogjs/analog/commit/8a9d24075ba1c286f3e4f5b00316fb384f4deef9))
- **router:** last-writer-wins on duplicate queryHash in TransferState merge ([125807e](https://github.com/analogjs/analog/commit/125807e225ecafd4ba7bf83e165753a096eb6a6c))
- **router:** make router builds work on Windows CI ([6576c6a](https://github.com/analogjs/analog/commit/6576c6ad0550b090ca2eaa896b5cd54d0c8a4fda))
- **router:** pass request conversion errors to next() ([17a2bb0](https://github.com/analogjs/analog/commit/17a2bb02fbaa2dc217383814d06129270d8a1dba))
- **router:** pass requests on after a body parser read the body ([6a2a617](https://github.com/analogjs/analog/commit/6a2a61749c39a45f18609b8d1d4f5c8f2e71428b))
- **router:** prefer app routes over shared duplicates ([8201d06](https://github.com/analogjs/analog/commit/8201d067e5c505090e84794489cdee182d6e51a9))
- **router:** preserve app route precedence in production ([7c7e292](https://github.com/analogjs/analog/commit/7c7e29262bbba5606fea089887793657e4d16faf))
- **router:** preserve last-wins behavior for equal-priority collisions ([52f8d61](https://github.com/analogjs/analog/commit/52f8d61f2f611443ef864ba44e9f0d74b0dc73d1))
- **router:** read the streaming opt-out from the request ([f996745](https://github.com/analogjs/analog/commit/f996745ba665bbf8f4709d069f619555ced2d41c))
- **router:** register route metadata listeners during app init ([f246172](https://github.com/analogjs/analog/commit/f24617235459d4f2f9d629bc63db1dfa8b96ca5a))
- **router:** remove server-rendered route meta tags after hydration ([#2773](https://github.com/analogjs/analog/issues/2773)) ([6569bbc](https://github.com/analogjs/analog/commit/6569bbcc62f34fc41489a61e6f4e20c34b74de33))
- **router:** repair server functions after the main merge ([a0c3235](https://github.com/analogjs/analog/commit/a0c323543ea4d63233154398641c02ee45391192))
- **router:** report a failing server config on server function requests ([f58f04a](https://github.com/analogjs/analog/commit/f58f04aeba374bc0ff62a05ce2d8a56542491c6e))
- **router:** resolve type errors in router build ([b200929](https://github.com/analogjs/analog/commit/b200929ac959e2c93567a90ac06ff8bf1fc18e32))
- **router:** run same-origin server fetches in-process ([32fa048](https://github.com/analogjs/analog/commit/32fa0487011c813a1360d97552efbc426915dbbd))
- **router:** run server functions on fetch-native hosts and return 422 for invalid input ([#2753](https://github.com/analogjs/analog/issues/2753)) ([e7cc3dd](https://github.com/analogjs/analog/commit/e7cc3dd347198d0156e5c60b77401185aea13a2c))
- **router:** send TanStack Query mutation bodies as JSON and honour cancellation ([#2751](https://github.com/analogjs/analog/issues/2751)) ([7970838](https://github.com/analogjs/analog/commit/79708381cc9b3935abd458aef8b5013dddc13b29))
- **router:** server-function status, abort and input encoding fixes ([#2775](https://github.com/analogjs/analog/issues/2775)) ([6ec7b5f](https://github.com/analogjs/analog/commit/6ec7b5f16bb8793d1c440a306d4bcbe032014960))
- **router:** skip HTTP transfer cache for TanStack Query helpers ([#2769](https://github.com/analogjs/analog/issues/2769)) ([fb28994](https://github.com/analogjs/analog/commit/fb289945a003514ed578f9b2da094381ef1dc4b4))
- **router:** strip route groups from every page endpoint segment ([9d69dea](https://github.com/analogjs/analog/commit/9d69dead865b2632435a674ece99a61e476c0b11))
- **router:** support Nitro v2 and v3 in server utilities ([883a4fc](https://github.com/analogjs/analog/commit/883a4fcb941834beee9d5f0638020fedd7db79fa))
- **router:** transfer page load data when an internal fetch is provided ([7b81f29](https://github.com/analogjs/analog/commit/7b81f29f70eebb31b208cd26d3355b4015ff6d0b)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **router:** type RouteMeta resolvers and resource context ([4233dcb](https://github.com/analogjs/analog/commit/4233dcb2706c8793037b9eb0f4a3d69db63c7521))
- **router:** use safe header accessor in detectLocale ([3567b81](https://github.com/analogjs/analog/commit/3567b813d1dee6336550ee7c89e233519cdc5c95))
- **router:** use the BASE_URL origin for server fetches ([daa4920](https://github.com/analogjs/analog/commit/daa49206da5b8eb3f022fea60b24d6883b147cef))
- **router:** use the configured API prefix for FormAction fallback endpoints ([#2643](https://github.com/analogjs/analog/issues/2643)) ([a3f01c4](https://github.com/analogjs/analog/commit/a3f01c457e938291fbcff1d13dd9461f8fbd1fde))
- **router:** use the locale of a locale worker ([57dec63](https://github.com/analogjs/analog/commit/57dec63afd22b15b1219bfee12f51897b49e8c5b))
- **storybook-angular:** forward applyDecorators in testing ([#2236](https://github.com/analogjs/analog/issues/2236)) ([4d3c6c1](https://github.com/analogjs/analog/commit/4d3c6c166c24af8d342864b9f8a5da1349a17c4c))
- **storybook-angular:** make Storybook builds work on Windows CI ([5f46f59](https://github.com/analogjs/analog/commit/5f46f596e41c85360c72986bf64031664ee8e4d6))
- **storybook-angular:** update preset for Vite 8 compatibility ([#2153](https://github.com/analogjs/analog/issues/2153)) ([61fbcf0](https://github.com/analogjs/analog/commit/61fbcf0a25be4c245696807d074141ac529bb5f4))
- **tsrx-angular:** clean up dev type watcher and evict deleted cache entries ([#2840](https://github.com/analogjs/analog/issues/2840)) ([18cd97b](https://github.com/analogjs/analog/commit/18cd97b1657e8e943c3e16e44e0ee9244316e3a6))
- **tsrx-angular:** harden [@defer](https://github.com/defer) and [@boundary](https://github.com/boundary) block parsing ([#2841](https://github.com/analogjs/analog/issues/2841)) ([b363266](https://github.com/analogjs/analog/commit/b3632667be8cb8c1033a2c8aaa572173580fae57))
- **tsrx-angular:** normalize Windows paths in remapSourceMap ([#2843](https://github.com/analogjs/analog/issues/2843)) ([bb48ba1](https://github.com/analogjs/analog/commit/bb48ba1af7bd093a132da0656c3cd4f1e4418c52))
- **tsrx-angular:** preserve event and output handler parameter types ([#2844](https://github.com/analogjs/analog/issues/2844)) ([64a48ae](https://github.com/analogjs/analog/commit/64a48ae7d386f078717a71d4c45bd79d919e4d7e))
- **tsrx-angular:** respect tsconfig include/exclude and paths aliases in TsrxTypeGenerator ([#2842](https://github.com/analogjs/analog/issues/2842)) ([ac34b21](https://github.com/analogjs/analog/commit/ac34b21f949cdc53f5ad704b58143100cf011c70))
- **tsrx-angular:** support default imports, namespace member APIs, and module-scoped selectors ([#2845](https://github.com/analogjs/analog/issues/2845)) ([21a45a7](https://github.com/analogjs/analog/commit/21a45a74872aaff570d69bdf139099a981a5474b))
- **vite-plugin-angular:** apply @Injectable/@Service as a call in fastCompile JIT ([#2826](https://github.com/analogjs/analog/issues/2826)) ([26eb96f](https://github.com/analogjs/analog/commit/26eb96f6e4298aa5bd1c1a8446504026e311a14f))
- **vite-plugin-angular:** avoid stack overflow for large inline sourcemaps ([#2796](https://github.com/analogjs/analog/issues/2796)) ([af69897](https://github.com/analogjs/analog/commit/af69897f9af8ae535d20ef42f760eceb5f37fdb8)), closes [#2669](https://github.com/analogjs/analog/issues/2669)
- **vite-plugin-angular:** build program diagnostics before prepareEmit untags shim references ([#2690](https://github.com/analogjs/analog/issues/2690)) ([29ae58f](https://github.com/analogjs/analog/commit/29ae58fb6d18f7d4d4c261a13a573d594cd96abf))
- **vite-plugin-angular:** centralize stylesheet handling for hmr ([73a004f](https://github.com/analogjs/analog/commit/73a004f1bf82bdd8b3b180b1fe43749931260f4c))
- **vite-plugin-angular:** construct the JavaScript transformer again ([d342474](https://github.com/analogjs/analog/commit/d34247458169a77869cfd47d751c9862086b3c74))
- **vite-plugin-angular:** decide ngServerMode after other plugins set the consumer ([bfc7ab8](https://github.com/analogjs/analog/commit/bfc7ab89c1b5ef76a7b43ab94925419ed4453645)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **vite-plugin-angular:** dedupe isTestWatchMode and DRY tailwind injection ([a1c91c6](https://github.com/analogjs/analog/commit/a1c91c61503c62c61a997c0bff5f6b2e9a634b5f))
- **vite-plugin-angular:** defer liveReload CSS preprocessing to Vite load ([2dcf773](https://github.com/analogjs/analog/commit/2dcf773107db18d3a921c9e44a46804316dcd081))
- **vite-plugin-angular:** define ngServerMode for server environments ([813dad4](https://github.com/analogjs/analog/commit/813dad46ee3765f6d32257226fcd721a0e75767e))
- **vite-plugin-angular:** define ngServerMode for server environments in dev ([#2658](https://github.com/analogjs/analog/issues/2658)) ([295291a](https://github.com/analogjs/analog/commit/295291a4d3025bb0d104ddd1f195309a2e442b9c))
- **vite-plugin-angular:** define ngServerMode for server environments without an explicit consumer ([74e316f](https://github.com/analogjs/analog/commit/74e316f08e8de974a974cd3a5ec1fdd13442ec90)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **vite-plugin-angular:** don't include angularPlugin twice in plugin array ([d429a2d](https://github.com/analogjs/analog/commit/d429a2d7c45788d29c51a014ab384a14a9db30c8))
- **vite-plugin-angular:** emit ctorParameters and propDecorators in fastCompile class metadata ([#2667](https://github.com/analogjs/analog/issues/2667)) ([f6df7c8](https://github.com/analogjs/analog/commit/f6df7c8dd644eccfb24232b5fa5081062710cfce))
- **vite-plugin-angular:** ensure [@apply](https://github.com/apply) inside :host works with tailwindCss prefix config ([#2303](https://github.com/analogjs/analog/issues/2303)) ([497badc](https://github.com/analogjs/analog/commit/497badc3ff676a2e6e2810c6c4338c6de2edc187))
- **vite-plugin-angular:** evict stale metadata on file deletion ([92da97e](https://github.com/analogjs/analog/commit/92da97ec8b67bcd13bbb22080baa6b07a8288b7f))
- **vite-plugin-angular:** expand Compilation API roots from tsconfig paths and references ([#2290](https://github.com/analogjs/analog/issues/2290)) ([d4350b2](https://github.com/analogjs/analog/commit/d4350b2c84554f327c06e0ede8606fd44003b654))
- **vite-plugin-angular:** fail build on stylesheet errors and skip type-only edges ([#2771](https://github.com/analogjs/analog/issues/2771)) ([2d23234](https://github.com/analogjs/analog/commit/2d23234d25c0bf175f518e8d802692494e8f73ec))
- **vite-plugin-angular:** fix fastCompile type-only NgModule exports and component stylesheet processing ([#2752](https://github.com/analogjs/analog/issues/2752)) ([2e7f1df](https://github.com/analogjs/analog/commit/2e7f1dfcc67f667686ead641f0f41ebfab1e1938))
- **vite-plugin-angular:** fix NgtscProgram stylesheet resolution for external styles ([#2305](https://github.com/analogjs/analog/issues/2305)) ([9bb7a9c](https://github.com/analogjs/analog/commit/9bb7a9cf49f9fdd16f1dbe6f1444b8f1b3b02ac1))
- **vite-plugin-angular:** fix the Angular Compilation API dev path ([#2504](https://github.com/analogjs/analog/issues/2504)) ([2f875b5](https://github.com/analogjs/analog/commit/2f875b5f5ed932b231b977fc90dd98579f1cce7e))
- **vite-plugin-angular:** forward OXC compilation API and fix transform lang ([#2152](https://github.com/analogjs/analog/issues/2152)) ([db054c9](https://github.com/analogjs/analog/commit/db054c97af813e2aa9333450f75626c7fab687e5))
- **vite-plugin-angular:** gate liveReload stylesheet ids to watch mode ([5568146](https://github.com/analogjs/analog/commit/55681461eb0e89b809def99612d2d71b8632153e))
- **vite-plugin-angular:** handle > inside quoted class bindings ([2010565](https://github.com/analogjs/analog/commit/2010565a27797fc26ebb5a6af8619c43e3e41d6f))
- **vite-plugin-angular:** harden Tailwind [@reference](https://github.com/reference) handling and SSR coordination ([#2289](https://github.com/analogjs/analog/issues/2289)) ([4060566](https://github.com/analogjs/analog/commit/4060566895e82741196a1e56b614c184bd3776d7))
- **vite-plugin-angular:** ignore [class.foo] in ngClass conflict guard ([5ef798d](https://github.com/analogjs/analog/commit/5ef798d7945f72bc8d5cdc9b4daaa871af6a26a1))
- **vite-plugin-angular:** improve stylesheet registry compatibility with Tailwind ([#2326](https://github.com/analogjs/analog/issues/2326)) ([fe6c528](https://github.com/analogjs/analog/commit/fe6c528b14ebb10495526886ce3deb4e32eaa217))
- **vite-plugin-angular:** keep compilation state until all parallel environment builds end ([28e596e](https://github.com/analogjs/analog/commit/28e596effeb571446496e2460937ed349b3946f5))
- **vite-plugin-angular:** keep optional chaining when emitting expressions ([ff4cdea](https://github.com/analogjs/analog/commit/ff4cdeaf66480916e96123ec7112c00fe42ba896))
- **vite-plugin-angular:** keep template HMR in place after non-component file changes ([#2817](https://github.com/analogjs/analog/issues/2817)) ([e1d5a77](https://github.com/analogjs/analog/commit/e1d5a77fc2392bdc01e0c54650e358558a6f6cb3))
- **vite-plugin-angular:** lazy-load [@defer](https://github.com/defer) dependencies in fast compile ([#2784](https://github.com/analogjs/analog/issues/2784)) ([4ec2ae9](https://github.com/analogjs/analog/commit/4ec2ae9050a35e8933941a9317314f5b12a3ee79))
- **vite-plugin-angular:** let Vite choose legacy builder when no config.builder is set ([#2820](https://github.com/analogjs/analog/issues/2820)) ([aefadea](https://github.com/analogjs/analog/commit/aefadea28c716d9a888f69c11a86493745c90d31))
- **vite-plugin-angular:** load virtual raw ids in compilation-api plugin ([4a41cd0](https://github.com/analogjs/analog/commit/4a41cd0ee54217c621e0cd85135a571124b08772))
- **vite-plugin-angular:** make Angular Vite packages load configs cross-platform ([4afab61](https://github.com/analogjs/analog/commit/4afab617588238d0fa1c36838bd44b466fb25885))
- **vite-plugin-angular:** migrate legacy setup-vitest users ([#2235](https://github.com/analogjs/analog/issues/2235)) ([73d3a1e](https://github.com/analogjs/analog/commit/73d3a1e9e72e8e6aa8bf54ee7f2a2fa7d77c915a))
- **vite-plugin-angular:** pass tsconfig angularCompilerOptions to NGP ([#2790](https://github.com/analogjs/analog/issues/2790)) ([777b228](https://github.com/analogjs/analog/commit/777b228cc9b3f459ecd51a612982c8b33ee5a3bd))
- **vite-plugin-angular:** preserve import.meta during Vitest downleveling ([#2737](https://github.com/analogjs/analog/issues/2737)) ([dfa2401](https://github.com/analogjs/analog/commit/dfa2401b3dbaf2b55c9fb161882c0f86a4bfd252))
- **vite-plugin-angular:** release compiler state when watched projects close ([#2739](https://github.com/analogjs/analog/issues/2739)) ([dc95070](https://github.com/analogjs/analog/commit/dc95070f2036526cb42bc4447279cdb705df6462))
- **vite-plugin-angular:** remove duplicate hmr option ([#2204](https://github.com/analogjs/analog/issues/2204)) ([aa90171](https://github.com/analogjs/analog/commit/aa9017130078f9749756143ffe1ab3307b405649))
- **vite-plugin-angular:** remove redundant normalizeIncludeGlob import ([81a6ca0](https://github.com/analogjs/analog/commit/81a6ca0b2c1cb018eb97718ee1458a8d9c8bde55))
- **vite-plugin-angular:** resolve builder outputPath from workspace root ([#2663](https://github.com/analogjs/analog/issues/2663)) ([567c3eb](https://github.com/analogjs/analog/commit/567c3eb28e87a9ee7a0738c4f000f31d0cf6b6a1))
- **vite-plugin-angular:** resolve style ?inline URLs that Vitest re-resolves from fsModuleCache ([#2828](https://github.com/analogjs/analog/issues/2828)) ([37c9ec0](https://github.com/analogjs/analog/commit/37c9ec0ef28c27aaf70f74b31ff07b7fcbf8f4e6))
- **vite-plugin-angular:** resolve symlinks in ngtsc compile plugin paths ([#2787](https://github.com/analogjs/analog/issues/2787)) ([7ad25e2](https://github.com/analogjs/analog/commit/7ad25e297826b3f586d6fe601b7fb14831643007))
- **vite-plugin-angular:** restore alpha dependency linker configuration ([#2579](https://github.com/analogjs/analog/issues/2579)) ([55f189d](https://github.com/analogjs/analog/commit/55f189d4ca154fb370b174a04a7758267b6d12d0))
- **vite-plugin-angular:** restore imports and declarations lost in the main merge ([46d1968](https://github.com/analogjs/analog/commit/46d1968d37420fe000fe9aec0e37d2abe867c9da))
- **vite-plugin-angular:** restore missing test imports and mocks ([3d6c721](https://github.com/analogjs/analog/commit/3d6c721f70e4838ca72c7a835ced853c8f63db69))
- **vite-plugin-angular:** restore rxjs optimizeDeps prebundling ([c994d14](https://github.com/analogjs/analog/commit/c994d1427584df408e1dc431a7d23b780a54b02f))
- **vite-plugin-angular:** restrict metadata extraction to component decorators ([aec4836](https://github.com/analogjs/analog/commit/aec4836c60a2aa6164a61d0059d6cb939a0d7334))
- **vite-plugin-angular:** run setup-vitest migration without @nx/devkit ([#2659](https://github.com/analogjs/analog/issues/2659)) ([4863e70](https://github.com/analogjs/analog/commit/4863e708b09c3c7bed495395b3b6adc211257804))
- **vite-plugin-angular:** scope `style` package-export condition to .css imports ([#2330](https://github.com/analogjs/analog/issues/2330)) ([0920b62](https://github.com/analogjs/analog/commit/0920b623fc225ceb180ff02fcd25a7ef6f78fdf7))
- **vite-plugin-angular:** stop matching .tsrx in TS extension regex ([b8b9048](https://github.com/analogjs/analog/commit/b8b9048dd619df5c4562616e900959e61849833e))
- **vite-plugin-angular:** suppress node_modules sourcemap warnings during dev ([1be0e83](https://github.com/analogjs/analog/commit/1be0e832e1ae85b5534c16915cc497efbea18fb5))
- **vite-plugin-angular:** translate Windows paths at NGP WebAssembly boundary ([#2811](https://github.com/analogjs/analog/issues/2811)) ([506d646](https://github.com/analogjs/analog/commit/506d6465a928b74277f510d507f53222d6ec9d46))
- **vite-plugin-angular:** use empty string instead of undefined for mapRoot/sourceRoot overrides ([#2320](https://github.com/analogjs/analog/issues/2320)) ([1c210e3](https://github.com/analogjs/analog/commit/1c210e3458da3da8d553b3af73e597df6649a725))
- **vite-plugin-angular:** use preprocessed styles in fastCompile class metadata ([#2827](https://github.com/analogjs/analog/issues/2827)) ([9c032a3](https://github.com/analogjs/analog/commit/9c032a3570f09be6ce42aab264947ee95336b43b))
- **vite-plugin-angular:** wire linker plugin into compilation-API deps optimizer ([39b5a4a](https://github.com/analogjs/analog/commit/39b5a4a9f0cc5d7906107414f7b9053576585920))
- **vite-plugin-nitro:** align with nitro 3.0.260903-beta ([09847cb](https://github.com/analogjs/analog/commit/09847cb3a4e1f2403c6228d7b200f65e1948861d))
- **vite-plugin-nitro:** avoid SSR entry lookup for ssr:false apps with empty prerender routes ([4200fd8](https://github.com/analogjs/analog/commit/4200fd8ca8c6bc5e8b135213d467c0bddb7b0c24))
- **vite-plugin-nitro:** build sitemap before server with Environment API ([#2847](https://github.com/analogjs/analog/issues/2847)) ([691d89e](https://github.com/analogjs/analog/commit/691d89e8295291950c0f90e8c18f55949eac69d8))
- **vite-plugin-nitro:** build-output leak in Nitro renderer artifacts ([#2138](https://github.com/analogjs/analog/issues/2138)) ([464265e](https://github.com/analogjs/analog/commit/464265e339ac5286cb15ade950f23014a4b3ea57))
- **vite-plugin-nitro:** clean alias map, emptyOutDir, dev-server rebuild watcher, and node-web-bridge error handling ([#2141](https://github.com/analogjs/analog/issues/2141)) ([b95e39d](https://github.com/analogjs/analog/commit/b95e39da4e8e20312b358b37c5140cd41e6acfae))
- **vite-plugin-nitro:** emit the server-fn-id export as a build entry ([d7dc36a](https://github.com/analogjs/analog/commit/d7dc36a4e4163a0f3b0c70c5969beb0d72024659))
- **vite-plugin-nitro:** enforce path boundary in generated API middleware ([3a4f218](https://github.com/analogjs/analog/commit/3a4f218ce59dc658560926889e9eb44fb403846a))
- **vite-plugin-nitro:** exclude internal routes and honour per-route config in sitemap ([#2808](https://github.com/analogjs/analog/issues/2808)) ([75e9a3b](https://github.com/analogjs/analog/commit/75e9a3be3bd91f11e7756f9379aabcd0a4f63af6))
- **vite-plugin-nitro:** fail on invalid Vercel build output ([73dd7dd](https://github.com/analogjs/analog/commit/73dd7dd5929fbc0e36dc1bea66fadf6ef85e522c))
- **vite-plugin-nitro:** make Nitro plugin builds work on Windows CI ([8c6ff82](https://github.com/analogjs/analog/commit/8c6ff82376a1d0c2a89ad0577928df360c7a43c9))
- **vite-plugin-nitro:** prevent setting headers with keys starting with ':' ([#2180](https://github.com/analogjs/analog/issues/2180)) ([c53a135](https://github.com/analogjs/analog/commit/c53a135f87bf76fe6211c81b6239ecab0066613a))
- **vite-plugin-nitro:** remove client index.html shell whenever SSR is enabled ([#2702](https://github.com/analogjs/analog/issues/2702)) ([2a3fc0c](https://github.com/analogjs/analog/commit/2a3fc0cb25482c4227e3a658995d2d67c8a44129))
- **vite-plugin-nitro:** resolve locale worker runtime files from the build ([1b4858c](https://github.com/analogjs/analog/commit/1b4858cf6e63d7ebe608d5258722e4d46d67f147))
- **vite-plugin-nitro:** restore server function exports and lost imports ([a2d883b](https://github.com/analogjs/analog/commit/a2d883bd2706ea01f207a43529c7238690ca08d2))
- **vite-plugin-nitro:** update nitro to 3.0.260415-beta ([#2300](https://github.com/analogjs/analog/issues/2300)) ([d351d28](https://github.com/analogjs/analog/commit/d351d2818a4f13b178f30279b73f67c7967a55f4))
- **vitest-angular:** clean generated snapshot ids ([#2238](https://github.com/analogjs/analog/issues/2238)) ([775ff97](https://github.com/analogjs/analog/commit/775ff974995f68a57b6d36003dbdd83addb0675d))
- **vitest-angular:** make Vitest Angular packages work on Windows CI ([eb871bd](https://github.com/analogjs/analog/commit/eb871bd2a378a8bb0240e3ec1195bd7674e60efd))
- **vitest-angular:** mark Angular DevKit peers optional and document content injection context ([#2832](https://github.com/analogjs/analog/issues/2832)) ([ad0d760](https://github.com/analogjs/analog/commit/ad0d7607fd4c0a5e087ee94523c8253975fb9eba))
- **vitest-angular:** normalize snapshot whitespace ([#2237](https://github.com/analogjs/analog/issues/2237)) ([8853dc0](https://github.com/analogjs/analog/commit/8853dc00eae161178db8a0c9aba21496cb42a272))
- **vitest-angular:** remove duplicate TestBed init in tanstack-query-app tests ([cc41d7b](https://github.com/analogjs/analog/commit/cc41d7bc055299324d28cb2f82b255804a114a51))
- **vitest-angular:** repair the test setup entry points after the main merge ([a605658](https://github.com/analogjs/analog/commit/a60565813ad68d3662d4d495be18afeafc0ae7dd))
- **vitest-angular:** use process.once to prevent listener accumulation ([#2143](https://github.com/analogjs/analog/issues/2143)) ([f434fd6](https://github.com/analogjs/analog/commit/f434fd62c3d85c1fc2dbfae89de65eff1fff3499))

### chore

- latest dependencies, include astro in builds, typescript v6 hygiene ([#2171](https://github.com/analogjs/analog/issues/2171)) ([1d35ba3](https://github.com/analogjs/analog/commit/1d35ba3fbca7f68a67b6b0acb9173d8064273242))

### Features

- add bundle size analysis and comparison workflows with associated scripts and fixtures ([#2230](https://github.com/analogjs/analog/issues/2230)) ([7a8cab1](https://github.com/analogjs/analog/commit/7a8cab1ef46d4498006386cad6ef6c9633775ddc))
- add logFile option to debug system ([#2228](https://github.com/analogjs/analog/issues/2228)) ([65d7de7](https://github.com/analogjs/analog/commit/65d7de709ca75b41d70fc3c0e601f2621a7b6351))
- add Vite 8 OXC config support to storybook and astro packages ([#2121](https://github.com/analogjs/analog/issues/2121)) ([62987d3](https://github.com/analogjs/analog/commit/62987d3b63cbf9d38d0106ca9a4f4fe4d004aec1))
- **astro-angular:** add a transformFilter option registered through analog.setup ([a93e671](https://github.com/analogjs/analog/commit/a93e6715367f9fcdaf5409a46cf7a0e3eea12b03))
- bump package.json to 3.0.0-alpha ([19472aa](https://github.com/analogjs/analog/commit/19472aab8ab72e1834e902ae34449ffe402dea25))
- bump to Angular v22 packages ([cd2883b](https://github.com/analogjs/analog/commit/cd2883b549f7be4a4bd7abb005d7bdfa1c4425a6))
- **content:** add experimental content DevTools browser panel ([#2157](https://github.com/analogjs/analog/issues/2157)) ([d06a07a](https://github.com/analogjs/analog/commit/d06a07ae500dba4f5234865841906684af716331))
- **content:** add experimental md4x content rendering pipeline ([#2156](https://github.com/analogjs/analog/issues/2156)) ([da1d372](https://github.com/analogjs/analog/commit/da1d3728273fe1fb24c185c33ee418dd6876f312))
- **content:** enhance content-file-resource and parse-raw-content-file with schema validation ([#2148](https://github.com/analogjs/analog/issues/2148)) ([94d274a](https://github.com/analogjs/analog/commit/94d274a66b166b93797eb01b19caa6b42259adfa))
- **content:** remove the content devtools entry point ([d09ddd7](https://github.com/analogjs/analog/commit/d09ddd7be824821c939b9a957090515e50d05540))
- **create-analog:** add a NestJS server option behind a default ([f1b36ed](https://github.com/analogjs/analog/commit/f1b36ed9e883ab9e85cf0d037d1ecd4762826904)), closes [analogjs/analog#2725](https://github.com/analogjs/analog/issues/2725)
- **create-analog:** scaffold nitro() from @analogjs/vite-plugin-nitro ([00664de](https://github.com/analogjs/analog/commit/00664de9dc87758753d7711e13730416f78da7bc))
- demo app integration with typed routes and live data ([69eac8e](https://github.com/analogjs/analog/commit/69eac8e01362a7f0ead0457191e6578fe2a81e95))
- demonstrate definePageLoadQueries in tanstack-query-app ([dec315e](https://github.com/analogjs/analog/commit/dec315e00e6de132f2b73aa296454c26a2d45777))
- **docs:** add AI integrations guide ([#2234](https://github.com/analogjs/analog/issues/2234)) ([29d228b](https://github.com/analogjs/analog/commit/29d228b9a7d552f4e9fc10c03c1d0fbe1fe30910))
- **nx-plugin:** drop Tailwind v2/v3 support, require v4+ ([d9e607e](https://github.com/analogjs/analog/commit/d9e607eaf3cbeb7789298e059dc2e52667ba37dd))
- **nx-plugin:** lower the minimum supported Nx version to 21.2 ([#2694](https://github.com/analogjs/analog/issues/2694)) ([c0fbfab](https://github.com/analogjs/analog/commit/c0fbfab1bc492ea56ee0ec9facd2a4f42de11be3))
- **nx-plugin:** scaffold angular() and nitro() in the app generator ([6981cb2](https://github.com/analogjs/analog/commit/6981cb21346d522f2db578fa7a226286fba9201f))
- OXC test downlevel, router exports, platform plugin ordering, build improvements ([#2117](https://github.com/analogjs/analog/issues/2117)) ([2044f7b](https://github.com/analogjs/analog/commit/2044f7bd4a784e86c7dbb2efc243ef03b3f82f26))
- **platform:** add dev-time route idiom diagnostics ([befa033](https://github.com/analogjs/analog/commit/befa033c6e245f99e37e1d257abae506a443832e))
- **platform:** add generic style-pipeline hooks for community plugins ([#2245](https://github.com/analogjs/analog/issues/2245)) ([df8971a](https://github.com/analogjs/analog/commit/df8971a50be6f00715a01d3ee66ceea07e3c71f0))
- **platform:** add nitro() from @analogjs/vite-plugin-nitro in migration ([e92e9cf](https://github.com/analogjs/analog/commit/e92e9cf7f139b6536a676d0c33d1434e00041e0a))
- **platform:** add shiki skipLangs option for analog v3 ([#2239](https://github.com/analogjs/analog/issues/2239)) ([ec6bc0f](https://github.com/analogjs/analog/commit/ec6bc0f60033fe8748e3b5281d70d7289711c907))
- **platform:** add the server option for custom servers ([e416d6e](https://github.com/analogjs/analog/commit/e416d6e4409ae8c6be01c9688c6fbedc4ad1605a)), closes [analogjs/analog#2711](https://github.com/analogjs/analog/issues/2711)
- **platform:** align Vite 8 / Rolldown integration with native Vite APIs ([#2124](https://github.com/analogjs/analog/issues/2124)) ([cd6df36](https://github.com/analogjs/analog/commit/cd6df36ecf3c49847aad247dae750662ab8760de))
- **platform:** auto-discover library route directories and fail build on route collisions ([#2217](https://github.com/analogjs/analog/issues/2217)) ([4569579](https://github.com/analogjs/analog/commit/4569579273da1524dee691559b7799af76e804c5))
- **platform:** drop the experimental.stylePipeline option ([6150440](https://github.com/analogjs/analog/commit/6150440e71c35f7e5189732f0d978ad64420f45d))
- **platform:** export tailwindPreprocessor for Analog Vite config ([971b2a8](https://github.com/analogjs/analog/commit/971b2a82c9c0c76e0a80483b9483503139c9ec7e))
- **platform:** integrate obug structured debug logging ([#2223](https://github.com/analogjs/analog/issues/2223)) ([9089be2](https://github.com/analogjs/analog/commit/9089be20153465dec55e45afcab91b30115d588d))
- **platform:** migrate to nitro/vite and split analog() into analog() + angular() + nitro() ([#2343](https://github.com/analogjs/analog/issues/2343)) ([a498926](https://github.com/analogjs/analog/commit/a49892601d06efe6c67d5f5f5aeafdf6c77607cf)), closes [#2035](https://github.com/analogjs/analog/issues/2035) [#2188](https://github.com/analogjs/analog/issues/2188)
- **platform:** register the content transform filter through analog.setup ([c174d99](https://github.com/analogjs/analog/commit/c174d99e64a3e4bdbf5d3591082093f5e4b21559))
- **platform:** route manifest generation, typed routes plugin, and JSON-LD manifest ([4dcdc85](https://github.com/analogjs/analog/commit/4dcdc8562542ba2c93c8827f8dccb1e7422736dd))
- **platform:** simplify deps-plugin and fix shiki highlighter init ([#2150](https://github.com/analogjs/analog/issues/2150)) ([7cc36db](https://github.com/analogjs/analog/commit/7cc36db15113ecb27237524a5032437259a59326))
- **platform:** support Nitro v2 and Nitro v3 ([49d46a1](https://github.com/analogjs/analog/commit/49d46a1023763f965336b07f779af0746ba17ac2))
- **platform:** support Nitro v3 RC ([#2707](https://github.com/analogjs/analog/issues/2707)) ([44eaec3](https://github.com/analogjs/analog/commit/44eaec324b2bd937874df6da5d9974e531e23ecc))
- **platform:** support Nitro v3 RC 3.0.261103-rc ([#2732](https://github.com/analogjs/analog/issues/2732)) ([693cf75](https://github.com/analogjs/analog/commit/693cf75511b0af9c53a7ccc743dc462a566f7f00))
- **platform:** support streaming SSR on Nitro v2 and v3 ([0005804](https://github.com/analogjs/analog/commit/0005804461e8bf3a5dde26ab23434677ccb11328))
- **platform:** use Fetchable server entries for analog({ server }) ([#2729](https://github.com/analogjs/analog/issues/2729)) ([2e8d867](https://github.com/analogjs/analog/commit/2e8d8675db5d1cb84a07e7a56bf3eea18f37cfd2))
- release 3.0.0-alpha.1 ([9b02f44](https://github.com/analogjs/analog/commit/9b02f442ee5ce7be92ed326aa038b136a6bf9319))
- **router:** add definePageLoadQueries helper ([1983157](https://github.com/analogjs/analog/commit/1983157434eaed6b04731a44d87481d4e282f42f))
- **router:** add typed file routes with codegen and Standard Schema validation with JSON-LD support ([#2125](https://github.com/analogjs/analog/issues/2125)) ([9ed63a6](https://github.com/analogjs/analog/commit/9ed63a6b98185e0e5ebc67a09986b6ba65269dca))
- **router:** add typed route path utilities and validation error handling ([f4c63da](https://github.com/analogjs/analog/commit/f4c63dafdb3a990c21cb3be8d69a8092ff507e04))
- **router:** add typed server primitives and TanStack Query integration ([#2149](https://github.com/analogjs/analog/issues/2149)) ([79f3e98](https://github.com/analogjs/analog/commit/79f3e98ba409ed96c3c836928db38256e1c7103e))
- **router:** defineApiRoute with Standard Schema validation ([69873d0](https://github.com/analogjs/analog/commit/69873d0c2f77800de9174884a33fc7586b02a430))
- **router:** hydrate route-data \_\_analogQueries on ResolveEnd ([f9ba111](https://github.com/analogjs/analog/commit/f9ba111d0ff1498e8ac794dbcb2fc77904729926))
- **router:** inherit ancestor route resources in ResourceContext and injectResources ([205c043](https://github.com/analogjs/analog/commit/205c043e245d69d54932c8ece762420057ac6525)), closes [angular/angular#70587](https://github.com/angular/angular/issues/70587)
- **router:** migrate to stable Angular Query ([#2598](https://github.com/analogjs/analog/issues/2598)) ([a2cd90f](https://github.com/analogjs/analog/commit/a2cd90f6119ab064613b8dea1959bc4974312fec))
- **router:** mirror load-prefetched state into TransferState on server ([92d17ee](https://github.com/analogjs/analog/commit/92d17ee9ce2f5f9f1fc58b75caa74b152092e2f0))
- **router:** serve Analog from any server with createAnalogRequestHandler ([8b7dfb4](https://github.com/analogjs/analog/commit/8b7dfb4230c16edd252979bc74aa1494a0f61914)), closes [analogjs/analog#2711](https://github.com/analogjs/analog/issues/2711)
- **router:** split content routing into @analogjs/router/content ([#2216](https://github.com/analogjs/analog/issues/2216)) ([d0aa1af](https://github.com/analogjs/analog/commit/d0aa1af58ca0e07b89d9f4e21ee7701cb2ca19c8))
- **router:** stream SSR with a custom server ([d1c195d](https://github.com/analogjs/analog/commit/d1c195d310e540b81a61a1b5c0742aae934f1e1f)), closes [analogjs/analog#2719](https://github.com/analogjs/analog/issues/2719)
- **router:** support for JSON-LD structured data ([38ff618](https://github.com/analogjs/analog/commit/38ff6180ff910f7a0e82421621c7b8e1af760833))
- **router:** typed navigation, params injection, and experimental APIs ([f7bc325](https://github.com/analogjs/analog/commit/f7bc32514268720f68d7d9ee9994fe627f796f73))
- **storybook-angular:** add scoped style diagnostics for Nx SCSS setup ([#2243](https://github.com/analogjs/analog/issues/2243)) ([8173b64](https://github.com/analogjs/analog/commit/8173b64c8aa44400fe0620f5fc1d3c5f1f17238c))
- **tsrx-angular:** compile TSRX components with NGP ([#2795](https://github.com/analogjs/analog/issues/2795)) ([3dd5fce](https://github.com/analogjs/analog/commit/3dd5fceee878bdd33d67e85f5e81ffb1f24c4d30)), closes [analogjs/analog#2791](https://github.com/analogjs/analog/issues/2791)
- **tsrx-angular:** experimental support for TSRX components ([#2789](https://github.com/analogjs/analog/issues/2789)) ([5958a13](https://github.com/analogjs/analog/commit/5958a13d6cab4769b779bf497012e6b86717b6f0))
- update Nitro to v3 alpha and h3 to v2 alpha ([bac5729](https://github.com/analogjs/analog/commit/bac57297068e978db01e6e8fda4c1173c4b950fe))
- **vite-plugin-angular:** add analog.setup interop hook for Vite plugins ([8b9efb8](https://github.com/analogjs/analog/commit/8b9efb85220d88b4d30293bc8e3740cf20274531))
- **vite-plugin-angular:** add experimental Angular NGP compilation with type checking ([#2695](https://github.com/analogjs/analog/issues/2695)) ([7a93704](https://github.com/analogjs/analog/commit/7a9370410f47659fcb79e862f25eeaf9ffc56888))
- **vite-plugin-angular:** add externalizeComponentStyles to the analog.setup context ([740d351](https://github.com/analogjs/analog/commit/740d351d35687bed7a74c6f820f7a7de91a385a1))
- **vite-plugin-angular:** add globalThis external-registry hook for fastCompile ([3526c03](https://github.com/analogjs/analog/commit/3526c03540dde1adf0d8a4d7874cf685a73922a8))
- **vite-plugin-angular:** add opt-in component HMR to NGP compilation ([#2699](https://github.com/analogjs/analog/issues/2699)) ([9d34974](https://github.com/analogjs/analog/commit/9d34974b3d056f961f067cb818ceea00296ef333))
- **vite-plugin-angular:** add stylePreprocessor and Tailwind CSS integration for component styles ([#2190](https://github.com/analogjs/analog/issues/2190)) ([b2e4901](https://github.com/analogjs/analog/commit/b2e49019dccb418cd80552a7889fb0637eb7ffff))
- **vite-plugin-angular:** add tailwindCss preprocessing for component styles ([87b49db](https://github.com/analogjs/analog/commit/87b49db4da45fba3360c895bf3df08dd16b2cc75))
- **vite-plugin-angular:** add typeChecker option for NGP type checking ([#2697](https://github.com/analogjs/analog/issues/2697)) ([0a8c571](https://github.com/analogjs/analog/commit/0a8c5716c2ebf004f05387a62f6444d1201b07ac))
- **vite-plugin-angular:** expand debug logging controls ([9fa4140](https://github.com/analogjs/analog/commit/9fa4140213783ec5386d1b71ab95a9b3b14e0dd8))
- **vite-plugin-angular:** export experimental Angular compilation plugin ([#2559](https://github.com/analogjs/analog/issues/2559)) ([d66bac9](https://github.com/analogjs/analog/commit/d66bac923de15cd7dd394ade18ca4df57a36892b))
- **vite-plugin-angular:** fold the style pipeline into the analog.setup integration ([b55d4cf](https://github.com/analogjs/analog/commit/b55d4cfb4b762a9582cd9d0ec38d2375cc49fbea))
- **vite-plugin-angular:** improve component stylesheet hmr ([15b0d8e](https://github.com/analogjs/analog/commit/15b0d8e13b02eda5f63490e78a5d5c779fbcc62e))
- **vite-plugin-angular:** move transform filtering and the external registry to analog.setup ([c633a66](https://github.com/analogjs/analog/commit/c633a6605ab71e871211a0f7d92394dfed78128e))
- **vite-plugin-angular:** remove the additionalContentDirs and advanced.tsTransformers options ([357e922](https://github.com/analogjs/analog/commit/357e9221cf84d81cb243faad9261df13d0107963))
- **vite-plugin-angular:** resolve fastCompile registry on demand ([#2682](https://github.com/analogjs/analog/issues/2682)) ([f8894b8](https://github.com/analogjs/analog/commit/f8894b854b104f10aad7362404d91f1a57b5d096))
- **vite-plugin-nitro:** add a migration to the single nitro() argument ([51c3572](https://github.com/analogjs/analog/commit/51c3572b4d041abae1c180688a9b6a575556625c))
- **vite-plugin-nitro:** drop Vite <6, refactor plugin, and enhance sitemap ([76a55ea](https://github.com/analogjs/analog/commit/76a55eaf9182897a7c399b797dafb5cbd836e6ff))
- **vite-plugin-nitro:** run on Nitro v2 alongside analog() ([68cec0b](https://github.com/analogjs/analog/commit/68cec0b627a70259dd8619ad032ac983e4939e63))

### Performance Improvements

- **content:** parse frontmatter at build time instead of in the browser ([#2678](https://github.com/analogjs/analog/issues/2678)) ([d44db9d](https://github.com/analogjs/analog/commit/d44db9d6206f7ab9917dd18367d57fe5dcd0cdc4))
- **vite-plugin-angular:** drop typescript and cut oxc transfer cost in fastCompile ([#2733](https://github.com/analogjs/analog/issues/2733)) ([a95ce0f](https://github.com/analogjs/analog/commit/a95ce0fb36436f3249896dfb88faedb93e531469))

### Reverts

- **platform:** stop preferring the built shell as the SSR template ([ae4b279](https://github.com/analogjs/analog/commit/ae4b279d9be1d52373714d0c34602cd45d87bd84))
- Revert "refactor: take the analog-app demo from the 2.x branch" ([e2bb5e0](https://github.com/analogjs/analog/commit/e2bb5e0b7668c08c083aae5bd0fbc2e48f5fbac2))
- roll back CI configuration temporarily and disable smoke tests ([#2203](https://github.com/analogjs/analog/issues/2203)) ([5a68f5a](https://github.com/analogjs/analog/commit/5a68f5af771793267add17dc354ad693e6f37986))

### BREAKING CHANGES

- `nitro(options, nitroConfig)` is now
  `nitro({ ...nitroConfig, analog: options })`.
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01PEGnL2vLDZ7JfQYYCZKfhj
- Replace experimental.typedRouter with experimental.typedRouting
  and routePath with toRoute or LinkTo. Remove the old experimental router providers
  and runtime routeTree.gen.ts imports. Include the generated routeTree.gen.d.ts
  declaration in application tsconfigs.
- **content:** The experimental @analogjs/content/devtools entry point is removed, along with
  contentDevToolsPlugin, DevToolsContentRenderer, DEVTOOLS_INNER_RENDERER, and withContentDevTools.
  Provide your content renderer directly.

BEFORE:

import { withContentDevTools } from '@analogjs/content/devtools';

provideContent(withContentDevTools(MarkdownContentRenderer));

AFTER:

import { withMarkdownRenderer } from '@analogjs/content';

provideContent(withMarkdownRenderer());

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **vite-plugin-angular:** angular() no longer accepts additionalContentDirs or advanced.tsTransformers. Neither option had
  any effect: additionalContentDirs was normalized but never read, and the custom TypeScript
  transformers were never handed to the compiler on any compilation path. Content directories
  belong to analog(); drop the other option.

BEFORE:

angular({
additionalContentDirs: ['/libs/shared/content'],
advanced: { tsTransformers: { before: [myTransformer] } },
});

AFTER:

analog({ additionalContentDirs: ['/libs/shared/content'] });
angular();

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- pageGlobs() is no longer exported from @analogjs/platform. Apps no longer need to mirror
  additionalPagesDirs into angular({ include }); the platform registers the library page globs with
  Angular itself.

BEFORE:

import analog, { discoverLibraryRoutes, pageGlobs } from '@analogjs/platform';

const libs = discoverLibraryRoutes(workspaceRoot);

plugins: [
analog({ additionalPagesDirs: libs.additionalPagesDirs }),
angular({ include: pageGlobs(libs.additionalPagesDirs) }),
];

AFTER:

import analog, { discoverLibraryRoutes } from '@analogjs/platform';

const libs = discoverLibraryRoutes(workspaceRoot);

plugins: [analog({ additionalPagesDirs: libs.additionalPagesDirs }), angular()];

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- @analogjs/platform no longer exports tailwindPreprocessor, TailwindPreprocessorMode,
  TailwindPreprocessorOptions, StylePreprocessor, StylesheetDependency, StylesheetDiagnostic,
  StylesheetTransformContext, StylesheetTransformResult, composeStylePreprocessors,
  normalizeStylesheetDependencies, or normalizeStylesheetTransformResult, and the
  @analogjs/platform/style-preprocessor subpath export is removed. Import the stylesheet types from
  @analogjs/vite-plugin-angular and inject Tailwind @reference directives from a Vite plugin's
  analog.setup() hook.

BEFORE:

import { tailwindPreprocessor } from '@analogjs/platform';
import type { StylePreprocessor } from '@analogjs/platform/style-preprocessor';

const preprocess: StylePreprocessor = tailwindPreprocessor({
tailwindRootCss: resolve(\_\_dirname, 'src/styles.css'),
});

AFTER:

import type { AnalogIntegrationPlugin } from '@analogjs/vite-plugin-angular';

const tailwind: AnalogIntegrationPlugin = {
name: 'angular-tailwind',
analog: {
setup(ctx) {
ctx.registerStylePreprocessor((code) =>
code.includes('@apply') ? `@reference "${root}";\n${code}` : code,
);
ctx.externalizeComponentStyles();
},
},
};

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **vite-plugin-angular:** The transformFilter and stylePreprocessor options on angular() have been removed,
  and the fast compiler no longer reads globalThis.**ANALOG_EXTERNAL_REGISTRY**. Register these from a
  Vite plugin's analog.setup() hook instead: ctx.registerTransformFilter() replaces transformFilter,
  ctx.registerStylePreprocessor() replaces stylePreprocessor, and ctx.registerComponentRegistry()
  replaces the global registry. The @analogjs/astro-angular vite.transformFilter passthrough is gone
  with it.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **platform:** The experimental.stylePipeline option on analog() has been removed. Add community
  style-pipeline plugins to the Vite plugins array directly. @analogjs/platform no longer exports
  StylePipelineContext, StylePipelineOptions, StylePipelinePluginEntry, StylePipelinePluginFactory,
  defineStylePipeline, defineStylePipelinePlugins, or resolveStylePipelinePlugins, and the
  @analogjs/platform/style-pipeline subpath export is gone.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **vite-plugin-angular:** The stylePipeline option on angular() has been removed. Register stylesheet
  preprocessors and registry configurators from a Vite plugin's analog.setup() hook instead:
  ctx.registerStylePreprocessor() replaces preprocessStylesheet and ctx.configureStylesheetRegistry()
  replaces configureStylesheetRegistry. @analogjs/platform no longer exports
  AngularStylePipelineContext, AngularStylePipelineOptions, AngularStylePipelinePlugin,
  StylePipelineStylesheetRegistry, defineAngularStylePipeline, or defineAngularStylePipelinePlugins.
  The experimental.stylePipeline.plugins list on analog() is unchanged.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **platform:** `@analogjs/vite-plugin-nitro` → `nitro/vite`

  `@analogjs/platform`'s `analog()` now bundles Nitro v3's first-party `nitro/vite` plugin instead of `@analogjs/vite-plugin-nitro`. Standalone users
  (those who used `@analogjs/vite-plugin-nitro` directly) must install `nitro` as a dev dep and add `nitro()` to their Vite plugin chain alongside `analog()`.

BEFORE:

```ts
// vite.config.ts
import analog from '@analogjs/platform';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    analog({
      /* ... */
    }),
  ],
});
```

AFTER:

```ts
// vite.config.ts
import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    analog({
      /* ... */
    }),
    angular({
      /* ... vite object */
    }),
    nitro({
      /* ... nitro object*/
    }),
  ],
});
```

- The `marked` peer dependency in `@analogjs/platform` and `@analogjs/content` has been bumped from `^15.0.x` to `^17.0.5`, skipping the v16 major entirely.

BEFORE:

- Removed the CommonJS build — marked is now ESM-only.
- Minimum Node.js version raised to Node 20.

AFTER:

- `listItem` renderer signature simplified (child tokens are pre-rendered; the renderer receives a single text string instead of structured sub-tokens).
- A new `checkbox` token is emitted for task-list items.
- Loose list text tokens now use the `paragraph` type instead of `text`, which affects custom renderers that match on token type.

* Nitro and h2 dependencies have been updated

BEFORE:

Nitro is on v2, h2 is on v1

AFTER:

Nitro is on v3, h2 is on v2

# [3.0.0-beta.66](https://github.com/analogjs/analog/compare/v3.0.0-beta.65...v3.0.0-beta.66) (2026-11-24)

### Bug Fixes

- **vite-plugin-nitro:** build sitemap before server with Environment API ([#2847](https://github.com/analogjs/analog/issues/2847)) ([691d89e](https://github.com/analogjs/analog/commit/691d89e8295291950c0f90e8c18f55949eac69d8))

# [3.0.0-beta.65](https://github.com/analogjs/analog/compare/v3.0.0-beta.64...v3.0.0-beta.65) (2026-11-23)

### Bug Fixes

- **platform:** match vitest.config.\* and double-quoted imports in separated plugins migration ([#2846](https://github.com/analogjs/analog/issues/2846)) ([ca3f6ec](https://github.com/analogjs/analog/commit/ca3f6ec4f2d21ae403f5492a47c4f81651aab1f0))

# [3.0.0-beta.64](https://github.com/analogjs/analog/compare/v3.0.0-beta.63...v3.0.0-beta.64) (2026-11-23)

### Bug Fixes

- **tsrx-angular:** preserve event and output handler parameter types ([#2844](https://github.com/analogjs/analog/issues/2844)) ([64a48ae](https://github.com/analogjs/analog/commit/64a48ae7d386f078717a71d4c45bd79d919e4d7e))

# [3.0.0-beta.63](https://github.com/analogjs/analog/compare/v3.0.0-beta.62...v3.0.0-beta.63) (2026-11-23)

### Bug Fixes

- **tsrx-angular:** respect tsconfig include/exclude and paths aliases in TsrxTypeGenerator ([#2842](https://github.com/analogjs/analog/issues/2842)) ([ac34b21](https://github.com/analogjs/analog/commit/ac34b21f949cdc53f5ad704b58143100cf011c70))
- **tsrx-angular:** support default imports, namespace member APIs, and module-scoped selectors ([#2845](https://github.com/analogjs/analog/issues/2845)) ([21a45a7](https://github.com/analogjs/analog/commit/21a45a74872aaff570d69bdf139099a981a5474b))

# [3.0.0-beta.62](https://github.com/analogjs/analog/compare/v3.0.0-beta.61...v3.0.0-beta.62) (2026-11-23)

### Bug Fixes

- **tsrx-angular:** harden [@defer](https://github.com/defer) and [@boundary](https://github.com/boundary) block parsing ([#2841](https://github.com/analogjs/analog/issues/2841)) ([b363266](https://github.com/analogjs/analog/commit/b3632667be8cb8c1033a2c8aaa572173580fae57))

# [3.0.0-beta.61](https://github.com/analogjs/analog/compare/v3.0.0-beta.60...v3.0.0-beta.61) (2026-11-23)

### Bug Fixes

- **tsrx-angular:** clean up dev type watcher and evict deleted cache entries ([#2840](https://github.com/analogjs/analog/issues/2840)) ([18cd97b](https://github.com/analogjs/analog/commit/18cd97b1657e8e943c3e16e44e0ee9244316e3a6))
- **tsrx-angular:** normalize Windows paths in remapSourceMap ([#2843](https://github.com/analogjs/analog/issues/2843)) ([bb48ba1](https://github.com/analogjs/analog/commit/bb48ba1af7bd093a132da0656c3cd4f1e4418c52))

# [3.0.0-beta.60](https://github.com/analogjs/analog/compare/v3.0.0-beta.59...v3.0.0-beta.60) (2026-11-23)

### Bug Fixes

- **vitest-angular:** mark Angular DevKit peers optional and document content injection context ([#2832](https://github.com/analogjs/analog/issues/2832)) ([ad0d760](https://github.com/analogjs/analog/commit/ad0d7607fd4c0a5e087ee94523c8253975fb9eba))

# [3.0.0-beta.59](https://github.com/analogjs/analog/compare/v3.0.0-beta.58...v3.0.0-beta.59) (2026-11-23)

### Bug Fixes

- **platform:** allow Nitro v3 stable releases in optional peer range ([#2830](https://github.com/analogjs/analog/issues/2830)) ([dcf5ad7](https://github.com/analogjs/analog/commit/dcf5ad7c49c7d8d3b6e482b1f409391aafb172bf))

# [3.0.0-beta.58](https://github.com/analogjs/analog/compare/v3.0.0-beta.57...v3.0.0-beta.58) (2026-11-23)

### Bug Fixes

- **vite-plugin-angular:** resolve style ?inline URLs that Vitest re-resolves from fsModuleCache ([#2828](https://github.com/analogjs/analog/issues/2828)) ([37c9ec0](https://github.com/analogjs/analog/commit/37c9ec0ef28c27aaf70f74b31ff07b7fcbf8f4e6))

# [3.0.0-beta.57](https://github.com/analogjs/analog/compare/v3.0.0-beta.56...v3.0.0-beta.57) (2026-11-23)

### Bug Fixes

- **vite-plugin-angular:** apply @Injectable/@Service as a call in fastCompile JIT ([#2826](https://github.com/analogjs/analog/issues/2826)) ([26eb96f](https://github.com/analogjs/analog/commit/26eb96f6e4298aa5bd1c1a8446504026e311a14f))
- **vite-plugin-angular:** use preprocessed styles in fastCompile class metadata ([#2827](https://github.com/analogjs/analog/issues/2827)) ([9c032a3](https://github.com/analogjs/analog/commit/9c032a3570f09be6ce42aab264947ee95336b43b))

# [3.0.0-beta.56](https://github.com/analogjs/analog/compare/v3.0.0-beta.55...v3.0.0-beta.56) (2026-11-23)

### Bug Fixes

- **nx-plugin:** register angular and nitro plugins in init generator template ([#2823](https://github.com/analogjs/analog/issues/2823)) ([30c5098](https://github.com/analogjs/analog/commit/30c5098e8f1c52c4e5efa5d08051b331ebc579ee))

# [3.0.0-beta.55](https://github.com/analogjs/analog/compare/v3.0.0-beta.54...v3.0.0-beta.55) (2026-11-22)

### Bug Fixes

- **nx-plugin:** fall back to CJS require when loading @nx/angular/generators ([#2819](https://github.com/analogjs/analog/issues/2819)) ([69e06d5](https://github.com/analogjs/analog/commit/69e06d585ba1e4c8d7de2ecbb760fc32200c2298))
- **vite-plugin-angular:** let Vite choose legacy builder when no config.builder is set ([#2820](https://github.com/analogjs/analog/issues/2820)) ([aefadea](https://github.com/analogjs/analog/commit/aefadea28c716d9a888f69c11a86493745c90d31))

# [3.0.0-beta.54](https://github.com/analogjs/analog/compare/v3.0.0-beta.53...v3.0.0-beta.54) (2026-11-22)

### Bug Fixes

- **vite-plugin-angular:** keep template HMR in place after non-component file changes ([#2817](https://github.com/analogjs/analog/issues/2817)) ([e1d5a77](https://github.com/analogjs/analog/commit/e1d5a77fc2392bdc01e0c54650e358558a6f6cb3))

# [3.0.0-beta.53](https://github.com/analogjs/analog/compare/v3.0.0-beta.52...v3.0.0-beta.53) (2026-11-20)

### Bug Fixes

- **vite-plugin-angular:** translate Windows paths at NGP WebAssembly boundary ([#2811](https://github.com/analogjs/analog/issues/2811)) ([506d646](https://github.com/analogjs/analog/commit/506d6465a928b74277f510d507f53222d6ec9d46))

# [3.0.0-beta.52](https://github.com/analogjs/analog/compare/v3.0.0-beta.51...v3.0.0-beta.52) (2026-11-19)

### Bug Fixes

- **vite-plugin-nitro:** exclude internal routes and honour per-route config in sitemap ([#2808](https://github.com/analogjs/analog/issues/2808)) ([75e9a3b](https://github.com/analogjs/analog/commit/75e9a3be3bd91f11e7756f9379aabcd0a4f63af6))

# [3.0.0-beta.51](https://github.com/analogjs/analog/compare/v3.0.0-beta.50...v3.0.0-beta.51) (2026-11-19)

### Bug Fixes

- **platform:** skip localized routes and dedupe i18n prerender routes ([#2807](https://github.com/analogjs/analog/issues/2807)) ([2e0476f](https://github.com/analogjs/analog/commit/2e0476f760c58e39211cadd674514c2141abda06))

# [3.0.0-beta.50](https://github.com/analogjs/analog/compare/v3.0.0-beta.49...v3.0.0-beta.50) (2026-11-19)

### Bug Fixes

- **create-analog:** drop the vitest override from templates ([#2803](https://github.com/analogjs/analog/issues/2803)) ([48064b9](https://github.com/analogjs/analog/commit/48064b93181233c62c1fa2367d77e8ee1c427aa7))

# [3.0.0-beta.49](https://github.com/analogjs/analog/compare/v3.0.0-beta.48...v3.0.0-beta.49) (2026-11-19)

### Bug Fixes

- **vite-plugin-angular:** avoid stack overflow for large inline sourcemaps ([#2796](https://github.com/analogjs/analog/issues/2796)) ([af69897](https://github.com/analogjs/analog/commit/af69897f9af8ae535d20ef42f760eceb5f37fdb8)), closes [#2669](https://github.com/analogjs/analog/issues/2669)

# [3.0.0-beta.48](https://github.com/analogjs/analog/compare/v3.0.0-beta.47...v3.0.0-beta.48) (2026-11-19)

### Features

- **tsrx-angular:** compile TSRX components with NGP ([#2795](https://github.com/analogjs/analog/issues/2795)) ([3dd5fce](https://github.com/analogjs/analog/commit/3dd5fceee878bdd33d67e85f5e81ffb1f24c4d30)), closes [analogjs/analog#2791](https://github.com/analogjs/analog/issues/2791)

# [3.0.0-beta.47](https://github.com/analogjs/analog/compare/v3.0.0-beta.46...v3.0.0-beta.47) (2026-11-18)

### Features

- **tsrx-angular:** experimental support for TSRX components ([#2789](https://github.com/analogjs/analog/issues/2789)) ([5958a13](https://github.com/analogjs/analog/commit/5958a13d6cab4769b779bf497012e6b86717b6f0))

# [3.0.0-beta.46](https://github.com/analogjs/analog/compare/v3.0.0-beta.45...v3.0.0-beta.46) (2026-11-18)

### Bug Fixes

- **vite-plugin-angular:** pass tsconfig angularCompilerOptions to NGP ([#2790](https://github.com/analogjs/analog/issues/2790)) ([777b228](https://github.com/analogjs/analog/commit/777b228cc9b3f459ecd51a612982c8b33ee5a3bd))

# [3.0.0-beta.45](https://github.com/analogjs/analog/compare/v3.0.0-beta.44...v3.0.0-beta.45) (2026-11-18)

### Bug Fixes

- **vite-plugin-angular:** resolve symlinks in ngtsc compile plugin paths ([#2787](https://github.com/analogjs/analog/issues/2787)) ([7ad25e2](https://github.com/analogjs/analog/commit/7ad25e297826b3f586d6fe601b7fb14831643007))

# [3.0.0-beta.44](https://github.com/analogjs/analog/compare/v3.0.0-beta.43...v3.0.0-beta.44) (2026-11-17)

### Bug Fixes

- **vite-plugin-angular:** lazy-load [@defer](https://github.com/defer) dependencies in fast compile ([#2784](https://github.com/analogjs/analog/issues/2784)) ([4ec2ae9](https://github.com/analogjs/analog/commit/4ec2ae9050a35e8933941a9317314f5b12a3ee79))

# [3.0.0-beta.43](https://github.com/analogjs/analog/compare/v3.0.0-beta.42...v3.0.0-beta.43) (2026-11-17)

### Features

- **router:** migrate to stable Angular Query ([#2598](https://github.com/analogjs/analog/issues/2598)) ([a2cd90f](https://github.com/analogjs/analog/commit/a2cd90f6119ab064613b8dea1959bc4974312fec))

# [3.0.0-beta.42](https://github.com/analogjs/analog/compare/v3.0.0-beta.41...v3.0.0-beta.42) (2026-11-11)

### Bug Fixes

- **content:** md4x follow-ups for heal TOC, stream cancel and peer floor ([#2778](https://github.com/analogjs/analog/issues/2778)) ([ed452c6](https://github.com/analogjs/analog/commit/ed452c6561968a8c22db920736af0f364740d6c0))
- **router:** keep RESPONSE headers when dispatching a fetch-only event ([#2777](https://github.com/analogjs/analog/issues/2777)) ([8a9d240](https://github.com/analogjs/analog/commit/8a9d24075ba1c286f3e4f5b00316fb384f4deef9))

# [3.0.0-beta.41](https://github.com/analogjs/analog/compare/v3.0.0-beta.40...v3.0.0-beta.41) (2026-11-11)

### Bug Fixes

- **content:** handle nested link targets and modified clicks in anchor navigation ([#2768](https://github.com/analogjs/analog/issues/2768)) ([a47a164](https://github.com/analogjs/analog/commit/a47a1644f27946e6f41eb9c09c268152820e849a))
- **platform:** zone.js detection, worker-preset externals, per-request SSR fetch ([#2772](https://github.com/analogjs/analog/issues/2772)) ([e4b3c45](https://github.com/analogjs/analog/commit/e4b3c4562713f5b63c1c5f717f1610154de06a74))
- **router:** skip HTTP transfer cache for TanStack Query helpers ([#2769](https://github.com/analogjs/analog/issues/2769)) ([fb28994](https://github.com/analogjs/analog/commit/fb289945a003514ed578f9b2da094381ef1dc4b4))

# [3.0.0-beta.40](https://github.com/analogjs/analog/compare/v3.0.0-beta.39...v3.0.0-beta.40) (2026-11-11)

### Bug Fixes

- **content:** decode HTML entities in OG image markup ([#2774](https://github.com/analogjs/analog/issues/2774)) ([3f9677f](https://github.com/analogjs/analog/commit/3f9677f27ae6625e447101aa915959a1e01b5988))
- **content:** load content resources inside the resource loader ([#2776](https://github.com/analogjs/analog/issues/2776)) ([c3189a5](https://github.com/analogjs/analog/commit/c3189a54134fbf329be3ec5e4a25ff0387576b72))
- **content:** use md4x heading ids and release the streamMarkdown reader ([#2770](https://github.com/analogjs/analog/issues/2770)) ([0c36d38](https://github.com/analogjs/analog/commit/0c36d38ec7f6206ab60ea10ec4f9c71a47257860))
- **router:** remove server-rendered route meta tags after hydration ([#2773](https://github.com/analogjs/analog/issues/2773)) ([6569bbc](https://github.com/analogjs/analog/commit/6569bbcc62f34fc41489a61e6f4e20c34b74de33))
- **router:** server-function status, abort and input encoding fixes ([#2775](https://github.com/analogjs/analog/issues/2775)) ([6ec7b5f](https://github.com/analogjs/analog/commit/6ec7b5f16bb8793d1c440a306d4bcbe032014960))
- **vite-plugin-angular:** fail build on stylesheet errors and skip type-only edges ([#2771](https://github.com/analogjs/analog/issues/2771)) ([2d23234](https://github.com/analogjs/analog/commit/2d23234d25c0bf175f518e8d802692494e8f73ec))

# [3.0.0-beta.39](https://github.com/analogjs/analog/compare/v3.0.0-beta.38...v3.0.0-beta.39) (2026-11-11)

### Bug Fixes

- **platform:** declare the http sitemap and xhtml namespaces ([#2765](https://github.com/analogjs/analog/issues/2765)) ([ec66339](https://github.com/analogjs/analog/commit/ec663396f520765af5cb011a6f14b6a3449a7f92))

# [3.0.0-beta.38](https://github.com/analogjs/analog/compare/v3.0.0-beta.37...v3.0.0-beta.38) (2026-11-06)

### Bug Fixes

- **platform:** set ngServerMode in the SSR entry after Angular compiles it ([#2755](https://github.com/analogjs/analog/issues/2755)) ([1813a4d](https://github.com/analogjs/analog/commit/1813a4d78421b9ef35f2f18f61a42fae0375d037))

# [3.0.0-beta.37](https://github.com/analogjs/analog/compare/v3.0.0-beta.36...v3.0.0-beta.37) (2026-11-06)

### Bug Fixes

- **platform:** resolve typed routes workspace root from the project root ([#2756](https://github.com/analogjs/analog/issues/2756)) ([e3e6de0](https://github.com/analogjs/analog/commit/e3e6de040533f491fc6c0abb804145b1043f13c1))

# [3.0.0-beta.36](https://github.com/analogjs/analog/compare/v3.0.0-beta.35...v3.0.0-beta.36) (2026-11-06)

### Bug Fixes

- **vite-plugin-angular:** preserve import.meta during Vitest downleveling ([#2737](https://github.com/analogjs/analog/issues/2737)) ([dfa2401](https://github.com/analogjs/analog/commit/dfa2401b3dbaf2b55c9fb161882c0f86a4bfd252))
- **vite-plugin-angular:** release compiler state when watched projects close ([#2739](https://github.com/analogjs/analog/issues/2739)) ([dc95070](https://github.com/analogjs/analog/commit/dc95070f2036526cb42bc4447279cdb705df6462))

# [3.0.0-beta.35](https://github.com/analogjs/analog/compare/v3.0.0-beta.34...v3.0.0-beta.35) (2026-11-05)

### Bug Fixes

- **platform:** honour narrower SSR route rules and give the SSR entry the full render context ([#2754](https://github.com/analogjs/analog/issues/2754)) ([a05a6fb](https://github.com/analogjs/analog/commit/a05a6fb9250e9882c245ad69e180a771fe13222d))

# [3.0.0-beta.34](https://github.com/analogjs/analog/compare/v3.0.0-beta.33...v3.0.0-beta.34) (2026-11-05)

### Bug Fixes

- **router:** run server functions on fetch-native hosts and return 422 for invalid input ([#2753](https://github.com/analogjs/analog/issues/2753)) ([e7cc3dd](https://github.com/analogjs/analog/commit/e7cc3dd347198d0156e5c60b77401185aea13a2c))

# [3.0.0-beta.33](https://github.com/analogjs/analog/compare/v3.0.0-beta.32...v3.0.0-beta.33) (2026-11-05)

### Bug Fixes

- **router:** send TanStack Query mutation bodies as JSON and honour cancellation ([#2751](https://github.com/analogjs/analog/issues/2751)) ([7970838](https://github.com/analogjs/analog/commit/79708381cc9b3935abd458aef8b5013dddc13b29))

# [3.0.0-beta.32](https://github.com/analogjs/analog/compare/v3.0.0-beta.31...v3.0.0-beta.32) (2026-11-05)

### Bug Fixes

- **router:** fix SSR error responses, transfer state, request bodies, query keys and meta tags ([#2750](https://github.com/analogjs/analog/issues/2750)) ([9951424](https://github.com/analogjs/analog/commit/99514248fa4d31da4fd11b9a3a4aa3e340e7ba9c))

# [3.0.0-beta.31](https://github.com/analogjs/analog/compare/v3.0.0-beta.30...v3.0.0-beta.31) (2026-11-05)

### Bug Fixes

- **vite-plugin-angular:** fix fastCompile type-only NgModule exports and component stylesheet processing ([#2752](https://github.com/analogjs/analog/issues/2752)) ([2e7f1df](https://github.com/analogjs/analog/commit/2e7f1dfcc67f667686ead641f0f41ebfab1e1938))

# [3.0.0-beta.30](https://github.com/analogjs/analog/compare/v3.0.0-beta.29...v3.0.0-beta.30) (2026-11-04)

### Bug Fixes

- **platform:** recognize dynamic redirects in route diagnostics ([a1e8136](https://github.com/analogjs/analog/commit/a1e8136791098cc01b6b4eb45eccf9c58f6fcea6)), closes [analogjs/analog#2709](https://github.com/analogjs/analog/issues/2709)
- **router:** accept a redirect function in RedirectRouteMeta ([fc605a5](https://github.com/analogjs/analog/commit/fc605a5285c30a7aff36b4a67ec405a3156a77aa))

# [3.0.0-beta.29](https://github.com/analogjs/analog/compare/v3.0.0-beta.28...v3.0.0-beta.29) (2026-11-03)

### Performance Improvements

- **vite-plugin-angular:** drop typescript and cut oxc transfer cost in fastCompile ([#2733](https://github.com/analogjs/analog/issues/2733)) ([a95ce0f](https://github.com/analogjs/analog/commit/a95ce0fb36436f3249896dfb88faedb93e531469))

# [3.0.0-beta.28](https://github.com/analogjs/analog/compare/v3.0.0-beta.27...v3.0.0-beta.28) (2026-11-03)

### Features

- **platform:** support Nitro v3 RC 3.0.261103-rc ([#2732](https://github.com/analogjs/analog/issues/2732)) ([693cf75](https://github.com/analogjs/analog/commit/693cf75511b0af9c53a7ccc743dc462a566f7f00))

# [3.0.0-beta.27](https://github.com/analogjs/analog/compare/v3.0.0-beta.26...v3.0.0-beta.27) (2026-11-02)

### Bug Fixes

- **router:** type RouteMeta resolvers and resource context ([4233dcb](https://github.com/analogjs/analog/commit/4233dcb2706c8793037b9eb0f4a3d69db63c7521))

### Features

- **router:** inherit ancestor route resources in ResourceContext and injectResources ([205c043](https://github.com/analogjs/analog/commit/205c043e245d69d54932c8ece762420057ac6525)), closes [angular/angular#70587](https://github.com/angular/angular/issues/70587)

# [3.0.0-beta.26](https://github.com/analogjs/analog/compare/v3.0.0-beta.25...v3.0.0-beta.26) (2026-11-02)

### Features

- **platform:** use Fetchable server entries for analog({ server }) ([#2729](https://github.com/analogjs/analog/issues/2729)) ([2e8d867](https://github.com/analogjs/analog/commit/2e8d8675db5d1cb84a07e7a56bf3eea18f37cfd2))

# [3.0.0-beta.25](https://github.com/analogjs/analog/compare/v3.0.0-beta.24...v3.0.0-beta.25) (2026-11-02)

### Bug Fixes

- **astro-angular:** preserve rehype import in published middleware ([#2727](https://github.com/analogjs/analog/issues/2727)) ([cc8396d](https://github.com/analogjs/analog/commit/cc8396d61b0ebea4d09e1cf8c399f531bd73dba3))

# [3.0.0-beta.24](https://github.com/analogjs/analog/compare/v3.0.0-beta.23...v3.0.0-beta.24) (2026-11-02)

### Bug Fixes

- **create-analog:** describe the build without Nitro-specific paths ([2118521](https://github.com/analogjs/analog/commit/2118521bb8595188a4bfb0c8644cd15dbe4abb56))

### Features

- **create-analog:** add a NestJS server option behind a default ([f1b36ed](https://github.com/analogjs/analog/commit/f1b36ed9e883ab9e85cf0d037d1ecd4762826904)), closes [analogjs/analog#2725](https://github.com/analogjs/analog/issues/2725)

# [3.0.0-beta.23](https://github.com/analogjs/analog/compare/v3.0.0-beta.22...v3.0.0-beta.23) (2026-11-02)

### Bug Fixes

- **platform:** define the API prefix and i18n locales for custom servers ([3f8a72a](https://github.com/analogjs/analog/commit/3f8a72a06ae1324009caaebfeb40d85639a40eb5)), closes [analogjs/analog#2720](https://github.com/analogjs/analog/issues/2720)
- **platform:** reject i18n.workers: true with a custom server ([3de828a](https://github.com/analogjs/analog/commit/3de828aaeb99c84b0f8bdc332df0114ced19ae0d))

# [3.0.0-beta.22](https://github.com/analogjs/analog/compare/v3.0.0-beta.21...v3.0.0-beta.22) (2026-11-02)

### Bug Fixes

- **platform:** resolve a relative entryServer for custom servers ([f2f6354](https://github.com/analogjs/analog/commit/f2f63549316dfc52a794bde9371a4dae9aba9d24))
- **router:** abort a render whose client left before the handler ran ([a90453b](https://github.com/analogjs/analog/commit/a90453bc53fb9b480332dcc0b1e47e51eec15de3))
- **router:** abort renders the client left during setup, report stream errors ([9d8d5af](https://github.com/analogjs/analog/commit/9d8d5af2bf102bf3589a0d7be04441a76a6c0920))
- **router:** don't report a render the client walked away from ([25fe247](https://github.com/analogjs/analog/commit/25fe24737a8ef67c0c923a93256fdff900b84529))

### Features

- **router:** stream SSR with a custom server ([d1c195d](https://github.com/analogjs/analog/commit/d1c195d310e540b81a61a1b5c0742aae934f1e1f)), closes [analogjs/analog#2719](https://github.com/analogjs/analog/issues/2719)

# [3.0.0-beta.21](https://github.com/analogjs/analog/compare/v3.0.0-beta.20...v3.0.0-beta.21) (2026-11-02)

### Features

- **platform:** support Nitro v3 RC ([#2707](https://github.com/analogjs/analog/issues/2707)) ([44eaec3](https://github.com/analogjs/analog/commit/44eaec324b2bd937874df6da5d9974e531e23ecc))

# [3.0.0-beta.20](https://github.com/analogjs/analog/compare/v3.0.0-beta.19...v3.0.0-beta.20) (2026-11-01)

### Bug Fixes

- **platform:** fail the server build without the built document ([7063ba6](https://github.com/analogjs/analog/commit/7063ba645d93edf82193916f82896d632cc9493e))
- **router:** pass request conversion errors to next() ([17a2bb0](https://github.com/analogjs/analog/commit/17a2bb02fbaa2dc217383814d06129270d8a1dba))
- **router:** pass requests on after a body parser read the body ([6a2a617](https://github.com/analogjs/analog/commit/6a2a61749c39a45f18609b8d1d4f5c8f2e71428b))
- **router:** report a failing server config on server function requests ([f58f04a](https://github.com/analogjs/analog/commit/f58f04aeba374bc0ff62a05ce2d8a56542491c6e))
- **router:** run same-origin server fetches in-process ([32fa048](https://github.com/analogjs/analog/commit/32fa0487011c813a1360d97552efbc426915dbbd))
- **router:** use the BASE_URL origin for server fetches ([daa4920](https://github.com/analogjs/analog/commit/daa49206da5b8eb3f022fea60b24d6883b147cef))

### Features

- **platform:** add the server option for custom servers ([e416d6e](https://github.com/analogjs/analog/commit/e416d6e4409ae8c6be01c9688c6fbedc4ad1605a)), closes [analogjs/analog#2711](https://github.com/analogjs/analog/issues/2711)
- **router:** serve Analog from any server with createAnalogRequestHandler ([8b7dfb4](https://github.com/analogjs/analog/commit/8b7dfb4230c16edd252979bc74aa1494a0f61914)), closes [analogjs/analog#2711](https://github.com/analogjs/analog/issues/2711)

# [3.0.0-beta.19](https://github.com/analogjs/analog/compare/v3.0.0-beta.18...v3.0.0-beta.19) (2026-11-01)

### Bug Fixes

- **platform:** keep a user's esbuild config on Vite 8 ([096cdf8](https://github.com/analogjs/analog/commit/096cdf892ab5e56a7e75871a1b9d820213e0dc63)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **platform:** keep the transform exclusions for esbuild: false on Vite 8 ([9ae3c59](https://github.com/analogjs/analog/commit/9ae3c59508564928e5c98877bffe0c4d3c18b9b7)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **platform:** keep the user's ts/js transform config ([e749335](https://github.com/analogjs/analog/commit/e7493357dadfd22231bd229d4266627a75565e22)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **router:** transfer page load data when an internal fetch is provided ([7b81f29](https://github.com/analogjs/analog/commit/7b81f29f70eebb31b208cd26d3355b4015ff6d0b)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **vite-plugin-angular:** decide ngServerMode after other plugins set the consumer ([bfc7ab8](https://github.com/analogjs/analog/commit/bfc7ab89c1b5ef76a7b43ab94925419ed4453645)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)
- **vite-plugin-angular:** define ngServerMode for server environments without an explicit consumer ([74e316f](https://github.com/analogjs/analog/commit/74e316f08e8de974a974cd3a5ec1fdd13442ec90)), closes [analogjs/analog#2710](https://github.com/analogjs/analog/issues/2710)

# [3.0.0-beta.18](https://github.com/analogjs/analog/compare/v3.0.0-beta.17...v3.0.0-beta.18) (2026-10-27)

### Bug Fixes

- **vite-plugin-nitro:** remove client index.html shell whenever SSR is enabled ([#2702](https://github.com/analogjs/analog/issues/2702)) ([2a3fc0c](https://github.com/analogjs/analog/commit/2a3fc0cb25482c4227e3a658995d2d67c8a44129))

# [3.0.0-beta.17](https://github.com/analogjs/analog/compare/v3.0.0-beta.16...v3.0.0-beta.17) (2026-10-27)

### Bug Fixes

- **router:** exclude Response from the serverFn result type ([#2703](https://github.com/analogjs/analog/issues/2703)) ([f1541d4](https://github.com/analogjs/analog/commit/f1541d40f93034401d77f387377c6baef2a5f997))

# [3.0.0-beta.16](https://github.com/analogjs/analog/compare/v3.0.0-beta.15...v3.0.0-beta.16) (2026-10-27)

### Features

- **vite-plugin-angular:** add opt-in component HMR to NGP compilation ([#2699](https://github.com/analogjs/analog/issues/2699)) ([9d34974](https://github.com/analogjs/analog/commit/9d34974b3d056f961f067cb818ceea00296ef333))

# [3.0.0-beta.15](https://github.com/analogjs/analog/compare/v3.0.0-beta.14...v3.0.0-beta.15) (2026-10-26)

### Features

- **vite-plugin-angular:** add typeChecker option for NGP type checking ([#2697](https://github.com/analogjs/analog/issues/2697)) ([0a8c571](https://github.com/analogjs/analog/commit/0a8c5716c2ebf004f05387a62f6444d1201b07ac))

# [3.0.0-beta.14](https://github.com/analogjs/analog/compare/v3.0.0-beta.13...v3.0.0-beta.14) (2026-10-26)

### Features

- **vite-plugin-angular:** add experimental Angular NGP compilation with type checking ([#2695](https://github.com/analogjs/analog/issues/2695)) ([7a93704](https://github.com/analogjs/analog/commit/7a9370410f47659fcb79e862f25eeaf9ffc56888))

# [3.0.0-beta.13](https://github.com/analogjs/analog/compare/v3.0.0-beta.12...v3.0.0-beta.13) (2026-10-26)

### Features

- **nx-plugin:** lower the minimum supported Nx version to 21.2 ([#2694](https://github.com/analogjs/analog/issues/2694)) ([c0fbfab](https://github.com/analogjs/analog/commit/c0fbfab1bc492ea56ee0ec9facd2a4f42de11be3))

# [3.0.0-beta.12](https://github.com/analogjs/analog/compare/v3.0.0-beta.11...v3.0.0-beta.12) (2026-10-26)

### Bug Fixes

- **astro-angular:** stop forcing JSX dev mode in production builds ([#2692](https://github.com/analogjs/analog/issues/2692)) ([0756b38](https://github.com/analogjs/analog/commit/0756b38060b03a008e7d22f59f1d5bf5d4aad61a))
- **vite-plugin-angular:** build program diagnostics before prepareEmit untags shim references ([#2690](https://github.com/analogjs/analog/issues/2690)) ([29ae58f](https://github.com/analogjs/analog/commit/29ae58fb6d18f7d4d4c261a13a573d594cd96abf))

# [3.0.0-beta.11](https://github.com/analogjs/analog/compare/v3.0.0-beta.10...v3.0.0-beta.11) (2026-10-26)

### Bug Fixes

- **astro-angular:** support signal and aliased outputs in client bootstrap ([#2684](https://github.com/analogjs/analog/issues/2684)) ([18ce97e](https://github.com/analogjs/analog/commit/18ce97e859770e719bbe8dfefa87e97d6f7db3d2)), closes [#2683](https://github.com/analogjs/analog/issues/2683)

# [3.0.0-beta.10](https://github.com/analogjs/analog/compare/v3.0.0-beta.9...v3.0.0-beta.10) (2026-10-22)

### Features

- **vite-plugin-angular:** resolve fastCompile registry on demand ([#2682](https://github.com/analogjs/analog/issues/2682)) ([f8894b8](https://github.com/analogjs/analog/commit/f8894b854b104f10aad7362404d91f1a57b5d096))

# [3.0.0-beta.9](https://github.com/analogjs/analog/compare/v3.0.0-beta.8...v3.0.0-beta.9) (2026-10-22)

### Performance Improvements

- **content:** parse frontmatter at build time instead of in the browser ([#2678](https://github.com/analogjs/analog/issues/2678)) ([d44db9d](https://github.com/analogjs/analog/commit/d44db9d6206f7ab9917dd18367d57fe5dcd0cdc4))

# [3.0.0-beta.8](https://github.com/analogjs/analog/compare/v3.0.0-beta.7...v3.0.0-beta.8) (2026-10-22)

### Bug Fixes

- **platform:** support Nx 24 by using Analog builders for platform targets ([#2674](https://github.com/analogjs/analog/issues/2674)) ([47fddbe](https://github.com/analogjs/analog/commit/47fddbe3d268ba30072dd6c9e1834401feb90c6a))

# [3.0.0-beta.7](https://github.com/analogjs/analog/compare/v3.0.0-beta.6...v3.0.0-beta.7) (2026-10-21)

### Bug Fixes

- **platform:** limit SSR Angular package detection to fesm builds ([#2672](https://github.com/analogjs/analog/issues/2672)) ([cf9b555](https://github.com/analogjs/analog/commit/cf9b555aa26f1fea8adb0a630bd36964ca976b79)), closes [#2671](https://github.com/analogjs/analog/issues/2671)

# [3.0.0-beta.6](https://github.com/analogjs/analog/compare/v3.0.0-beta.5...v3.0.0-beta.6) (2026-10-20)

### Bug Fixes

- **vite-plugin-angular:** emit ctorParameters and propDecorators in fastCompile class metadata ([#2667](https://github.com/analogjs/analog/issues/2667)) ([f6df7c8](https://github.com/analogjs/analog/commit/f6df7c8dd644eccfb24232b5fa5081062710cfce))

# [3.0.0-beta.5](https://github.com/analogjs/analog/compare/v3.0.0-beta.4...v3.0.0-beta.5) (2026-10-19)

### Bug Fixes

- **vite-plugin-angular:** keep compilation state until all parallel environment builds end ([28e596e](https://github.com/analogjs/analog/commit/28e596effeb571446496e2460937ed349b3946f5))

# [3.0.0-beta.4](https://github.com/analogjs/analog/compare/v3.0.0-beta.3...v3.0.0-beta.4) (2026-10-19)

### Bug Fixes

- **platform:** bundle exports-only Angular libraries for SSR ([#2662](https://github.com/analogjs/analog/issues/2662)) ([f08b0a1](https://github.com/analogjs/analog/commit/f08b0a15aafc324dc7b64398bfe7896d0f0824df))
- **vite-plugin-angular:** resolve builder outputPath from workspace root ([#2663](https://github.com/analogjs/analog/issues/2663)) ([567c3eb](https://github.com/analogjs/analog/commit/567c3eb28e87a9ee7a0738c4f000f31d0cf6b6a1))

# [3.0.0-beta.3](https://github.com/analogjs/analog/compare/v3.0.0-beta.2...v3.0.0-beta.3) (2026-10-19)

### Bug Fixes

- **vite-plugin-angular:** run setup-vitest migration without @nx/devkit ([#2659](https://github.com/analogjs/analog/issues/2659)) ([4863e70](https://github.com/analogjs/analog/commit/4863e708b09c3c7bed495395b3b6adc211257804))

# [3.0.0-beta.2](https://github.com/analogjs/analog/compare/v3.0.0-beta.1...v3.0.0-beta.2) (2026-10-19)

### Bug Fixes

- **vite-plugin-angular:** define ngServerMode for server environments in dev ([#2658](https://github.com/analogjs/analog/issues/2658)) ([295291a](https://github.com/analogjs/analog/commit/295291a4d3025bb0d104ddd1f195309a2e442b9c))

# [3.0.0-beta.1](https://github.com/analogjs/analog/compare/v2.9.0...v3.0.0-beta.1) (2026-10-19)

- feat(platform)!: register library page globs with Angular through analog.setup ([88ee690](https://github.com/analogjs/analog/commit/88ee690742a3d66adcd65ae6ffcc71ea2f5a9452))
- feat(platform)!: remove the style preprocessor module and tailwindPreprocessor ([2f07506](https://github.com/analogjs/analog/commit/2f075063b44851871ef2431d2b280343a45eb8d7))
- feat(router)!: align alpha typed routing with beta ([04fb0e9](https://github.com/analogjs/analog/commit/04fb0e93a3276948038f08d8c318c909b37bbc5c))
- feat(vite-plugin-nitro)!: take the Nitro config as the only argument ([23b6e55](https://github.com/analogjs/analog/commit/23b6e554c51207d6e7121df06391f8428c9b55f3))

### Bug Fixes

- add blog-app e2e post listing test and continuous serve config ([273b143](https://github.com/analogjs/analog/commit/273b14324855cb17d4f0b53199ee754c0a6fc85e))
- add CLAUDE.md to reference AGENTS.md ([715ec17](https://github.com/analogjs/analog/commit/715ec17b69b8947a37a7d7761ff559533c510671))
- **angular-compiler:** add package.json to release config ([e219ba2](https://github.com/analogjs/analog/commit/e219ba2ed9a20acb427acda2c8a5ac7c6edc04bd))
- **astro-angular:** add NGH client/server entries and focus hydration directive ([9317bc9](https://github.com/analogjs/analog/commit/9317bc9dd2847649e55a507f6a7e5592c4bc4d10))
- **astro-angular:** fix type and argument errors in getViteConfiguration ([3f36931](https://github.com/analogjs/analog/commit/3f3693137cbf25487ab6178fe95da7623ba3161b))
- **astro-angular:** make Astro Angular builds work on Windows CI ([e45fb72](https://github.com/analogjs/analog/commit/e45fb72c3afe63cb6449df2ac50d7021507b86e3))
- **astro-angular:** restore the server optimizeDeps entry lists ([3c2cdae](https://github.com/analogjs/analog/commit/3c2cdaed9a4cbe0409f801789b5c77565c664aa2))
- **content-plugin:** use type-only Tree import and update eslint config ([#2154](https://github.com/analogjs/analog/issues/2154)) ([aa42f02](https://github.com/analogjs/analog/commit/aa42f024d36c673e8dd9d2e1a268ee67ca038da0))
- **content:** align md4x and content tests with local renderer APIs ([eff74be](https://github.com/analogjs/analog/commit/eff74be679b0e62410c1da362d2bc6be3867cf7d))
- **content:** hoist content file bindings to module scope for Rolldown compatibility ([efc9767](https://github.com/analogjs/analog/commit/efc97673a5d73c37f59503626604f94b5b636e5e))
- **content:** make content packages build on Windows CI ([ea57af6](https://github.com/analogjs/analog/commit/ea57af69e81094e8f7df8fd069aaeda177a8a35b))
- **content:** split devtools into a dedicated entrypoint ([8fcf903](https://github.com/analogjs/analog/commit/8fcf90344885549431a2f195d7f12434ce8aa2aa))
- **create-analog:** accept versioned Angular templates ([#2639](https://github.com/analogjs/analog/issues/2639)) ([90bc193](https://github.com/analogjs/analog/commit/90bc193d973f03670ef47ef295719f5b298a3181))
- **create-analog:** add nitro and ofetch to dependencies when using pnpm ([9654db2](https://github.com/analogjs/analog/commit/9654db2b9478085e015ee0ecf174ae3ad3f581e9))
- **create-analog:** add rollup to devDependencies in latest, blog, and minimal templates ([54da765](https://github.com/analogjs/analog/commit/54da7659b5904f85150aec036d64b10dc4c71a44))
- **create-analog:** pin nitro and ofetch to current prerelease versions ([a57018a](https://github.com/analogjs/analog/commit/a57018a86ab31d229c4bcad053afdbb9ae6ded54))
- **create-analog:** pin typescript to ~5.9.0 in templates ([4b45a59](https://github.com/analogjs/analog/commit/4b45a5959dbc497eb66cd437d1ae73a488cf9a87))
- **create-analog:** publish template-angular-v21 ([#2630](https://github.com/analogjs/analog/issues/2630)) ([287e8a7](https://github.com/analogjs/analog/commit/287e8a71f581fbc019ffdf3d8f16f50c03b120e5))
- **create-analog:** scaffold Tailwind v4 PostCSS config ([2681c11](https://github.com/analogjs/analog/commit/2681c11b7e8c8aa17ffdafb31cfac957173ed703))
- **create-analog:** scaffold vite-tsconfig-paths 6.1.1 and nitro 3.0.260903-beta ([99d992c](https://github.com/analogjs/analog/commit/99d992c98dea4e0d305eb2c4522b607f9d6b170c))
- declare the workspace packages docs-analog imports ([7d2f649](https://github.com/analogjs/analog/commit/7d2f6494bbc9bf737e0b21316086d4f8abb68bdc))
- declare the workspace packages streaming-app imports ([91b94a9](https://github.com/analogjs/analog/commit/91b94a9b39e38ff1f4f490e79d877d7a07269162))
- disable route type gen in blog app ([aad8a55](https://github.com/analogjs/analog/commit/aad8a55607898d2b42c93c3be27d21b9371d5eb2))
- fix overrides for nitropack ([0eb4274](https://github.com/analogjs/analog/commit/0eb42742857696c6c0843102af8eaeb1a930d64d))
- fix release process ([4c610db](https://github.com/analogjs/analog/commit/4c610db4e1e609cd9b6a13fb0f392b3fc76d305e))
- harden tailwind debug app HMR diagnostics ([aea14b1](https://github.com/analogjs/analog/commit/aea14b1aaf5a7ccb0e3e86a168af0a19fcfe9a81))
- isolate QueryClient per SSR request via InjectionToken factory ([b382293](https://github.com/analogjs/analog/commit/b382293b581b30164d50456601f481e9c4179ae4))
- **nx-plugin:** make generator and build configs work on Windows CI ([c9102ae](https://github.com/analogjs/analog/commit/c9102aeb6a75729099e9fabddadf4616aea60d9a))
- **nx-plugin:** restore Angular schematic compatibility with named exports ([#2183](https://github.com/analogjs/analog/issues/2183)) ([a546f7d](https://github.com/analogjs/analog/commit/a546f7d874e7f4f5e17811d7bc9626b0e6980b13))
- **nx-plugin:** seed agent context at the workspace root in the preset ([380fcef](https://github.com/analogjs/analog/commit/380fcefefe91a8b26f4d706e1a5b3bf855684663))
- **platform:** add tailwindCss to options interface ([a7ba1cf](https://github.com/analogjs/analog/commit/a7ba1cfed31071eb0f018051e2c05be881d8c41a))
- **platform:** await async angular() plugin in platformPlugin ([8b339f9](https://github.com/analogjs/analog/commit/8b339f96f7f5d0191ddb842ff5781b58c1bf4a01))
- **platform:** await SSR dependency optimizer readiness in dev ([#2580](https://github.com/analogjs/analog/issues/2580)) ([7eb5d7e](https://github.com/analogjs/analog/commit/7eb5d7e88150ba9d0f70e821212ff1392de3ef20))
- **platform:** build the client environment and render around its output ([1fa842f](https://github.com/analogjs/analog/commit/1fa842f29279d2bd218c4a0d753a343fa84de274))
- **platform:** cache page-route discovery for diagnostics ([d4e2d25](https://github.com/analogjs/analog/commit/d4e2d25c56fa01a118bf8f58f667f85450dd66c9))
- **platform:** declare vite-plugin-nitro as a build prerequisite ([de59629](https://github.com/analogjs/analog/commit/de5962948da42ab330721413ab725eb344417568))
- **platform:** emit debug reload reasons for content changes ([484d8e9](https://github.com/analogjs/analog/commit/484d8e9a5f4d73f2bfcb7729c1874ab1f2cb2750))
- **platform:** enhance route manifest generation to handle pathless layouts and prevent collisions ([#2181](https://github.com/analogjs/analog/issues/2181)) ([db2de8a](https://github.com/analogjs/analog/commit/db2de8adbcb6de2e3d5f31a111b55c73e4f76fb4))
- **platform:** keep library routes opt-in ([#2421](https://github.com/analogjs/analog/issues/2421)) ([48b69ab](https://github.com/analogjs/analog/commit/48b69ab056f176fa1d90ea1576762001b9f4b704))
- **platform:** keep the virtual SSR renderer prerendering on nitro 3.0.260903-beta ([6c69681](https://github.com/analogjs/analog/commit/6c696811656514f0199d6348fce2f0591fd898f9))
- **platform:** load the Babel release bundled with the Angular compiler for the SSR linker ([d0ccbaa](https://github.com/analogjs/analog/commit/d0ccbaa87148a11bcff52e2b92f893fd58526eab))
- **platform:** make platform builds work on Windows CI ([5a42fb8](https://github.com/analogjs/analog/commit/5a42fb8616f67e6ed11c6a23e02fb8d74c5e1273))
- **platform:** make the server-fn transforms self-contained ([78c3bb5](https://github.com/analogjs/analog/commit/78c3bb56eec4fec881ec7e707ee11612bf84fc16))
- **platform:** normalize route and content map keys to avoid absolute path leaks ([#2139](https://github.com/analogjs/analog/issues/2139)) ([9b06af1](https://github.com/analogjs/analog/commit/9b06af180526bbc3e4d4cf981545639d03b86bf8))
- **platform:** only generate typed routes when explicitly enabled ([3bded96](https://github.com/analogjs/analog/commit/3bded96b4b663124c4568f175a63710695817d58))
- **platform:** pass the nitro option as the nitro() argument in migration ([a017699](https://github.com/analogjs/analog/commit/a017699af4fa70d3eac80372d59c2f9a017bdc7d))
- **platform:** pre-bundle Angular's secondary entry points for SSR ([387d86c](https://github.com/analogjs/analog/commit/387d86c85c56c0f54911b05056aee07f21ba7796))
- **platform:** prepare Angular SSR independently of the Nitro version ([8668481](https://github.com/analogjs/analog/commit/866848144b8fc6c09739841195e5fe2674d7ce7b))
- **platform:** prerender the root route again ([14dbb1e](https://github.com/analogjs/analog/commit/14dbb1eeb2b66543edd2b25e8b996c5a6090a5bc))
- **platform:** refresh route diagnostics on route graph changes ([2262f54](https://github.com/analogjs/analog/commit/2262f54b3802a258ea3034b014a85086779ee5de))
- **platform:** remove Rolldown replacePlugin from SSR build patch ([#2427](https://github.com/analogjs/analog/issues/2427)) ([1342874](https://github.com/analogjs/analog/commit/13428740fba30e8f55bc784c3611c4c936e6507f))
- **platform:** repair nitro wiring and complete the streaming route rule ([8e3d8db](https://github.com/analogjs/analog/commit/8e3d8dbf0a5b525ca5e5ea7b1fd0db9193b0e4b5))
- **platform:** resolve built SSR entry with a .js extension on Nitro v3 ([c2c282c](https://github.com/analogjs/analog/commit/c2c282c3699e979018d2dfb9d3680c8588a780e4))
- **platform:** restore analog-app action and content examples ([583f75d](https://github.com/analogjs/analog/commit/583f75d69863da1dd4c96425c05010bac793e875))
- **platform:** run the Nitro dev environment in process ([de516a6](https://github.com/analogjs/analog/commit/de516a6b3d5c63862f33d5533c34d0ac98c71af8))
- **platform:** safe-access event.context.params in page endpoint wrapper ([5e00e91](https://github.com/analogjs/analog/commit/5e00e91596c246df49c413ad64b40f6e99547890))
- **platform:** set ngServerMode before the SSR entry evaluates ([07404f4](https://github.com/analogjs/analog/commit/07404f42f96d2a444d9a86eed1bebbe9071f741b))
- **platform:** ship the separated plugins migration code ([4e5cc00](https://github.com/analogjs/analog/commit/4e5cc0077081e486fb842aaca36085f4318ef30b))
- **platform:** skip Nitro integration during tests ([220c6bc](https://github.com/analogjs/analog/commit/220c6bcd3116f936b72d7584ad1b853879c5a699))
- **platform:** stamp server function ids after Angular compilation ([d2ac4ab](https://github.com/analogjs/analog/commit/d2ac4ab982a7b4fe3d46e29cb5921a07e74979b7))
- remove assert-deps from vite-plugin-angular ([50098fb](https://github.com/analogjs/analog/commit/50098fbbcbaed55129b49dfca176cbbfa620ac83))
- replace @semantic-release/npm with replace-plugin for version bumps ([9c3e4f2](https://github.com/analogjs/analog/commit/9c3e4f2d55c294f5ac6560db118e64004d0654fe))
- resolve all oxlint errors ([3800488](https://github.com/analogjs/analog/commit/3800488860cc0ec810a24256e6006cb18cf8179a))
- resolve stash conflict markers and fix dual Angular version SSR error ([0dfedd3](https://github.com/analogjs/analog/commit/0dfedd35619bf4db6d6e2680079a556409e4fcb7))
- **router,platform:** add vite-ignore to @angular/localize dynamic imports ([ee29c28](https://github.com/analogjs/analog/commit/ee29c282e597e1743f8884d9dd8cb78a8be5c26e))
- **router,platform:** use non-literal expressions for @angular/localize dynamic imports ([e6d1f1d](https://github.com/analogjs/analog/commit/e6d1f1d78fa802c4aee3cf324f86d9b7258b6252))
- **router:** defer route metadata setup during bootstrap ([e5d81b0](https://github.com/analogjs/analog/commit/e5d81b09c3359c5c4cff1ca653ad4e5528003a19))
- **router:** dehydrate on first post-render app-stable, not BEFORE_APP_SERIALIZED ([c85a625](https://github.com/analogjs/analog/commit/c85a6254ad0a4a7cbd3ddde32049af5efb4686bc))
- **router:** export the i18n entry point ([f5b1174](https://github.com/analogjs/analog/commit/f5b117432269f9e0e35a91800c812f0b915695e8))
- **router:** forward prerender params and declare standard-schema peer dependency ([#2247](https://github.com/analogjs/analog/issues/2247)) ([5f8e912](https://github.com/analogjs/analog/commit/5f8e9125540f02211b4aec8b27e75c5eec607e87))
- **router:** import the $Fetch type from ofetch ([68653ae](https://github.com/analogjs/analog/commit/68653ae4b0e21eb23ea5d0cbf281e3bf4d4a6302))
- **router:** include query params in the prerender transfer state cache key ([c692635](https://github.com/analogjs/analog/commit/c6926354655bf03a1b316e3dc6d832bc58929032))
- **router:** keep createRoutes as a public export ([#2645](https://github.com/analogjs/analog/issues/2645)) ([9111f17](https://github.com/analogjs/analog/commit/9111f17458f24bf1606a980f232c802a5ceb991a))
- **router:** keep Node builtins external in the server bundle ([eeeaaf6](https://github.com/analogjs/analog/commit/eeeaaf69cf2f9f1cedae25734878b838ea977629))
- **router:** last-writer-wins on duplicate queryHash in TransferState merge ([125807e](https://github.com/analogjs/analog/commit/125807e225ecafd4ba7bf83e165753a096eb6a6c))
- **router:** make router builds work on Windows CI ([6576c6a](https://github.com/analogjs/analog/commit/6576c6ad0550b090ca2eaa896b5cd54d0c8a4fda))
- **router:** prefer app routes over shared duplicates ([8201d06](https://github.com/analogjs/analog/commit/8201d067e5c505090e84794489cdee182d6e51a9))
- **router:** preserve app route precedence in production ([7c7e292](https://github.com/analogjs/analog/commit/7c7e29262bbba5606fea089887793657e4d16faf))
- **router:** preserve last-wins behavior for equal-priority collisions ([52f8d61](https://github.com/analogjs/analog/commit/52f8d61f2f611443ef864ba44e9f0d74b0dc73d1))
- **router:** read the streaming opt-out from the request ([f996745](https://github.com/analogjs/analog/commit/f996745ba665bbf8f4709d069f619555ced2d41c))
- **router:** register route metadata listeners during app init ([f246172](https://github.com/analogjs/analog/commit/f24617235459d4f2f9d629bc63db1dfa8b96ca5a))
- **router:** repair server functions after the main merge ([a0c3235](https://github.com/analogjs/analog/commit/a0c323543ea4d63233154398641c02ee45391192))
- **router:** resolve type errors in router build ([b200929](https://github.com/analogjs/analog/commit/b200929ac959e2c93567a90ac06ff8bf1fc18e32))
- **router:** strip route groups from every page endpoint segment ([9d69dea](https://github.com/analogjs/analog/commit/9d69dead865b2632435a674ece99a61e476c0b11))
- **router:** support Nitro v2 and v3 in server utilities ([883a4fc](https://github.com/analogjs/analog/commit/883a4fcb941834beee9d5f0638020fedd7db79fa))
- **router:** use safe header accessor in detectLocale ([3567b81](https://github.com/analogjs/analog/commit/3567b813d1dee6336550ee7c89e233519cdc5c95))
- **router:** use the configured API prefix for FormAction fallback endpoints ([#2643](https://github.com/analogjs/analog/issues/2643)) ([a3f01c4](https://github.com/analogjs/analog/commit/a3f01c457e938291fbcff1d13dd9461f8fbd1fde))
- **router:** use the locale of a locale worker ([57dec63](https://github.com/analogjs/analog/commit/57dec63afd22b15b1219bfee12f51897b49e8c5b))
- **storybook-angular:** forward applyDecorators in testing ([#2236](https://github.com/analogjs/analog/issues/2236)) ([4d3c6c1](https://github.com/analogjs/analog/commit/4d3c6c166c24af8d342864b9f8a5da1349a17c4c))
- **storybook-angular:** make Storybook builds work on Windows CI ([5f46f59](https://github.com/analogjs/analog/commit/5f46f596e41c85360c72986bf64031664ee8e4d6))
- **storybook-angular:** update preset for Vite 8 compatibility ([#2153](https://github.com/analogjs/analog/issues/2153)) ([61fbcf0](https://github.com/analogjs/analog/commit/61fbcf0a25be4c245696807d074141ac529bb5f4))
- **vite-plugin-angular:** centralize stylesheet handling for hmr ([73a004f](https://github.com/analogjs/analog/commit/73a004f1bf82bdd8b3b180b1fe43749931260f4c))
- **vite-plugin-angular:** construct the JavaScript transformer again ([d342474](https://github.com/analogjs/analog/commit/d34247458169a77869cfd47d751c9862086b3c74))
- **vite-plugin-angular:** dedupe isTestWatchMode and DRY tailwind injection ([a1c91c6](https://github.com/analogjs/analog/commit/a1c91c61503c62c61a997c0bff5f6b2e9a634b5f))
- **vite-plugin-angular:** defer liveReload CSS preprocessing to Vite load ([2dcf773](https://github.com/analogjs/analog/commit/2dcf773107db18d3a921c9e44a46804316dcd081))
- **vite-plugin-angular:** define ngServerMode for server environments ([813dad4](https://github.com/analogjs/analog/commit/813dad46ee3765f6d32257226fcd721a0e75767e))
- **vite-plugin-angular:** don't include angularPlugin twice in plugin array ([d429a2d](https://github.com/analogjs/analog/commit/d429a2d7c45788d29c51a014ab384a14a9db30c8))
- **vite-plugin-angular:** ensure [@apply](https://github.com/apply) inside :host works with tailwindCss prefix config ([#2303](https://github.com/analogjs/analog/issues/2303)) ([497badc](https://github.com/analogjs/analog/commit/497badc3ff676a2e6e2810c6c4338c6de2edc187))
- **vite-plugin-angular:** evict stale metadata on file deletion ([92da97e](https://github.com/analogjs/analog/commit/92da97ec8b67bcd13bbb22080baa6b07a8288b7f))
- **vite-plugin-angular:** expand Compilation API roots from tsconfig paths and references ([#2290](https://github.com/analogjs/analog/issues/2290)) ([d4350b2](https://github.com/analogjs/analog/commit/d4350b2c84554f327c06e0ede8606fd44003b654))
- **vite-plugin-angular:** fix NgtscProgram stylesheet resolution for external styles ([#2305](https://github.com/analogjs/analog/issues/2305)) ([9bb7a9c](https://github.com/analogjs/analog/commit/9bb7a9cf49f9fdd16f1dbe6f1444b8f1b3b02ac1))
- **vite-plugin-angular:** fix the Angular Compilation API dev path ([#2504](https://github.com/analogjs/analog/issues/2504)) ([2f875b5](https://github.com/analogjs/analog/commit/2f875b5f5ed932b231b977fc90dd98579f1cce7e))
- **vite-plugin-angular:** forward OXC compilation API and fix transform lang ([#2152](https://github.com/analogjs/analog/issues/2152)) ([db054c9](https://github.com/analogjs/analog/commit/db054c97af813e2aa9333450f75626c7fab687e5))
- **vite-plugin-angular:** gate liveReload stylesheet ids to watch mode ([5568146](https://github.com/analogjs/analog/commit/55681461eb0e89b809def99612d2d71b8632153e))
- **vite-plugin-angular:** handle > inside quoted class bindings ([2010565](https://github.com/analogjs/analog/commit/2010565a27797fc26ebb5a6af8619c43e3e41d6f))
- **vite-plugin-angular:** harden Tailwind [@reference](https://github.com/reference) handling and SSR coordination ([#2289](https://github.com/analogjs/analog/issues/2289)) ([4060566](https://github.com/analogjs/analog/commit/4060566895e82741196a1e56b614c184bd3776d7))
- **vite-plugin-angular:** ignore [class.foo] in ngClass conflict guard ([5ef798d](https://github.com/analogjs/analog/commit/5ef798d7945f72bc8d5cdc9b4daaa871af6a26a1))
- **vite-plugin-angular:** improve stylesheet registry compatibility with Tailwind ([#2326](https://github.com/analogjs/analog/issues/2326)) ([fe6c528](https://github.com/analogjs/analog/commit/fe6c528b14ebb10495526886ce3deb4e32eaa217))
- **vite-plugin-angular:** keep optional chaining when emitting expressions ([ff4cdea](https://github.com/analogjs/analog/commit/ff4cdeaf66480916e96123ec7112c00fe42ba896))
- **vite-plugin-angular:** load virtual raw ids in compilation-api plugin ([4a41cd0](https://github.com/analogjs/analog/commit/4a41cd0ee54217c621e0cd85135a571124b08772))
- **vite-plugin-angular:** make Angular Vite packages load configs cross-platform ([4afab61](https://github.com/analogjs/analog/commit/4afab617588238d0fa1c36838bd44b466fb25885))
- **vite-plugin-angular:** migrate legacy setup-vitest users ([#2235](https://github.com/analogjs/analog/issues/2235)) ([73d3a1e](https://github.com/analogjs/analog/commit/73d3a1e9e72e8e6aa8bf54ee7f2a2fa7d77c915a))
- **vite-plugin-angular:** remove duplicate hmr option ([#2204](https://github.com/analogjs/analog/issues/2204)) ([aa90171](https://github.com/analogjs/analog/commit/aa9017130078f9749756143ffe1ab3307b405649))
- **vite-plugin-angular:** remove redundant normalizeIncludeGlob import ([81a6ca0](https://github.com/analogjs/analog/commit/81a6ca0b2c1cb018eb97718ee1458a8d9c8bde55))
- **vite-plugin-angular:** restore alpha dependency linker configuration ([#2579](https://github.com/analogjs/analog/issues/2579)) ([55f189d](https://github.com/analogjs/analog/commit/55f189d4ca154fb370b174a04a7758267b6d12d0))
- **vite-plugin-angular:** restore imports and declarations lost in the main merge ([46d1968](https://github.com/analogjs/analog/commit/46d1968d37420fe000fe9aec0e37d2abe867c9da))
- **vite-plugin-angular:** restore missing test imports and mocks ([3d6c721](https://github.com/analogjs/analog/commit/3d6c721f70e4838ca72c7a835ced853c8f63db69))
- **vite-plugin-angular:** restore rxjs optimizeDeps prebundling ([c994d14](https://github.com/analogjs/analog/commit/c994d1427584df408e1dc431a7d23b780a54b02f))
- **vite-plugin-angular:** restrict metadata extraction to component decorators ([aec4836](https://github.com/analogjs/analog/commit/aec4836c60a2aa6164a61d0059d6cb939a0d7334))
- **vite-plugin-angular:** scope `style` package-export condition to .css imports ([#2330](https://github.com/analogjs/analog/issues/2330)) ([0920b62](https://github.com/analogjs/analog/commit/0920b623fc225ceb180ff02fcd25a7ef6f78fdf7))
- **vite-plugin-angular:** stop matching .tsrx in TS extension regex ([b8b9048](https://github.com/analogjs/analog/commit/b8b9048dd619df5c4562616e900959e61849833e))
- **vite-plugin-angular:** suppress node_modules sourcemap warnings during dev ([1be0e83](https://github.com/analogjs/analog/commit/1be0e832e1ae85b5534c16915cc497efbea18fb5))
- **vite-plugin-angular:** use empty string instead of undefined for mapRoot/sourceRoot overrides ([#2320](https://github.com/analogjs/analog/issues/2320)) ([1c210e3](https://github.com/analogjs/analog/commit/1c210e3458da3da8d553b3af73e597df6649a725))
- **vite-plugin-angular:** wire linker plugin into compilation-API deps optimizer ([39b5a4a](https://github.com/analogjs/analog/commit/39b5a4a9f0cc5d7906107414f7b9053576585920))
- **vite-plugin-nitro:** align with nitro 3.0.260903-beta ([09847cb](https://github.com/analogjs/analog/commit/09847cb3a4e1f2403c6228d7b200f65e1948861d))
- **vite-plugin-nitro:** avoid SSR entry lookup for ssr:false apps with empty prerender routes ([4200fd8](https://github.com/analogjs/analog/commit/4200fd8ca8c6bc5e8b135213d467c0bddb7b0c24))
- **vite-plugin-nitro:** build-output leak in Nitro renderer artifacts ([#2138](https://github.com/analogjs/analog/issues/2138)) ([464265e](https://github.com/analogjs/analog/commit/464265e339ac5286cb15ade950f23014a4b3ea57))
- **vite-plugin-nitro:** clean alias map, emptyOutDir, dev-server rebuild watcher, and node-web-bridge error handling ([#2141](https://github.com/analogjs/analog/issues/2141)) ([b95e39d](https://github.com/analogjs/analog/commit/b95e39da4e8e20312b358b37c5140cd41e6acfae))
- **vite-plugin-nitro:** emit the server-fn-id export as a build entry ([d7dc36a](https://github.com/analogjs/analog/commit/d7dc36a4e4163a0f3b0c70c5969beb0d72024659))
- **vite-plugin-nitro:** enforce path boundary in generated API middleware ([3a4f218](https://github.com/analogjs/analog/commit/3a4f218ce59dc658560926889e9eb44fb403846a))
- **vite-plugin-nitro:** fail on invalid Vercel build output ([73dd7dd](https://github.com/analogjs/analog/commit/73dd7dd5929fbc0e36dc1bea66fadf6ef85e522c))
- **vite-plugin-nitro:** make Nitro plugin builds work on Windows CI ([8c6ff82](https://github.com/analogjs/analog/commit/8c6ff82376a1d0c2a89ad0577928df360c7a43c9))
- **vite-plugin-nitro:** prevent setting headers with keys starting with ':' ([#2180](https://github.com/analogjs/analog/issues/2180)) ([c53a135](https://github.com/analogjs/analog/commit/c53a135f87bf76fe6211c81b6239ecab0066613a))
- **vite-plugin-nitro:** resolve locale worker runtime files from the build ([1b4858c](https://github.com/analogjs/analog/commit/1b4858cf6e63d7ebe608d5258722e4d46d67f147))
- **vite-plugin-nitro:** restore server function exports and lost imports ([a2d883b](https://github.com/analogjs/analog/commit/a2d883bd2706ea01f207a43529c7238690ca08d2))
- **vite-plugin-nitro:** update nitro to 3.0.260415-beta ([#2300](https://github.com/analogjs/analog/issues/2300)) ([d351d28](https://github.com/analogjs/analog/commit/d351d2818a4f13b178f30279b73f67c7967a55f4))
- **vitest-angular:** clean generated snapshot ids ([#2238](https://github.com/analogjs/analog/issues/2238)) ([775ff97](https://github.com/analogjs/analog/commit/775ff974995f68a57b6d36003dbdd83addb0675d))
- **vitest-angular:** make Vitest Angular packages work on Windows CI ([eb871bd](https://github.com/analogjs/analog/commit/eb871bd2a378a8bb0240e3ec1195bd7674e60efd))
- **vitest-angular:** normalize snapshot whitespace ([#2237](https://github.com/analogjs/analog/issues/2237)) ([8853dc0](https://github.com/analogjs/analog/commit/8853dc00eae161178db8a0c9aba21496cb42a272))
- **vitest-angular:** remove duplicate TestBed init in tanstack-query-app tests ([cc41d7b](https://github.com/analogjs/analog/commit/cc41d7bc055299324d28cb2f82b255804a114a51))
- **vitest-angular:** repair the test setup entry points after the main merge ([a605658](https://github.com/analogjs/analog/commit/a60565813ad68d3662d4d495be18afeafc0ae7dd))
- **vitest-angular:** use process.once to prevent listener accumulation ([#2143](https://github.com/analogjs/analog/issues/2143)) ([f434fd6](https://github.com/analogjs/analog/commit/f434fd62c3d85c1fc2dbfae89de65eff1fff3499))

### chore

- latest dependencies, include astro in builds, typescript v6 hygiene ([#2171](https://github.com/analogjs/analog/issues/2171)) ([1d35ba3](https://github.com/analogjs/analog/commit/1d35ba3fbca7f68a67b6b0acb9173d8064273242))

### Features

- add bundle size analysis and comparison workflows with associated scripts and fixtures ([#2230](https://github.com/analogjs/analog/issues/2230)) ([7a8cab1](https://github.com/analogjs/analog/commit/7a8cab1ef46d4498006386cad6ef6c9633775ddc))
- add logFile option to debug system ([#2228](https://github.com/analogjs/analog/issues/2228)) ([65d7de7](https://github.com/analogjs/analog/commit/65d7de709ca75b41d70fc3c0e601f2621a7b6351))
- add Vite 8 OXC config support to storybook and astro packages ([#2121](https://github.com/analogjs/analog/issues/2121)) ([62987d3](https://github.com/analogjs/analog/commit/62987d3b63cbf9d38d0106ca9a4f4fe4d004aec1))
- **astro-angular:** add a transformFilter option registered through analog.setup ([a93e671](https://github.com/analogjs/analog/commit/a93e6715367f9fcdaf5409a46cf7a0e3eea12b03))
- bump package.json to 3.0.0-alpha ([19472aa](https://github.com/analogjs/analog/commit/19472aab8ab72e1834e902ae34449ffe402dea25))
- bump to Angular v22 packages ([cd2883b](https://github.com/analogjs/analog/commit/cd2883b549f7be4a4bd7abb005d7bdfa1c4425a6))
- **content:** add experimental content DevTools browser panel ([#2157](https://github.com/analogjs/analog/issues/2157)) ([d06a07a](https://github.com/analogjs/analog/commit/d06a07ae500dba4f5234865841906684af716331))
- **content:** add experimental md4x content rendering pipeline ([#2156](https://github.com/analogjs/analog/issues/2156)) ([da1d372](https://github.com/analogjs/analog/commit/da1d3728273fe1fb24c185c33ee418dd6876f312))
- **content:** enhance content-file-resource and parse-raw-content-file with schema validation ([#2148](https://github.com/analogjs/analog/issues/2148)) ([94d274a](https://github.com/analogjs/analog/commit/94d274a66b166b93797eb01b19caa6b42259adfa))
- **content:** remove the content devtools entry point ([d09ddd7](https://github.com/analogjs/analog/commit/d09ddd7be824821c939b9a957090515e50d05540))
- **create-analog:** scaffold nitro() from @analogjs/vite-plugin-nitro ([00664de](https://github.com/analogjs/analog/commit/00664de9dc87758753d7711e13730416f78da7bc))
- demo app integration with typed routes and live data ([69eac8e](https://github.com/analogjs/analog/commit/69eac8e01362a7f0ead0457191e6578fe2a81e95))
- demonstrate definePageLoadQueries in tanstack-query-app ([dec315e](https://github.com/analogjs/analog/commit/dec315e00e6de132f2b73aa296454c26a2d45777))
- **docs:** add AI integrations guide ([#2234](https://github.com/analogjs/analog/issues/2234)) ([29d228b](https://github.com/analogjs/analog/commit/29d228b9a7d552f4e9fc10c03c1d0fbe1fe30910))
- **nx-plugin:** drop Tailwind v2/v3 support, require v4+ ([d9e607e](https://github.com/analogjs/analog/commit/d9e607eaf3cbeb7789298e059dc2e52667ba37dd))
- **nx-plugin:** scaffold angular() and nitro() in the app generator ([6981cb2](https://github.com/analogjs/analog/commit/6981cb21346d522f2db578fa7a226286fba9201f))
- OXC test downlevel, router exports, platform plugin ordering, build improvements ([#2117](https://github.com/analogjs/analog/issues/2117)) ([2044f7b](https://github.com/analogjs/analog/commit/2044f7bd4a784e86c7dbb2efc243ef03b3f82f26))
- **platform:** add dev-time route idiom diagnostics ([befa033](https://github.com/analogjs/analog/commit/befa033c6e245f99e37e1d257abae506a443832e))
- **platform:** add generic style-pipeline hooks for community plugins ([#2245](https://github.com/analogjs/analog/issues/2245)) ([df8971a](https://github.com/analogjs/analog/commit/df8971a50be6f00715a01d3ee66ceea07e3c71f0))
- **platform:** add nitro() from @analogjs/vite-plugin-nitro in migration ([e92e9cf](https://github.com/analogjs/analog/commit/e92e9cf7f139b6536a676d0c33d1434e00041e0a))
- **platform:** add shiki skipLangs option for analog v3 ([#2239](https://github.com/analogjs/analog/issues/2239)) ([ec6bc0f](https://github.com/analogjs/analog/commit/ec6bc0f60033fe8748e3b5281d70d7289711c907))
- **platform:** align Vite 8 / Rolldown integration with native Vite APIs ([#2124](https://github.com/analogjs/analog/issues/2124)) ([cd6df36](https://github.com/analogjs/analog/commit/cd6df36ecf3c49847aad247dae750662ab8760de))
- **platform:** auto-discover library route directories and fail build on route collisions ([#2217](https://github.com/analogjs/analog/issues/2217)) ([4569579](https://github.com/analogjs/analog/commit/4569579273da1524dee691559b7799af76e804c5))
- **platform:** drop the experimental.stylePipeline option ([6150440](https://github.com/analogjs/analog/commit/6150440e71c35f7e5189732f0d978ad64420f45d))
- **platform:** export tailwindPreprocessor for Analog Vite config ([971b2a8](https://github.com/analogjs/analog/commit/971b2a82c9c0c76e0a80483b9483503139c9ec7e))
- **platform:** integrate obug structured debug logging ([#2223](https://github.com/analogjs/analog/issues/2223)) ([9089be2](https://github.com/analogjs/analog/commit/9089be20153465dec55e45afcab91b30115d588d))
- **platform:** migrate to nitro/vite and split analog() into analog() + angular() + nitro() ([#2343](https://github.com/analogjs/analog/issues/2343)) ([a498926](https://github.com/analogjs/analog/commit/a49892601d06efe6c67d5f5f5aeafdf6c77607cf)), closes [#2035](https://github.com/analogjs/analog/issues/2035) [#2188](https://github.com/analogjs/analog/issues/2188)
- **platform:** register the content transform filter through analog.setup ([c174d99](https://github.com/analogjs/analog/commit/c174d99e64a3e4bdbf5d3591082093f5e4b21559))
- **platform:** route manifest generation, typed routes plugin, and JSON-LD manifest ([4dcdc85](https://github.com/analogjs/analog/commit/4dcdc8562542ba2c93c8827f8dccb1e7422736dd))
- **platform:** simplify deps-plugin and fix shiki highlighter init ([#2150](https://github.com/analogjs/analog/issues/2150)) ([7cc36db](https://github.com/analogjs/analog/commit/7cc36db15113ecb27237524a5032437259a59326))
- **platform:** support Nitro v2 and Nitro v3 ([49d46a1](https://github.com/analogjs/analog/commit/49d46a1023763f965336b07f779af0746ba17ac2))
- **platform:** support streaming SSR on Nitro v2 and v3 ([0005804](https://github.com/analogjs/analog/commit/0005804461e8bf3a5dde26ab23434677ccb11328))
- release 3.0.0-alpha.1 ([9b02f44](https://github.com/analogjs/analog/commit/9b02f442ee5ce7be92ed326aa038b136a6bf9319))
- **router:** add definePageLoadQueries helper ([1983157](https://github.com/analogjs/analog/commit/1983157434eaed6b04731a44d87481d4e282f42f))
- **router:** add typed file routes with codegen and Standard Schema validation with JSON-LD support ([#2125](https://github.com/analogjs/analog/issues/2125)) ([9ed63a6](https://github.com/analogjs/analog/commit/9ed63a6b98185e0e5ebc67a09986b6ba65269dca))
- **router:** add typed route path utilities and validation error handling ([f4c63da](https://github.com/analogjs/analog/commit/f4c63dafdb3a990c21cb3be8d69a8092ff507e04))
- **router:** add typed server primitives and TanStack Query integration ([#2149](https://github.com/analogjs/analog/issues/2149)) ([79f3e98](https://github.com/analogjs/analog/commit/79f3e98ba409ed96c3c836928db38256e1c7103e))
- **router:** defineApiRoute with Standard Schema validation ([69873d0](https://github.com/analogjs/analog/commit/69873d0c2f77800de9174884a33fc7586b02a430))
- **router:** hydrate route-data \_\_analogQueries on ResolveEnd ([f9ba111](https://github.com/analogjs/analog/commit/f9ba111d0ff1498e8ac794dbcb2fc77904729926))
- **router:** mirror load-prefetched state into TransferState on server ([92d17ee](https://github.com/analogjs/analog/commit/92d17ee9ce2f5f9f1fc58b75caa74b152092e2f0))
- **router:** split content routing into @analogjs/router/content ([#2216](https://github.com/analogjs/analog/issues/2216)) ([d0aa1af](https://github.com/analogjs/analog/commit/d0aa1af58ca0e07b89d9f4e21ee7701cb2ca19c8))
- **router:** support for JSON-LD structured data ([38ff618](https://github.com/analogjs/analog/commit/38ff6180ff910f7a0e82421621c7b8e1af760833))
- **router:** typed navigation, params injection, and experimental APIs ([f7bc325](https://github.com/analogjs/analog/commit/f7bc32514268720f68d7d9ee9994fe627f796f73))
- **storybook-angular:** add scoped style diagnostics for Nx SCSS setup ([#2243](https://github.com/analogjs/analog/issues/2243)) ([8173b64](https://github.com/analogjs/analog/commit/8173b64c8aa44400fe0620f5fc1d3c5f1f17238c))
- update Nitro to v3 alpha and h3 to v2 alpha ([bac5729](https://github.com/analogjs/analog/commit/bac57297068e978db01e6e8fda4c1173c4b950fe))
- **vite-plugin-angular:** add analog.setup interop hook for Vite plugins ([8b9efb8](https://github.com/analogjs/analog/commit/8b9efb85220d88b4d30293bc8e3740cf20274531))
- **vite-plugin-angular:** add externalizeComponentStyles to the analog.setup context ([740d351](https://github.com/analogjs/analog/commit/740d351d35687bed7a74c6f820f7a7de91a385a1))
- **vite-plugin-angular:** add globalThis external-registry hook for fastCompile ([3526c03](https://github.com/analogjs/analog/commit/3526c03540dde1adf0d8a4d7874cf685a73922a8))
- **vite-plugin-angular:** add stylePreprocessor and Tailwind CSS integration for component styles ([#2190](https://github.com/analogjs/analog/issues/2190)) ([b2e4901](https://github.com/analogjs/analog/commit/b2e49019dccb418cd80552a7889fb0637eb7ffff))
- **vite-plugin-angular:** add tailwindCss preprocessing for component styles ([87b49db](https://github.com/analogjs/analog/commit/87b49db4da45fba3360c895bf3df08dd16b2cc75))
- **vite-plugin-angular:** expand debug logging controls ([9fa4140](https://github.com/analogjs/analog/commit/9fa4140213783ec5386d1b71ab95a9b3b14e0dd8))
- **vite-plugin-angular:** export experimental Angular compilation plugin ([#2559](https://github.com/analogjs/analog/issues/2559)) ([d66bac9](https://github.com/analogjs/analog/commit/d66bac923de15cd7dd394ade18ca4df57a36892b))
- **vite-plugin-angular:** fold the style pipeline into the analog.setup integration ([b55d4cf](https://github.com/analogjs/analog/commit/b55d4cfb4b762a9582cd9d0ec38d2375cc49fbea))
- **vite-plugin-angular:** improve component stylesheet hmr ([15b0d8e](https://github.com/analogjs/analog/commit/15b0d8e13b02eda5f63490e78a5d5c779fbcc62e))
- **vite-plugin-angular:** move transform filtering and the external registry to analog.setup ([c633a66](https://github.com/analogjs/analog/commit/c633a6605ab71e871211a0f7d92394dfed78128e))
- **vite-plugin-angular:** remove the additionalContentDirs and advanced.tsTransformers options ([357e922](https://github.com/analogjs/analog/commit/357e9221cf84d81cb243faad9261df13d0107963))
- **vite-plugin-nitro:** add a migration to the single nitro() argument ([51c3572](https://github.com/analogjs/analog/commit/51c3572b4d041abae1c180688a9b6a575556625c))
- **vite-plugin-nitro:** drop Vite <6, refactor plugin, and enhance sitemap ([76a55ea](https://github.com/analogjs/analog/commit/76a55eaf9182897a7c399b797dafb5cbd836e6ff))
- **vite-plugin-nitro:** run on Nitro v2 alongside analog() ([68cec0b](https://github.com/analogjs/analog/commit/68cec0b627a70259dd8619ad032ac983e4939e63))

### Reverts

- **platform:** stop preferring the built shell as the SSR template ([ae4b279](https://github.com/analogjs/analog/commit/ae4b279d9be1d52373714d0c34602cd45d87bd84))
- Revert "refactor: take the analog-app demo from the 2.x branch" ([e2bb5e0](https://github.com/analogjs/analog/commit/e2bb5e0b7668c08c083aae5bd0fbc2e48f5fbac2))
- roll back CI configuration temporarily and disable smoke tests ([#2203](https://github.com/analogjs/analog/issues/2203)) ([5a68f5a](https://github.com/analogjs/analog/commit/5a68f5af771793267add17dc354ad693e6f37986))

### BREAKING CHANGES

- `nitro(options, nitroConfig)` is now
  `nitro({ ...nitroConfig, analog: options })`.
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01PEGnL2vLDZ7JfQYYCZKfhj
- Replace experimental.typedRouter with experimental.typedRouting
  and routePath with toRoute or LinkTo. Remove the old experimental router providers
  and runtime routeTree.gen.ts imports. Include the generated routeTree.gen.d.ts
  declaration in application tsconfigs.
- **content:** The experimental @analogjs/content/devtools entry point is removed, along with
  contentDevToolsPlugin, DevToolsContentRenderer, DEVTOOLS_INNER_RENDERER, and withContentDevTools.
  Provide your content renderer directly.

BEFORE:

import { withContentDevTools } from '@analogjs/content/devtools';

provideContent(withContentDevTools(MarkdownContentRenderer));

AFTER:

import { withMarkdownRenderer } from '@analogjs/content';

provideContent(withMarkdownRenderer());

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **vite-plugin-angular:** angular() no longer accepts additionalContentDirs or advanced.tsTransformers. Neither option had
  any effect: additionalContentDirs was normalized but never read, and the custom TypeScript
  transformers were never handed to the compiler on any compilation path. Content directories
  belong to analog(); drop the other option.

BEFORE:

angular({
additionalContentDirs: ['/libs/shared/content'],
advanced: { tsTransformers: { before: [myTransformer] } },
});

AFTER:

analog({ additionalContentDirs: ['/libs/shared/content'] });
angular();

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- pageGlobs() is no longer exported from @analogjs/platform. Apps no longer need to mirror
  additionalPagesDirs into angular({ include }); the platform registers the library page globs with
  Angular itself.

BEFORE:

import analog, { discoverLibraryRoutes, pageGlobs } from '@analogjs/platform';

const libs = discoverLibraryRoutes(workspaceRoot);

plugins: [
analog({ additionalPagesDirs: libs.additionalPagesDirs }),
angular({ include: pageGlobs(libs.additionalPagesDirs) }),
];

AFTER:

import analog, { discoverLibraryRoutes } from '@analogjs/platform';

const libs = discoverLibraryRoutes(workspaceRoot);

plugins: [analog({ additionalPagesDirs: libs.additionalPagesDirs }), angular()];

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- @analogjs/platform no longer exports tailwindPreprocessor, TailwindPreprocessorMode,
  TailwindPreprocessorOptions, StylePreprocessor, StylesheetDependency, StylesheetDiagnostic,
  StylesheetTransformContext, StylesheetTransformResult, composeStylePreprocessors,
  normalizeStylesheetDependencies, or normalizeStylesheetTransformResult, and the
  @analogjs/platform/style-preprocessor subpath export is removed. Import the stylesheet types from
  @analogjs/vite-plugin-angular and inject Tailwind @reference directives from a Vite plugin's
  analog.setup() hook.

BEFORE:

import { tailwindPreprocessor } from '@analogjs/platform';
import type { StylePreprocessor } from '@analogjs/platform/style-preprocessor';

const preprocess: StylePreprocessor = tailwindPreprocessor({
tailwindRootCss: resolve(\_\_dirname, 'src/styles.css'),
});

AFTER:

import type { AnalogIntegrationPlugin } from '@analogjs/vite-plugin-angular';

const tailwind: AnalogIntegrationPlugin = {
name: 'angular-tailwind',
analog: {
setup(ctx) {
ctx.registerStylePreprocessor((code) =>
code.includes('@apply') ? `@reference "${root}";\n${code}` : code,
);
ctx.externalizeComponentStyles();
},
},
};

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **vite-plugin-angular:** The transformFilter and stylePreprocessor options on angular() have been removed,
  and the fast compiler no longer reads globalThis.**ANALOG_EXTERNAL_REGISTRY**. Register these from a
  Vite plugin's analog.setup() hook instead: ctx.registerTransformFilter() replaces transformFilter,
  ctx.registerStylePreprocessor() replaces stylePreprocessor, and ctx.registerComponentRegistry()
  replaces the global registry. The @analogjs/astro-angular vite.transformFilter passthrough is gone
  with it.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **platform:** The experimental.stylePipeline option on analog() has been removed. Add community
  style-pipeline plugins to the Vite plugins array directly. @analogjs/platform no longer exports
  StylePipelineContext, StylePipelineOptions, StylePipelinePluginEntry, StylePipelinePluginFactory,
  defineStylePipeline, defineStylePipelinePlugins, or resolveStylePipelinePlugins, and the
  @analogjs/platform/style-pipeline subpath export is gone.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **vite-plugin-angular:** The stylePipeline option on angular() has been removed. Register stylesheet
  preprocessors and registry configurators from a Vite plugin's analog.setup() hook instead:
  ctx.registerStylePreprocessor() replaces preprocessStylesheet and ctx.configureStylesheetRegistry()
  replaces configureStylesheetRegistry. @analogjs/platform no longer exports
  AngularStylePipelineContext, AngularStylePipelineOptions, AngularStylePipelinePlugin,
  StylePipelineStylesheetRegistry, defineAngularStylePipeline, or defineAngularStylePipelinePlugins.
  The experimental.stylePipeline.plugins list on analog() is unchanged.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

- **platform:** `@analogjs/vite-plugin-nitro` → `nitro/vite`

  `@analogjs/platform`'s `analog()` now bundles Nitro v3's first-party `nitro/vite` plugin instead of `@analogjs/vite-plugin-nitro`. Standalone users
  (those who used `@analogjs/vite-plugin-nitro` directly) must install `nitro` as a dev dep and add `nitro()` to their Vite plugin chain alongside `analog()`.

BEFORE:

```ts
// vite.config.ts
import analog from '@analogjs/platform';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    analog({
      /* ... */
    }),
  ],
});
```

AFTER:

```ts
// vite.config.ts
import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    analog({
      /* ... */
    }),
    angular({
      /* ... vite object */
    }),
    nitro({
      /* ... nitro object*/
    }),
  ],
});
```

- The `marked` peer dependency in `@analogjs/platform` and `@analogjs/content` has been bumped from `^15.0.x` to `^17.0.5`, skipping the v16 major entirely.

BEFORE:

- Removed the CommonJS build — marked is now ESM-only.
- Minimum Node.js version raised to Node 20.

AFTER:

- `listItem` renderer signature simplified (child tokens are pre-rendered; the renderer receives a single text string instead of structured sub-tokens).
- A new `checkbox` token is emitted for task-list items.
- Loose list text tokens now use the `paragraph` type instead of `text`, which affects custom renderers that match on token type.

* Nitro and h2 dependencies have been updated

BEFORE:

Nitro is on v2, h2 is on v1

AFTER:

Nitro is on v3, h2 is on v2

# [3.0.0-alpha.99](https://github.com/analogjs/analog/compare/v3.0.0-alpha.98...v3.0.0-alpha.99) (2026-10-19)

### Bug Fixes

- **vite-plugin-angular:** emit ctorParameters for JIT @Injectable classes ([#2653](https://github.com/analogjs/analog/issues/2653)) ([e09b08a](https://github.com/analogjs/analog/commit/e09b08a3b2a51af02a61facbbbd8955a5ba4dd28)), closes [#2616](https://github.com/analogjs/analog/issues/2616)
- **vite-plugin-angular:** keep JIT inline style payload in test ids ([#2615](https://github.com/analogjs/analog/issues/2615)) ([95f9531](https://github.com/analogjs/analog/commit/95f953121a550d4cb70037afc52f57db3751b77f))
- **vite-plugin-angular:** preserve source maps for hoisted statements ([#2654](https://github.com/analogjs/analog/issues/2654)) ([df99d9f](https://github.com/analogjs/analog/commit/df99d9fffc31ed56cce0e9d89a59d0f096bb87bd)), closes [#2517](https://github.com/analogjs/analog/issues/2517)
- **vite-plugin-angular:** resolve or reject non-literal host bindings in fast compile ([#2652](https://github.com/analogjs/analog/issues/2652)) ([c785872](https://github.com/analogjs/analog/commit/c785872e6aef1b41afca2c54bd866ac2bc06a83b)), closes [#2513](https://github.com/analogjs/analog/issues/2513)

### Features

- **storybook-angular:** forward fastCompile options to the Angular plugin ([#2651](https://github.com/analogjs/analog/issues/2651)) ([caf4b64](https://github.com/analogjs/analog/commit/caf4b64b773c4c7d7a89a2d8430602c243ead4b2)), closes [#2617](https://github.com/analogjs/analog/issues/2617)

# [3.0.0-alpha.98](https://github.com/analogjs/analog/compare/v3.0.0-alpha.97...v3.0.0-alpha.98) (2026-10-17)

### Bug Fixes

- **router:** keep createRoutes as a public export ([#2645](https://github.com/analogjs/analog/issues/2645)) ([9111f17](https://github.com/analogjs/analog/commit/9111f17458f24bf1606a980f232c802a5ceb991a))

# [3.0.0-alpha.97](https://github.com/analogjs/analog/compare/v3.0.0-alpha.96...v3.0.0-alpha.97) (2026-10-17)

### Bug Fixes

- **router:** use the configured API prefix for FormAction fallback endpoints ([#2643](https://github.com/analogjs/analog/issues/2643)) ([a3f01c4](https://github.com/analogjs/analog/commit/a3f01c457e938291fbcff1d13dd9461f8fbd1fde))

# [3.0.0-alpha.96](https://github.com/analogjs/analog/compare/v3.0.0-alpha.95...v3.0.0-alpha.96) (2026-10-17)

### Bug Fixes

- **create-analog:** accept versioned Angular templates ([#2639](https://github.com/analogjs/analog/issues/2639)) ([90bc193](https://github.com/analogjs/analog/commit/90bc193d973f03670ef47ef295719f5b298a3181))

# [3.0.0-alpha.95](https://github.com/analogjs/analog/compare/v3.0.0-alpha.94...v3.0.0-alpha.95) (2026-10-17)

### Bug Fixes

- **create-analog:** publish template-angular-v21 ([#2630](https://github.com/analogjs/analog/issues/2630)) ([287e8a7](https://github.com/analogjs/analog/commit/287e8a71f581fbc019ffdf3d8f16f50c03b120e5))

# [3.0.0-alpha.94](https://github.com/analogjs/analog/compare/v3.0.0-alpha.93...v3.0.0-alpha.94) (2026-10-15)

### Bug Fixes

- **platform:** resolve built SSR entry with a .js extension on Nitro v3 ([c2c282c](https://github.com/analogjs/analog/commit/c2c282c3699e979018d2dfb9d3680c8588a780e4))

# [3.0.0-alpha.93](https://github.com/analogjs/analog/compare/v3.0.0-alpha.92...v3.0.0-alpha.93) (2026-10-14)

### Bug Fixes

- **content:** restore docs content loading and hydration ([#2586](https://github.com/analogjs/analog/issues/2586)) ([ababebb](https://github.com/analogjs/analog/commit/ababebb3ab611a2f0417ed283ef493f43d3e52b3))
- **nx-plugin:** add root vite and vitest overrides ([#2610](https://github.com/analogjs/analog/issues/2610)) ([ba6f833](https://github.com/analogjs/analog/commit/ba6f8332f2706df844e669ebcce6661284d2b4c0))
- **platform:** isolate concurrent i18n rendering with locale workers ([#2572](https://github.com/analogjs/analog/issues/2572)) ([6deb462](https://github.com/analogjs/analog/commit/6deb462e8b209ee5169ad411dd5df8703e3e876b))
- **router:** harden experimental streaming SSR ([#2587](https://github.com/analogjs/analog/issues/2587)) ([e0a9939](https://github.com/analogjs/analog/commit/e0a993900850c712b035338994a8378a525356d4)), closes [#2531](https://github.com/analogjs/analog/issues/2531)
- **vite-plugin-angular:** defer compilation in Vitest browser mode ([#2604](https://github.com/analogjs/analog/issues/2604)) ([0dcbacc](https://github.com/analogjs/analog/commit/0dcbacc05496ded4145f87b29ef2422aefcc3c9b))
- **vite-plugin-angular:** emit optional chaining for safe navigation ([#2608](https://github.com/analogjs/analog/issues/2608)) ([fc5eefa](https://github.com/analogjs/analog/commit/fc5eefa44bdc5013018180fd7c0a147a603231a3))
- **vite-plugin-angular:** emit source-linked workspace packages ([#2544](https://github.com/analogjs/analog/issues/2544)) ([e26a1f5](https://github.com/analogjs/analog/commit/e26a1f5499f7b06a983f836fe69ed4363f04722c))
- **vite-plugin-angular:** emit unary operators by operator and position ([#2606](https://github.com/analogjs/analog/issues/2606)) ([4f3fd76](https://github.com/analogjs/analog/commit/4f3fd7659293451e91b237e4d2bbe62f2fbb3b0f))
- **vite-plugin-angular:** handle boundary conformance and deferred dependencies ([#2564](https://github.com/analogjs/analog/issues/2564)) ([3901663](https://github.com/analogjs/analog/commit/390166344a6392d2943d19e0801b9fb87adac0b4))
- **vite-plugin-angular:** lazily create JavaScript transformers ([722c16e](https://github.com/analogjs/analog/commit/722c16e8d5a0803841e06e4f4c4384bfa1d64df4)), closes [#2581](https://github.com/analogjs/analog/issues/2581)
- **vite-plugin-angular:** lazily create JavaScript transformers ([#2582](https://github.com/analogjs/analog/issues/2582)) ([4a1c52c](https://github.com/analogjs/analog/commit/4a1c52cae5d9994ddb539c4a8c8a56fe9f176de8))
- **vite-plugin-angular:** preprocess styles with the top-level resolved config ([#2557](https://github.com/analogjs/analog/issues/2557)) ([d05e143](https://github.com/analogjs/analog/commit/d05e1430fbb8515f80411c32649874741cdd4ef9))
- **vite-plugin-angular:** release compilation API program after emit in builds ([#2590](https://github.com/analogjs/analog/issues/2590)) ([14d7f4c](https://github.com/analogjs/analog/commit/14d7f4ca0202e3afe5ae14fd0811161bbfcbedbf))
- **vite-plugin-angular:** support Angular 22.2 transformer and source caches ([#2576](https://github.com/analogjs/analog/issues/2576)) ([00c2002](https://github.com/analogjs/analog/commit/00c2002b3a12e0cb7f1d5671ecb62bf68fe44c61))
- **vite-plugin-nitro:** use http namespace URIs in generated sitemap.xml ([#2605](https://github.com/analogjs/analog/issues/2605)) ([de7bd15](https://github.com/analogjs/analog/commit/de7bd15ad07c22926216b189b5be738d39270ef4))
- **vitest-angular:** use Vite 8 in setup schematic ([#2592](https://github.com/analogjs/analog/issues/2592)) ([82abd74](https://github.com/analogjs/analog/commit/82abd7453b54f6c220ac9fdcf863546c548ff49e))

### Features

- **astro-angular:** support content projection for island components ([#2560](https://github.com/analogjs/analog/issues/2560)) ([96ed98d](https://github.com/analogjs/analog/commit/96ed98db2a2b60918cf21d36ba60f5de532177e8))
- **router:** add opt-in form enhancements and validation helpers ([#2565](https://github.com/analogjs/analog/issues/2565)) ([f0cd5bb](https://github.com/analogjs/analog/commit/f0cd5bbc50bfdb5c1033117c3a8c2b804b6b1f8c))
- **router:** add opt-in type-safe routing ([#2561](https://github.com/analogjs/analog/issues/2561)) ([e0a512a](https://github.com/analogjs/analog/commit/e0a512a00e49f5d4fc3c6522382632dea61dc770))
- **router:** add TanStack Query integration ([#2552](https://github.com/analogjs/analog/issues/2552)) ([d0cfbd6](https://github.com/analogjs/analog/commit/d0cfbd6456913badea31cc86f16d84b4c04dae14))
- **router:** add typed action and API route helpers ([#2562](https://github.com/analogjs/analog/issues/2562)) ([1335448](https://github.com/analogjs/analog/commit/1335448136a656d76c8142b562c614280aeb45b5))
- **router:** add typed route data and relative navigation ([#2596](https://github.com/analogjs/analog/issues/2596)) ([92023cf](https://github.com/analogjs/analog/commit/92023cf0fdc6629beab332c51466263cebfdced8))
- **vitest-angular:** add support for Vitest 5 ([#2573](https://github.com/analogjs/analog/issues/2573)) ([a02502a](https://github.com/analogjs/analog/commit/a02502ab77a04bd5899fab0c9283e8827d414fd7))

### Performance Improvements

- **vite-plugin-angular:** batch compilation and hot update notifications ([#2594](https://github.com/analogjs/analog/issues/2594)) ([2344881](https://github.com/analogjs/analog/commit/23448814f671c4b0b2ab8b38db5613deea919672))

# [3.0.0-alpha.92](https://github.com/analogjs/analog/compare/v3.0.0-alpha.91...v3.0.0-alpha.92) (2026-10-14)

- feat(vite-plugin-nitro)!: take the Nitro config as the only argument ([23b6e55](https://github.com/analogjs/analog/commit/23b6e554c51207d6e7121df06391f8428c9b55f3))

### Bug Fixes

- **platform:** pass the nitro option as the nitro() argument in migration ([a017699](https://github.com/analogjs/analog/commit/a017699af4fa70d3eac80372d59c2f9a017bdc7d))
- **platform:** prepare Angular SSR independently of the Nitro version ([8668481](https://github.com/analogjs/analog/commit/866848144b8fc6c09739841195e5fe2674d7ce7b))
- **platform:** ship the separated plugins migration code ([4e5cc00](https://github.com/analogjs/analog/commit/4e5cc0077081e486fb842aaca36085f4318ef30b))
- **platform:** stamp server function ids after Angular compilation ([d2ac4ab](https://github.com/analogjs/analog/commit/d2ac4ab982a7b4fe3d46e29cb5921a07e74979b7))
- **router:** read the streaming opt-out from the request ([f996745](https://github.com/analogjs/analog/commit/f996745ba665bbf8f4709d069f619555ced2d41c))
- **router:** support Nitro v2 and v3 in server utilities ([883a4fc](https://github.com/analogjs/analog/commit/883a4fcb941834beee9d5f0638020fedd7db79fa))
- **router:** use the locale of a locale worker ([57dec63](https://github.com/analogjs/analog/commit/57dec63afd22b15b1219bfee12f51897b49e8c5b))
- **vite-plugin-nitro:** resolve locale worker runtime files from the build ([1b4858c](https://github.com/analogjs/analog/commit/1b4858cf6e63d7ebe608d5258722e4d46d67f147))

### Features

- **create-analog:** scaffold nitro() from @analogjs/vite-plugin-nitro ([00664de](https://github.com/analogjs/analog/commit/00664de9dc87758753d7711e13730416f78da7bc))
- **nx-plugin:** scaffold angular() and nitro() in the app generator ([6981cb2](https://github.com/analogjs/analog/commit/6981cb21346d522f2db578fa7a226286fba9201f))
- **platform:** add nitro() from @analogjs/vite-plugin-nitro in migration ([e92e9cf](https://github.com/analogjs/analog/commit/e92e9cf7f139b6536a676d0c33d1434e00041e0a))
- **platform:** support Nitro v2 and Nitro v3 ([49d46a1](https://github.com/analogjs/analog/commit/49d46a1023763f965336b07f779af0746ba17ac2))
- **platform:** support streaming SSR on Nitro v2 and v3 ([0005804](https://github.com/analogjs/analog/commit/0005804461e8bf3a5dde26ab23434677ccb11328))
- **vite-plugin-nitro:** add a migration to the single nitro() argument ([51c3572](https://github.com/analogjs/analog/commit/51c3572b4d041abae1c180688a9b6a575556625c))
- **vite-plugin-nitro:** run on Nitro v2 alongside analog() ([68cec0b](https://github.com/analogjs/analog/commit/68cec0b627a70259dd8619ad032ac983e4939e63))

### BREAKING CHANGES

- `nitro(options, nitroConfig)` is now
  `nitro({ ...nitroConfig, analog: options })`.
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01PEGnL2vLDZ7JfQYYCZKfhj

# [3.0.0-alpha.91](https://github.com/analogjs/analog/compare/v3.0.0-alpha.90...v3.0.0-alpha.91) (2026-10-07)

- feat(router)!: align alpha typed routing with beta ([04fb0e9](https://github.com/analogjs/analog/commit/04fb0e93a3276948038f08d8c318c909b37bbc5c))

### BREAKING CHANGES

- Replace experimental.typedRouter with experimental.typedRouting
  and routePath with toRoute or LinkTo. Remove the old experimental router providers
  and runtime routeTree.gen.ts imports. Include the generated routeTree.gen.d.ts
  declaration in application tsconfigs.

# [3.0.0-alpha.90](https://github.com/analogjs/analog/compare/v3.0.0-alpha.89...v3.0.0-alpha.90) (2026-09-24)

### Bug Fixes

- **platform:** skip Nitro integration during tests ([220c6bc](https://github.com/analogjs/analog/commit/220c6bcd3116f936b72d7584ad1b853879c5a699))

# [3.0.0-alpha.89](https://github.com/analogjs/analog/compare/v3.0.0-alpha.88...v3.0.0-alpha.89) (2026-09-24)

### Bug Fixes

- **content:** escape html in the marked code renderer ([7c6febf](https://github.com/analogjs/analog/commit/7c6febf13456e488f5be0e2647fbb1446e7d75d4))
- **content:** escape mermaid output and add sha-256 digest tests ([0688cb0](https://github.com/analogjs/analog/commit/0688cb0ba622a8594f1294acc66cfa728a794fbe))
- **content:** resolve fragment-only anchor hrefs against the current document, not <base href> ([#2501](https://github.com/analogjs/analog/issues/2501)) ([83d299a](https://github.com/analogjs/analog/commit/83d299a4c111546ecc9ac658bf7269124e207215))
- **router:** guard import.meta.env access in streaming SSR renderer ([#2495](https://github.com/analogjs/analog/issues/2495)) ([b18f2be](https://github.com/analogjs/analog/commit/b18f2be3a835ac06d57e074a2c2bb48f1e41d7f6))
- **router:** serialize cache-key fields unambiguously ([5509aeb](https://github.com/analogjs/analog/commit/5509aeb5847ce40210c98e7b51a0e7061cd7e580))
- **router:** use SHA-256 for TransferState cache keys ([76f54a6](https://github.com/analogjs/analog/commit/76f54a6fe56813dac024a00034249aff1656b950))
- **vite-plugin-angular:** fix hmr plus :host styles in .scss issue ([#2493](https://github.com/analogjs/analog/issues/2493)) ([a0e2115](https://github.com/analogjs/analog/commit/a0e21150a3fa20c2c177335d2385260331369621))
- **vite-plugin-angular:** preserve source maps across TypeScript transforms ([#2506](https://github.com/analogjs/analog/issues/2506)) ([cad322b](https://github.com/analogjs/analog/commit/cad322b2dff5af4d6c7a2b095ee36bcfca5840e2))
- **vite-plugin-angular:** return worker path unchanged from processWebWorker ([#2488](https://github.com/analogjs/analog/issues/2488)) ([2851c69](https://github.com/analogjs/analog/commit/2851c698d8204735568330211ae6b81e833bc9d5))
- **vite-plugin-angular:** support Angular 22.2 transformer and source caches ([#2576](https://github.com/analogjs/analog/issues/2576)) ([cfd19bb](https://github.com/analogjs/analog/commit/cfd19bb74b70b4968fe20e1c14e8937349f1660c))
- **vite-plugin-angular:** use null for default providedIn setting for Injectable ([#2515](https://github.com/analogjs/analog/issues/2515)) ([c555ba6](https://github.com/analogjs/analog/commit/c555ba67efdb8f876f3b99c63e07326389e417bd))
- **vite-plugin-nitro:** exclude load-only server-function hosts ([#2543](https://github.com/analogjs/analog/issues/2543)) ([68d67c5](https://github.com/analogjs/analog/commit/68d67c51171a88d7f87a0ae09e2bfdf317147f49))
- **vitest-angular:** support Vitest 5 peer dependency ([d1cdf92](https://github.com/analogjs/analog/commit/d1cdf929e8627320f00c3e63dfce78c9521a051e))

# [3.0.0-alpha.88](https://github.com/analogjs/analog/compare/v3.0.0-alpha.87...v3.0.0-alpha.88) (2026-09-24)

### Bug Fixes

- **platform:** await SSR dependency optimizer readiness in dev ([#2580](https://github.com/analogjs/analog/issues/2580)) ([7eb5d7e](https://github.com/analogjs/analog/commit/7eb5d7e88150ba9d0f70e821212ff1392de3ef20))
- **vite-plugin-angular:** restore alpha dependency linker configuration ([#2579](https://github.com/analogjs/analog/issues/2579)) ([55f189d](https://github.com/analogjs/analog/commit/55f189d4ca154fb370b174a04a7758267b6d12d0))

# [3.0.0-alpha.87](https://github.com/analogjs/analog/compare/v3.0.0-alpha.86...v3.0.0-alpha.87) (2026-09-10)

### Features

- **vite-plugin-angular:** export experimental Angular compilation plugin ([#2559](https://github.com/analogjs/analog/issues/2559)) ([d66bac9](https://github.com/analogjs/analog/commit/d66bac923de15cd7dd394ade18ca4df57a36892b))

# [3.0.0-alpha.86](https://github.com/analogjs/analog/compare/v3.0.0-alpha.85...v3.0.0-alpha.86) (2026-09-04)

### Bug Fixes

- **platform:** load the Babel release bundled with the Angular compiler for the SSR linker ([d0ccbaa](https://github.com/analogjs/analog/commit/d0ccbaa87148a11bcff52e2b92f893fd58526eab))

# [3.0.0-alpha.85](https://github.com/analogjs/analog/compare/v3.0.0-alpha.84...v3.0.0-alpha.85) (2026-09-04)

### Bug Fixes

- **create-analog:** scaffold vite-tsconfig-paths 6.1.1 and nitro 3.0.260903-beta ([99d992c](https://github.com/analogjs/analog/commit/99d992c98dea4e0d305eb2c4522b607f9d6b170c))

# [3.0.0-alpha.84](https://github.com/analogjs/analog/compare/v3.0.0-alpha.83...v3.0.0-alpha.84) (2026-09-03)

### Bug Fixes

- **platform:** keep the virtual SSR renderer prerendering on nitro 3.0.260903-beta ([6c69681](https://github.com/analogjs/analog/commit/6c696811656514f0199d6348fce2f0591fd898f9))
- **router:** import the $Fetch type from ofetch ([68653ae](https://github.com/analogjs/analog/commit/68653ae4b0e21eb23ea5d0cbf281e3bf4d4a6302))
- **vite-plugin-nitro:** align with nitro 3.0.260903-beta ([09847cb](https://github.com/analogjs/analog/commit/09847cb3a4e1f2403c6228d7b200f65e1948861d))

# [3.0.0-alpha.83](https://github.com/analogjs/analog/compare/v3.0.0-alpha.82...v3.0.0-alpha.83) (2026-09-03)

### Bug Fixes

- **platform:** set ngServerMode before the SSR entry evaluates ([07404f4](https://github.com/analogjs/analog/commit/07404f42f96d2a444d9a86eed1bebbe9071f741b))
- **vite-plugin-angular:** define ngServerMode for server environments ([813dad4](https://github.com/analogjs/analog/commit/813dad46ee3765f6d32257226fcd721a0e75767e))

# [3.0.0-alpha.82](https://github.com/analogjs/analog/compare/v3.0.0-alpha.81...v3.0.0-alpha.82) (2026-09-03)

### Features

- **content:** remove the content devtools entry point ([d09ddd7](https://github.com/analogjs/analog/commit/d09ddd7be824821c939b9a957090515e50d05540))

### BREAKING CHANGES

- **content:** The experimental @analogjs/content/devtools entry point is removed, along with
  contentDevToolsPlugin, DevToolsContentRenderer, DEVTOOLS_INNER_RENDERER, and withContentDevTools.
  Provide your content renderer directly.

BEFORE:

import { withContentDevTools } from '@analogjs/content/devtools';

provideContent(withContentDevTools(MarkdownContentRenderer));

AFTER:

import { withMarkdownRenderer } from '@analogjs/content';

provideContent(withMarkdownRenderer());

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

# [3.0.0-alpha.81](https://github.com/analogjs/analog/compare/v3.0.0-alpha.80...v3.0.0-alpha.81) (2026-09-03)

### Features

- **platform:** register the content transform filter through analog.setup ([c174d99](https://github.com/analogjs/analog/commit/c174d99e64a3e4bdbf5d3591082093f5e4b21559))

# [3.0.0-alpha.80](https://github.com/analogjs/analog/compare/v3.0.0-alpha.79...v3.0.0-alpha.80) (2026-09-03)

### Features

- **vite-plugin-angular:** remove the additionalContentDirs and advanced.tsTransformers options ([357e922](https://github.com/analogjs/analog/commit/357e9221cf84d81cb243faad9261df13d0107963))

### BREAKING CHANGES

- **vite-plugin-angular:** angular() no longer accepts additionalContentDirs or advanced.tsTransformers. Neither option had
  any effect: additionalContentDirs was normalized but never read, and the custom TypeScript
  transformers were never handed to the compiler on any compilation path. Content directories
  belong to analog(); drop the other option.

BEFORE:

angular({
additionalContentDirs: ['/libs/shared/content'],
advanced: { tsTransformers: { before: [myTransformer] } },
});

AFTER:

analog({ additionalContentDirs: ['/libs/shared/content'] });
angular();

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

# [3.0.0-alpha.79](https://github.com/analogjs/analog/compare/v3.0.0-alpha.78...v3.0.0-alpha.79) (2026-09-03)

- feat(platform)!: register library page globs with Angular through analog.setup ([88ee690](https://github.com/analogjs/analog/commit/88ee690742a3d66adcd65ae6ffcc71ea2f5a9452))

### BREAKING CHANGES

- pageGlobs() is no longer exported from @analogjs/platform. Apps no longer need to mirror
  additionalPagesDirs into angular({ include }); the platform registers the library page globs with
  Angular itself.

BEFORE:

import analog, { discoverLibraryRoutes, pageGlobs } from '@analogjs/platform';

const libs = discoverLibraryRoutes(workspaceRoot);

plugins: [
analog({ additionalPagesDirs: libs.additionalPagesDirs }),
angular({ include: pageGlobs(libs.additionalPagesDirs) }),
];

AFTER:

import analog, { discoverLibraryRoutes } from '@analogjs/platform';

const libs = discoverLibraryRoutes(workspaceRoot);

plugins: [analog({ additionalPagesDirs: libs.additionalPagesDirs }), angular()];

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

# [3.0.0-alpha.78](https://github.com/analogjs/analog/compare/v3.0.0-alpha.77...v3.0.0-alpha.78) (2026-09-03)

### Features

- **astro-angular:** add a transformFilter option registered through analog.setup ([a93e671](https://github.com/analogjs/analog/commit/a93e6715367f9fcdaf5409a46cf7a0e3eea12b03))

# [3.0.0-alpha.77](https://github.com/analogjs/analog/compare/v3.0.0-alpha.76...v3.0.0-alpha.77) (2026-09-03)

- feat(platform)!: remove the style preprocessor module and tailwindPreprocessor ([2f07506](https://github.com/analogjs/analog/commit/2f075063b44851871ef2431d2b280343a45eb8d7))

### BREAKING CHANGES

- @analogjs/platform no longer exports tailwindPreprocessor, TailwindPreprocessorMode,
  TailwindPreprocessorOptions, StylePreprocessor, StylesheetDependency, StylesheetDiagnostic,
  StylesheetTransformContext, StylesheetTransformResult, composeStylePreprocessors,
  normalizeStylesheetDependencies, or normalizeStylesheetTransformResult, and the
  @analogjs/platform/style-preprocessor subpath export is removed. Import the stylesheet types from
  @analogjs/vite-plugin-angular and inject Tailwind @reference directives from a Vite plugin's
  analog.setup() hook.

BEFORE:

import { tailwindPreprocessor } from '@analogjs/platform';
import type { StylePreprocessor } from '@analogjs/platform/style-preprocessor';

const preprocess: StylePreprocessor = tailwindPreprocessor({
tailwindRootCss: resolve(\_\_dirname, 'src/styles.css'),
});

AFTER:

import type { AnalogIntegrationPlugin } from '@analogjs/vite-plugin-angular';

const tailwind: AnalogIntegrationPlugin = {
name: 'angular-tailwind',
analog: {
setup(ctx) {
ctx.registerStylePreprocessor((code) =>
code.includes('@apply') ? `@reference "${root}";\n${code}` : code,
);
ctx.externalizeComponentStyles();
},
},
};

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

# [3.0.0-alpha.76](https://github.com/analogjs/analog/compare/v3.0.0-alpha.75...v3.0.0-alpha.76) (2026-09-03)

### Features

- **vite-plugin-angular:** move transform filtering and the external registry to analog.setup ([c633a66](https://github.com/analogjs/analog/commit/c633a6605ab71e871211a0f7d92394dfed78128e))

### BREAKING CHANGES

- **vite-plugin-angular:** The transformFilter and stylePreprocessor options on angular() have been removed,
  and the fast compiler no longer reads globalThis.**ANALOG_EXTERNAL_REGISTRY**. Register these from a
  Vite plugin's analog.setup() hook instead: ctx.registerTransformFilter() replaces transformFilter,
  ctx.registerStylePreprocessor() replaces stylePreprocessor, and ctx.registerComponentRegistry()
  replaces the global registry. The @analogjs/astro-angular vite.transformFilter passthrough is gone
  with it.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

# [3.0.0-alpha.75](https://github.com/analogjs/analog/compare/v3.0.0-alpha.74...v3.0.0-alpha.75) (2026-09-03)

### Features

- **platform:** drop the experimental.stylePipeline option ([6150440](https://github.com/analogjs/analog/commit/6150440e71c35f7e5189732f0d978ad64420f45d))

### BREAKING CHANGES

- **platform:** The experimental.stylePipeline option on analog() has been removed. Add community
  style-pipeline plugins to the Vite plugins array directly. @analogjs/platform no longer exports
  StylePipelineContext, StylePipelineOptions, StylePipelinePluginEntry, StylePipelinePluginFactory,
  defineStylePipeline, defineStylePipelinePlugins, or resolveStylePipelinePlugins, and the
  @analogjs/platform/style-pipeline subpath export is gone.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

# [3.0.0-alpha.74](https://github.com/analogjs/analog/compare/v3.0.0-alpha.73...v3.0.0-alpha.74) (2026-09-03)

### Features

- **vite-plugin-angular:** fold the style pipeline into the analog.setup integration ([b55d4cf](https://github.com/analogjs/analog/commit/b55d4cfb4b762a9582cd9d0ec38d2375cc49fbea))

### BREAKING CHANGES

- **vite-plugin-angular:** The stylePipeline option on angular() has been removed. Register stylesheet
  preprocessors and registry configurators from a Vite plugin's analog.setup() hook instead:
  ctx.registerStylePreprocessor() replaces preprocessStylesheet and ctx.configureStylesheetRegistry()
  replaces configureStylesheetRegistry. @analogjs/platform no longer exports
  AngularStylePipelineContext, AngularStylePipelineOptions, AngularStylePipelinePlugin,
  StylePipelineStylesheetRegistry, defineAngularStylePipeline, or defineAngularStylePipelinePlugins.
  The experimental.stylePipeline.plugins list on analog() is unchanged.

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Q2H1NsaoyHzPzWoLmP42hq

# [3.0.0-alpha.73](https://github.com/analogjs/analog/compare/v3.0.0-alpha.72...v3.0.0-alpha.73) (2026-09-02)

### Bug Fixes

- **vite-plugin-angular:** fix the Angular Compilation API dev path ([#2504](https://github.com/analogjs/analog/issues/2504)) ([2f875b5](https://github.com/analogjs/analog/commit/2f875b5f5ed932b231b977fc90dd98579f1cce7e))

# [3.0.0-alpha.72](https://github.com/analogjs/analog/compare/v3.0.0-alpha.71...v3.0.0-alpha.72) (2026-09-02)

### Features

- **vite-plugin-angular:** add externalizeComponentStyles to the analog.setup context ([740d351](https://github.com/analogjs/analog/commit/740d351d35687bed7a74c6f820f7a7de91a385a1))

# [3.0.0-alpha.71](https://github.com/analogjs/analog/compare/v3.0.0-alpha.70...v3.0.0-alpha.71) (2026-09-02)

### Features

- **vite-plugin-angular:** add analog.setup interop hook for Vite plugins ([8b9efb8](https://github.com/analogjs/analog/commit/8b9efb85220d88b4d30293bc8e3740cf20274531))

# [3.0.0-alpha.70](https://github.com/analogjs/analog/compare/v3.0.0-alpha.69...v3.0.0-alpha.70) (2026-08-14)

### Bug Fixes

- **vite-plugin-nitro:** emit the server-fn-id export as a build entry ([d7dc36a](https://github.com/analogjs/analog/commit/d7dc36a4e4163a0f3b0c70c5969beb0d72024659))

# [3.0.0-alpha.69](https://github.com/analogjs/analog/compare/v3.0.0-alpha.68...v3.0.0-alpha.69) (2026-08-13)

### Bug Fixes

- **platform:** make the server-fn transforms self-contained ([78c3bb5](https://github.com/analogjs/analog/commit/78c3bb56eec4fec881ec7e707ee11612bf84fc16))

# [3.0.0-alpha.68](https://github.com/analogjs/analog/compare/v3.0.0-alpha.67...v3.0.0-alpha.68) (2026-08-13)

### Bug Fixes

- **platform:** declare vite-plugin-nitro as a build prerequisite ([de59629](https://github.com/analogjs/analog/commit/de5962948da42ab330721413ab725eb344417568))

# [3.0.0-alpha.67](https://github.com/analogjs/analog/compare/v3.0.0-alpha.66...v3.0.0-alpha.67) (2026-08-13)

### Bug Fixes

- **platform:** build the client environment and render around its output ([1fa842f](https://github.com/analogjs/analog/commit/1fa842f29279d2bd218c4a0d753a343fa84de274))

### Reverts

- **platform:** stop preferring the built shell as the SSR template ([ae4b279](https://github.com/analogjs/analog/commit/ae4b279d9be1d52373714d0c34602cd45d87bd84))

# [3.0.0-alpha.66](https://github.com/analogjs/analog/compare/v3.0.0-alpha.65...v3.0.0-alpha.66) (2026-08-13)

### Bug Fixes

- **platform:** prerender the root route again ([14dbb1e](https://github.com/analogjs/analog/commit/14dbb1eeb2b66543edd2b25e8b996c5a6090a5bc))
- **router:** strip route groups from every page endpoint segment ([9d69dea](https://github.com/analogjs/analog/commit/9d69dead865b2632435a674ece99a61e476c0b11))
- **vite-plugin-angular:** keep optional chaining when emitting expressions ([ff4cdea](https://github.com/analogjs/analog/commit/ff4cdeaf66480916e96123ec7112c00fe42ba896))

### Reverts

- Revert "refactor: take the analog-app demo from the 2.x branch" ([e2bb5e0](https://github.com/analogjs/analog/commit/e2bb5e0b7668c08c083aae5bd0fbc2e48f5fbac2))

# [3.0.0-alpha.65](https://github.com/analogjs/analog/compare/v3.0.0-alpha.64...v3.0.0-alpha.65) (2026-08-13)

## [2.7.4](https://github.com/analogjs/analog/compare/v2.7.3...v2.7.4) (2026-09-24)

### Bug Fixes

- **vitest-angular:** support Vitest 5 peer dependency ([d1cdf92](https://github.com/analogjs/analog/commit/d1cdf929e8627320f00c3e63dfce78c9521a051e))

## [2.7.3](https://github.com/analogjs/analog/compare/v2.7.2...v2.7.3) (2026-09-24)

### Bug Fixes

- **vite-plugin-angular:** support Angular 22.2 transformer and source caches ([#2576](https://github.com/analogjs/analog/issues/2576)) ([cfd19bb](https://github.com/analogjs/analog/commit/cfd19bb74b70b4968fe20e1c14e8937349f1660c))

## [2.7.2](https://github.com/analogjs/analog/compare/v2.7.1...v2.7.2) (2026-09-08)

### Bug Fixes

- **content:** resolve fragment-only anchor hrefs against the current document, not <base href> ([#2501](https://github.com/analogjs/analog/issues/2501)) ([83d299a](https://github.com/analogjs/analog/commit/83d299a4c111546ecc9ac658bf7269124e207215))
- **vite-plugin-angular:** preserve source maps across TypeScript transforms ([#2506](https://github.com/analogjs/analog/issues/2506)) ([cad322b](https://github.com/analogjs/analog/commit/cad322b2dff5af4d6c7a2b095ee36bcfca5840e2))
- **vite-plugin-angular:** use null for default providedIn setting for Injectable ([#2515](https://github.com/analogjs/analog/issues/2515)) ([c555ba6](https://github.com/analogjs/analog/commit/c555ba67efdb8f876f3b99c63e07326389e417bd))
- **vite-plugin-nitro:** exclude load-only server-function hosts ([#2543](https://github.com/analogjs/analog/issues/2543)) ([68d67c5](https://github.com/analogjs/analog/commit/68d67c51171a88d7f87a0ae09e2bfdf317147f49))

## [2.7.2-beta.4](https://github.com/analogjs/analog/compare/v2.7.2-beta.3...v2.7.2-beta.4) (2026-09-07)

### Bug Fixes

- **vite-plugin-nitro:** exclude load-only server-function hosts ([#2543](https://github.com/analogjs/analog/issues/2543)) ([68d67c5](https://github.com/analogjs/analog/commit/68d67c51171a88d7f87a0ae09e2bfdf317147f49))

## [2.7.2-beta.3](https://github.com/analogjs/analog/compare/v2.7.2-beta.2...v2.7.2-beta.3) (2026-09-07)

### Bug Fixes

- **vite-plugin-angular:** preserve source maps across TypeScript transforms ([#2506](https://github.com/analogjs/analog/issues/2506)) ([cad322b](https://github.com/analogjs/analog/commit/cad322b2dff5af4d6c7a2b095ee36bcfca5840e2))

## [2.7.2-beta.2](https://github.com/analogjs/analog/compare/v2.7.2-beta.1...v2.7.2-beta.2) (2026-09-06)

### Bug Fixes

- **vite-plugin-angular:** use null for default providedIn setting for Injectable ([#2515](https://github.com/analogjs/analog/issues/2515)) ([c555ba6](https://github.com/analogjs/analog/commit/c555ba67efdb8f876f3b99c63e07326389e417bd))

## [2.7.2-beta.1](https://github.com/analogjs/analog/compare/v2.7.1...v2.7.2-beta.1) (2026-08-31)

### Bug Fixes

- **content:** resolve fragment-only anchor hrefs against the current document, not <base href> ([#2501](https://github.com/analogjs/analog/issues/2501)) ([83d299a](https://github.com/analogjs/analog/commit/83d299a4c111546ecc9ac658bf7269124e207215))

## [2.7.1](https://github.com/analogjs/analog/compare/v2.7.0...v2.7.1) (2026-08-26)

### Bug Fixes

- **content:** escape html in the marked code renderer ([7c6febf](https://github.com/analogjs/analog/commit/7c6febf13456e488f5be0e2647fbb1446e7d75d4))
- **content:** escape mermaid output and add sha-256 digest tests ([0688cb0](https://github.com/analogjs/analog/commit/0688cb0ba622a8594f1294acc66cfa728a794fbe))
- **router:** guard import.meta.env access in streaming SSR renderer ([#2495](https://github.com/analogjs/analog/issues/2495)) ([b18f2be](https://github.com/analogjs/analog/commit/b18f2be3a835ac06d57e074a2c2bb48f1e41d7f6))
- **router:** serialize cache-key fields unambiguously ([5509aeb](https://github.com/analogjs/analog/commit/5509aeb5847ce40210c98e7b51a0e7061cd7e580))
- **router:** use SHA-256 for TransferState cache keys ([76f54a6](https://github.com/analogjs/analog/commit/76f54a6fe56813dac024a00034249aff1656b950))
- **vite-plugin-angular:** fix hmr plus :host styles in .scss issue ([#2493](https://github.com/analogjs/analog/issues/2493)) ([a0e2115](https://github.com/analogjs/analog/commit/a0e21150a3fa20c2c177335d2385260331369621))
- **vite-plugin-angular:** return worker path unchanged from processWebWorker ([#2488](https://github.com/analogjs/analog/issues/2488)) ([2851c69](https://github.com/analogjs/analog/commit/2851c698d8204735568330211ae6b81e833bc9d5))

## [2.7.1-beta.3](https://github.com/analogjs/analog/compare/v2.7.1-beta.2...v2.7.1-beta.3) (2026-08-23)

### Bug Fixes

- **router:** guard import.meta.env access in streaming SSR renderer ([#2495](https://github.com/analogjs/analog/issues/2495)) ([b18f2be](https://github.com/analogjs/analog/commit/b18f2be3a835ac06d57e074a2c2bb48f1e41d7f6))
- **vite-plugin-angular:** fix hmr plus :host styles in .scss issue ([#2493](https://github.com/analogjs/analog/issues/2493)) ([a0e2115](https://github.com/analogjs/analog/commit/a0e21150a3fa20c2c177335d2385260331369621))

## [2.7.1-beta.2](https://github.com/analogjs/analog/compare/v2.7.1-beta.1...v2.7.1-beta.2) (2026-08-18)

### Bug Fixes

- **vite-plugin-angular:** return worker path unchanged from processWebWorker ([#2488](https://github.com/analogjs/analog/issues/2488)) ([2851c69](https://github.com/analogjs/analog/commit/2851c698d8204735568330211ae6b81e833bc9d5))

## [2.7.1-beta.1](https://github.com/analogjs/analog/compare/v2.7.0...v2.7.1-beta.1) (2026-08-17)

### Bug Fixes

- **content:** escape html in the marked code renderer ([7c6febf](https://github.com/analogjs/analog/commit/7c6febf13456e488f5be0e2647fbb1446e7d75d4))
- **content:** escape mermaid output and add sha-256 digest tests ([0688cb0](https://github.com/analogjs/analog/commit/0688cb0ba622a8594f1294acc66cfa728a794fbe))
- **router:** serialize cache-key fields unambiguously ([5509aeb](https://github.com/analogjs/analog/commit/5509aeb5847ce40210c98e7b51a0e7061cd7e580))
- **router:** use SHA-256 for TransferState cache keys ([76f54a6](https://github.com/analogjs/analog/commit/76f54a6fe56813dac024a00034249aff1656b950))

# [2.7.0](https://github.com/analogjs/analog/compare/v2.6.4...v2.7.0) (2026-08-12)

### Bug Fixes

- **astro-angular:** keep Angular server deps out of the optimizer per environment ([#2439](https://github.com/analogjs/analog/issues/2439)) ([cde7fc9](https://github.com/analogjs/analog/commit/cde7fc939aea8159203199651b3d251d3a9ed47e))
- **astro-angular:** restore the server optimizeDeps entry lists ([3c2cdae](https://github.com/analogjs/analog/commit/3c2cdaed9a4cbe0409f801789b5c77565c664aa2))
- declare the workspace packages docs-analog imports ([7d2f649](https://github.com/analogjs/analog/commit/7d2f6494bbc9bf737e0b21316086d4f8abb68bdc))
- declare the workspace packages streaming-app imports ([91b94a9](https://github.com/analogjs/analog/commit/91b94a9b39e38ff1f4f490e79d877d7a07269162))
- **nx-plugin:** seed agent context at the workspace root in the preset ([380fcef](https://github.com/analogjs/analog/commit/380fcefefe91a8b26f4d706e1a5b3bf855684663))
- **platform:** pre-bundle Angular's secondary entry points for SSR ([387d86c](https://github.com/analogjs/analog/commit/387d86c85c56c0f54911b05056aee07f21ba7796))
- **platform:** repair nitro wiring and complete the streaming route rule ([8e3d8db](https://github.com/analogjs/analog/commit/8e3d8dbf0a5b525ca5e5ea7b1fd0db9193b0e4b5))
- **platform:** run the Nitro dev environment in process ([de516a6](https://github.com/analogjs/analog/commit/de516a6b3d5c63862f33d5533c34d0ac98c71af8))
- **router:** export the i18n entry point ([f5b1174](https://github.com/analogjs/analog/commit/f5b117432269f9e0e35a91800c812f0b915695e8))
- **router:** forward query params to server load requests during SSR ([#2480](https://github.com/analogjs/analog/issues/2480)) ([ec4e872](https://github.com/analogjs/analog/commit/ec4e8723ca077c3bdaaedb643b88f6aabdbf46f6)), closes [#2479](https://github.com/analogjs/analog/issues/2479)
- **router:** include query params in the prerender transfer state cache key ([c692635](https://github.com/analogjs/analog/commit/c6926354655bf03a1b316e3dc6d832bc58929032))
- **router:** keep Node builtins external in the server bundle ([eeeaaf6](https://github.com/analogjs/analog/commit/eeeaaf69cf2f9f1cedae25734878b838ea977629))
- **router:** repair server functions after the main merge ([a0c3235](https://github.com/analogjs/analog/commit/a0c323543ea4d63233154398641c02ee45391192))
- **vite-plugin-angular:** await initial compilation in transform ([#2474](https://github.com/analogjs/analog/issues/2474)) ([30e0293](https://github.com/analogjs/analog/commit/30e02931d03d58e953eab64f9876b3101403bc91))
- **vite-plugin-angular:** clear mapRoot/sourceRoot in Compilation API path (TS5069) ([#2451](https://github.com/analogjs/analog/issues/2451)) ([bd0007b](https://github.com/analogjs/analog/commit/bd0007bcc47fd80f8aa605684799b2969d809092)), closes [#2449](https://github.com/analogjs/analog/issues/2449)
- **vite-plugin-angular:** construct the JavaScript transformer again ([d342474](https://github.com/analogjs/analog/commit/d34247458169a77869cfd47d751c9862086b3c74))
- **vite-plugin-angular:** fall back to workspaceRoot when resolving tsconfig ([#2471](https://github.com/analogjs/analog/issues/2471)) ([7d073e3](https://github.com/analogjs/analog/commit/7d073e3fc39969f70b0bba9422bdae76ac58d4b6))
- **vite-plugin-angular:** give explicit build mode precedence over NODE_ENV ([#2475](https://github.com/analogjs/analog/issues/2475)) ([4daf0ce](https://github.com/analogjs/analog/commit/4daf0ce6207d929293a9e285971ddb48398d5238))
- **vite-plugin-angular:** hash JIT inline style virtual module ids ([#2470](https://github.com/analogjs/analog/issues/2470)) ([dc2216e](https://github.com/analogjs/analog/commit/dc2216e686f104547e4b8cb467be2d2a4d957003)), closes [#2459](https://github.com/analogjs/analog/issues/2459)
- **vite-plugin-angular:** link Angular packages for Astro + Cloudflare (`workerd`) builds ([#2443](https://github.com/analogjs/analog/issues/2443)) ([89f4400](https://github.com/analogjs/analog/commit/89f4400b5a8c33a1c17d320de2c08819f06cad00)), closes [#2438](https://github.com/analogjs/analog/issues/2438)
- **vite-plugin-angular:** preserve vendor sourcemaps when build.sourcemap is enabled ([#2477](https://github.com/analogjs/analog/issues/2477)) ([0e31e9d](https://github.com/analogjs/analog/commit/0e31e9d39856c585c5d12018682d80e33d950aff))
- **vite-plugin-angular:** replace ts-morph with oxc-parser in component resolvers ([#2456](https://github.com/analogjs/analog/issues/2456)) ([f93c4cc](https://github.com/analogjs/analog/commit/f93c4cc7634d3f5c75b75122a2b5ce19914f359f)), closes [#2455](https://github.com/analogjs/analog/issues/2455)
- **vite-plugin-angular:** restore imports and declarations lost in the main merge ([46d1968](https://github.com/analogjs/analog/commit/46d1968d37420fe000fe9aec0e37d2abe867c9da))
- **vite-plugin-angular:** serve AOT output for oxc-lowered components on rolldown ([#2452](https://github.com/analogjs/analog/issues/2452)) ([884ce60](https://github.com/analogjs/analog/commit/884ce60df1c548b8fc3eb6a3803297ff712f4200)), closes [#2450](https://github.com/analogjs/analog/issues/2450)
- **vite-plugin-nitro:** restore server function exports and lost imports ([a2d883b](https://github.com/analogjs/analog/commit/a2d883bd2706ea01f207a43529c7238690ca08d2))
- **vitest-angular:** repair the test setup entry points after the main merge ([a605658](https://github.com/analogjs/analog/commit/a60565813ad68d3662d4d495be18afeafc0ae7dd))
- **vitest-angular:** skip zone patching when setup re-executes in a reused worker ([#2484](https://github.com/analogjs/analog/issues/2484)) ([a8cdc2e](https://github.com/analogjs/analog/commit/a8cdc2e38de92b0ba4cc77cba2dcad7fdbacb2f6))

### Features

- **docs:** add Open Graph image and social card metadata ([452739f](https://github.com/analogjs/analog/commit/452739f6708085b487110565f1238206fb287977))
- **nx-plugin:** emit AGENTS.md and CLAUDE.md from the app generator ([#2465](https://github.com/analogjs/analog/issues/2465)) ([28ca452](https://github.com/analogjs/analog/commit/28ca4520dff30ce1b49e6df511fffb4c16114279))
- **platform:** ship an Agent Plugins v1.0.0 conformant plugin ([#2466](https://github.com/analogjs/analog/issues/2466)) ([ba7dd54](https://github.com/analogjs/analog/commit/ba7dd54dd2f0083ef3ceee3897ebf1de515c170c))
- **router:** add support for Server Functions ([#2433](https://github.com/analogjs/analog/issues/2433)) ([d567090](https://github.com/analogjs/analog/commit/d567090e595d2811fe96728b2457b328da217f33)), closes [#2422](https://github.com/analogjs/analog/issues/2422)
- **router:** add support for Streaming SSR ([#2419](https://github.com/analogjs/analog/issues/2419)) ([572becd](https://github.com/analogjs/analog/commit/572becd419a24cce505f8597c15af753e4871046))
- ship agent context for create-analog and the Nx preset ([#2448](https://github.com/analogjs/analog/issues/2448)) ([b2a0b81](https://github.com/analogjs/analog/commit/b2a0b81623117f6160960a9a93acb72a551a3c45))
- **vitest-angular:** add errorOnUnknownElements/errorOnUnknownProperties to setupTestBed ([#2481](https://github.com/analogjs/analog/issues/2481)) ([d22c1b7](https://github.com/analogjs/analog/commit/d22c1b74d91844eea3104cfebb04c2a617580dd1))

# [3.0.0-alpha.64](https://github.com/analogjs/analog/compare/v3.0.0-alpha.63...v3.0.0-alpha.64) (2026-07-23)

### Bug Fixes

- **nx-plugin:** ensure @nx/eslint is installed when applying the preset ([#2424](https://github.com/analogjs/analog/issues/2424)) ([2a9ab32](https://github.com/analogjs/analog/commit/2a9ab3286068b85478b29c4e0be81788913ca30e))
- **vite-plugin-angular:** ensure compatibility with NodeNext resolution ([#2434](https://github.com/analogjs/analog/issues/2434)) ([50126d4](https://github.com/analogjs/analog/commit/50126d424f9b52415a6c938b6bf83b5c2e59c865))
- **vite-plugin-angular:** skip vmThreads pool default in browser mode ([#2423](https://github.com/analogjs/analog/issues/2423)) ([9cb7dc1](https://github.com/analogjs/analog/commit/9cb7dc1fd97facf531870c1d73458ea2ee1d9f2c)), closes [#2222](https://github.com/analogjs/analog/issues/2222)
- **vite-plugin-nitro:** enforce path boundary in generated API middleware ([#2428](https://github.com/analogjs/analog/issues/2428)) ([0960098](https://github.com/analogjs/analog/commit/0960098e4eab22b73f77e6b5ee3ca071f02439b1))

# [3.0.0-alpha.63](https://github.com/analogjs/analog/compare/v3.0.0-alpha.62...v3.0.0-alpha.63) (2026-07-22)

### Bug Fixes

- **vite-plugin-nitro:** enforce path boundary in generated API middleware ([3a4f218](https://github.com/analogjs/analog/commit/3a4f218ce59dc658560926889e9eb44fb403846a))

# [3.0.0-alpha.62](https://github.com/analogjs/analog/compare/v3.0.0-alpha.61...v3.0.0-alpha.62) (2026-07-19)

### Bug Fixes

- **platform:** remove Rolldown replacePlugin from SSR build patch ([#2427](https://github.com/analogjs/analog/issues/2427)) ([1342874](https://github.com/analogjs/analog/commit/13428740fba30e8f55bc784c3611c4c936e6507f))

# [3.0.0-alpha.61](https://github.com/analogjs/analog/compare/v3.0.0-alpha.60...v3.0.0-alpha.61) (2026-07-08)

### Bug Fixes

- **platform:** keep library routes opt-in ([#2421](https://github.com/analogjs/analog/issues/2421)) ([48b69ab](https://github.com/analogjs/analog/commit/48b69ab056f176fa1d90ea1576762001b9f4b704))

# [3.0.0-alpha.60](https://github.com/analogjs/analog/compare/v3.0.0-alpha.59...v3.0.0-alpha.60) (2026-07-08)

### Bug Fixes

- **create-analog:** update Node.js compat with Angular v22 and @angular/animations deprecation ([#2375](https://github.com/analogjs/analog/issues/2375)) ([9282770](https://github.com/analogjs/analog/commit/928277029217ac9a8b0a790a56ad42248943cfc2))
- support and migrate to Nx 23 ([#2393](https://github.com/analogjs/analog/issues/2393)) ([b4e9140](https://github.com/analogjs/analog/commit/b4e9140706baef2fb1507974534f3e85a92463c4))
- **vite-plugin-angular:** @Service detection and external styleUrl preprocessing in fastCompile ([#2383](https://github.com/analogjs/analog/issues/2383)) ([bb789c1](https://github.com/analogjs/analog/commit/bb789c19dc394735d2f849b11b19be47a0086b9c))
- **vite-plugin-angular:** be more selective with potential angular code detection ([#2394](https://github.com/analogjs/analog/issues/2394)) ([f257d10](https://github.com/analogjs/analog/commit/f257d10023de32b5fa0a86d42cbd0a23a73207bb))
- **vite-plugin-angular:** cover legacy compliance fixtures + fix surfaced DI emit bugs ([#2389](https://github.com/analogjs/analog/issues/2389)) ([8d0f053](https://github.com/analogjs/analog/commit/8d0f0532ca5c381fe00f844708412a14ac800e4a))
- **vite-plugin-angular:** emit fastCompile providers referenced by a const ([#2388](https://github.com/analogjs/analog/issues/2388)) ([8ca1d0b](https://github.com/analogjs/analog/commit/8ca1d0be4364f5f8677b6562cee8e464c65a4898))
- **vite-plugin-angular:** resolve non-standalone component scope in fastCompile ([#2390](https://github.com/analogjs/analog/issues/2390)) ([f115390](https://github.com/analogjs/analog/commit/f115390a36e4660a2327f04ea9dc5012c476059b))
- **vite-plugin-angular:** track inlined resources for HMR invalidation in fast compile ([#2414](https://github.com/analogjs/analog/issues/2414)) ([db3d366](https://github.com/analogjs/analog/commit/db3d3667e81b41db632932badcefc29a1ea21a9d))

### Performance Improvements

- **platform:** scope route invalidation to add/unlink and enable router fesm transform cache ([#2410](https://github.com/analogjs/analog/issues/2410)) ([120407c](https://github.com/analogjs/analog/commit/120407cd7f8b374c9f6620c0cd0456d108d1cfec))
- **vite-plugin-angular:** dedupe emits, filter watcher invalidation, and memoize HMR metadata ([#2412](https://github.com/analogjs/analog/issues/2412)) ([1d9e6fe](https://github.com/analogjs/analog/commit/1d9e6fe2b2d8ba7b349ee33ae297030725a0778b))
- **vite-plugin-angular:** persist dependency transform output across dep-optimizer runs ([#2416](https://github.com/analogjs/analog/issues/2416)) ([c7fe67b](https://github.com/analogjs/analog/commit/c7fe67b379cdc913e916aa1d220dffb62fda4226))
- **vite-plugin-angular:** reduce redundant parsing, fs work, and blocking reads in fastCompile ([#2411](https://github.com/analogjs/analog/issues/2411)) ([f7f1fb2](https://github.com/analogjs/analog/commit/f7f1fb24dff32ec5f32b9d609116f17ba7ec9303))

# [3.0.0-alpha.59](https://github.com/analogjs/analog/compare/v3.0.0-alpha.58...v3.0.0-alpha.59) (2026-06-11)

### Bug Fixes

- **vite-plugin-angular:** import NgModule/tuple exports from their defining file in fastCompile ([#2370](https://github.com/analogjs/analog/issues/2370)) ([dafa025](https://github.com/analogjs/analog/commit/dafa0250249686b129bfce1a99874e7f40b78e35))
- **vite-plugin-angular:** parse skipped .ts files as TypeScript in vitest sourcemap plugin ([#2367](https://github.com/analogjs/analog/issues/2367)) ([ba284a8](https://github.com/analogjs/analog/commit/ba284a8b9e5d01a9f605b201b895056adceb167d))
- **vite-plugin-angular:** skip rolldown dep optimizer transform in test mode and close transformer ([#2373](https://github.com/analogjs/analog/issues/2373)) ([756d510](https://github.com/analogjs/analog/commit/756d510a411cacac158fded278d914dfeaec1d1d))
- **vite-plugin-angular:** treat the vitest run command as a single run instead of watch mode ([#2374](https://github.com/analogjs/analog/issues/2374)) ([931200a](https://github.com/analogjs/analog/commit/931200a0028b0e9e334b429b6e730340a7d557e7))

# [3.0.0-alpha.58](https://github.com/analogjs/analog/compare/v3.0.0-alpha.57...v3.0.0-alpha.58) (2026-06-09)

### Bug Fixes

- **vite-plugin-angular:** aggregate and locate template diagnostics on the default compilation path ([#2354](https://github.com/analogjs/analog/issues/2354)) ([c7947ef](https://github.com/analogjs/analog/commit/c7947ef87723a02f80049cf30ac2829f3dce5658))
- **vite-plugin-angular:** don't shadow Vite ?raw imports of .ts files ([#2359](https://github.com/analogjs/analog/issues/2359)) ([722eccb](https://github.com/analogjs/analog/commit/722eccbe69fb50b600b5f609568c2a014c60521e))
- **vite-plugin-angular:** drop transform from aot input metadata ([c5ab296](https://github.com/analogjs/analog/commit/c5ab2960833ee8a81350fa9d0465b79128d9428b))
- **vite-plugin-angular:** drop transform from input() jit metadata ([3fcc05c](https://github.com/analogjs/analog/commit/3fcc05cdc29deb450a261512033b206320c8e24e))
- **vite-plugin-angular:** emit fastCompile JIT metadata in nested class scope ([#2361](https://github.com/analogjs/analog/issues/2361)) ([a73ee49](https://github.com/analogjs/analog/commit/a73ee490d0229c24c3573a2c4705db33ff3ac623))
- **vite-plugin-angular:** emit isSignal on jit signal-query decorators ([0af2189](https://github.com/analogjs/analog/commit/0af21898ef1170168f9a77442f55534fbe0faf99)), closes [analogjs/analog#2344](https://github.com/analogjs/analog/issues/2344)
- **vite-plugin-angular:** preserve model() alias, required, and field ([88a6c75](https://github.com/analogjs/analog/commit/88a6c7504188af7cea30c3aa5026f961d33fe0a7))
- **vite-plugin-angular:** propagate required through aot model metadata ([f163239](https://github.com/analogjs/analog/commit/f163239045d38dcded27749a6efcb1dfc55f99cf))
- **vite-plugin-angular:** read outputFromObservable options from args[1] ([f530f08](https://github.com/analogjs/analog/commit/f530f089ae0c2a8cf75a816a2543b75afd68d7ce))
- **vite-plugin-angular:** read outputFromObservable options from args[1] in aot ([6f7ccb9](https://github.com/analogjs/analog/commit/6f7ccb90ca646247f28b16f7e75317484136f0cd))
- **vite-plugin-angular:** respect explicit declaration:false in lib-mode builds ([#2352](https://github.com/analogjs/analog/issues/2352)) ([dfa4c95](https://github.com/analogjs/analog/commit/dfa4c9564262c64471f125d6bc7ae940a28de16d))
- **vite-plugin-angular:** skip aot signal synthesis when a matching decorator is on the field ([b823830](https://github.com/analogjs/analog/commit/b823830b4a10bb005eea5ba835d90feb4d06a3a6))
- **vite-plugin-angular:** skip signal downleveling when a matching decorator is on the field ([0221f10](https://github.com/analogjs/analog/commit/0221f1022c58ff65fa814353d038228777b24294))
- **vite-plugin-angular:** support build.lib + dedupe diagnostics on the Angular Compilation API path ([#2353](https://github.com/analogjs/analog/issues/2353)) ([61e8a56](https://github.com/analogjs/analog/commit/61e8a56df42dd1e502fc056e810ed671e93c8e94))

### Features

- add support for Angular v22 release ([#2362](https://github.com/analogjs/analog/issues/2362)) ([911eb9a](https://github.com/analogjs/analog/commit/911eb9abd3b61aeacc55039dd7ed6f01fcb6612e))
- bump to Angular v22 packages ([cd2883b](https://github.com/analogjs/analog/commit/cd2883b549f7be4a4bd7abb005d7bdfa1c4425a6))
- **create-analog:** add --skipViteOverrides flag and Angular v22 RC templates ([#2358](https://github.com/analogjs/analog/issues/2358)) ([f9f672c](https://github.com/analogjs/analog/commit/f9f672ceae4d15d445742757121a5daabc5320ba))
- upgrade to Angular 22 RC and Nx 22.7.5 ([#2357](https://github.com/analogjs/analog/issues/2357)) ([3961629](https://github.com/analogjs/analog/commit/39616298caa9efa264486b229d3f9bb44765f7ee))

# [3.0.0-alpha.57](https://github.com/analogjs/analog/compare/v3.0.0-alpha.56...v3.0.0-alpha.57) (2026-05-26)

### Bug Fixes

- isolate QueryClient per SSR request via InjectionToken factory ([b382293](https://github.com/analogjs/analog/commit/b382293b581b30164d50456601f481e9c4179ae4))
- **platform:** safe-access event.context.params in page endpoint wrapper ([5e00e91](https://github.com/analogjs/analog/commit/5e00e91596c246df49c413ad64b40f6e99547890))
- **router:** dehydrate on first post-render app-stable, not BEFORE_APP_SERIALIZED ([c85a625](https://github.com/analogjs/analog/commit/c85a6254ad0a4a7cbd3ddde32049af5efb4686bc))
- **router:** last-writer-wins on duplicate queryHash in TransferState merge ([125807e](https://github.com/analogjs/analog/commit/125807e225ecafd4ba7bf83e165753a096eb6a6c))

### Features

- demonstrate definePageLoadQueries in tanstack-query-app ([dec315e](https://github.com/analogjs/analog/commit/dec315e00e6de132f2b73aa296454c26a2d45777))
- **router:** add definePageLoadQueries helper ([1983157](https://github.com/analogjs/analog/commit/1983157434eaed6b04731a44d87481d4e282f42f))
- **router:** hydrate route-data \_\_analogQueries on ResolveEnd ([f9ba111](https://github.com/analogjs/analog/commit/f9ba111d0ff1498e8ac794dbcb2fc77904729926))
- **router:** mirror load-prefetched state into TransferState on server ([92d17ee](https://github.com/analogjs/analog/commit/92d17ee9ce2f5f9f1fc58b75caa74b152092e2f0))

# [3.0.0-alpha.56](https://github.com/analogjs/analog/compare/v3.0.0-alpha.55...v3.0.0-alpha.56) (2026-05-26)

### Features

- **platform:** migrate to nitro/vite and split analog() into analog() + angular() + nitro() ([#2343](https://github.com/analogjs/analog/issues/2343)) ([a498926](https://github.com/analogjs/analog/commit/a49892601d06efe6c67d5f5f5aeafdf6c77607cf)), closes [#2035](https://github.com/analogjs/analog/issues/2035) [#2188](https://github.com/analogjs/analog/issues/2188)

### BREAKING CHANGES

- **platform:** `@analogjs/vite-plugin-nitro` → `nitro/vite`

  `@analogjs/platform`'s `analog()` now bundles Nitro v3's first-party `nitro/vite` plugin instead of `@analogjs/vite-plugin-nitro`. Standalone users
  (those who used `@analogjs/vite-plugin-nitro` directly) must install `nitro` as a dev dep and add `nitro()` to their Vite plugin chain alongside `analog()`.

BEFORE:

```ts
// vite.config.ts
import analog from '@analogjs/platform';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    analog({
      /* ... */
    }),
  ],
});
```

AFTER:

```ts
// vite.config.ts
import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    analog({
      /* ... */
    }),
    angular({
      /* ... vite object */
    }),
    nitro({
      /* ... nitro object*/
    }),
  ],
});
```

# [3.0.0-alpha.55](https://github.com/analogjs/analog/compare/v3.0.0-alpha.54...v3.0.0-alpha.55) (2026-05-22)

### Bug Fixes

- **storybook-angular:** support Storybook 10.4+ object-shaped core preset ([#2337](https://github.com/analogjs/analog/issues/2337)) ([1956794](https://github.com/analogjs/analog/commit/1956794ce6bb0b15d5aacf53a81b22469bb568a7))
- **vite-plugin-angular:** compose fastCompile JIT strip map and cover esbuild fallback ([#2341](https://github.com/analogjs/analog/issues/2341)) ([532aa3e](https://github.com/analogjs/analog/commit/532aa3e0ff239175ead36d57278a243022492f0c))
- **vite-plugin-angular:** reject @Service on Angular below 22 ([bc63520](https://github.com/analogjs/analog/commit/bc63520720dd983d6ae8e2dcd6a936efe6168625))
- **vite-plugin-angular:** skip source .d.ts files for composite TS projects ([#2335](https://github.com/analogjs/analog/issues/2335)) ([96ec5b3](https://github.com/analogjs/analog/commit/96ec5b38c030aa36009be2c6f0d9c5be342aa351))
- **vite-plugin-angular:** strip TS in fastCompile JIT path for StackBlitz ([#2340](https://github.com/analogjs/analog/issues/2340)) ([44e6334](https://github.com/analogjs/analog/commit/44e6334cd9add9187fab6f5007e0b43361a9d84c))
- **vite-plugin-angular:** support the @Service decorator in the fast compiler ([b284696](https://github.com/analogjs/analog/commit/b284696088faa4e65f572eb83708329b6eed3f79))

# [3.0.0-alpha.54](https://github.com/analogjs/analog/compare/v3.0.0-alpha.53...v3.0.0-alpha.54) (2026-05-20)

### Bug Fixes

- **vite-plugin-angular:** preserve TS sourcemaps in test pipeline ([#2333](https://github.com/analogjs/analog/issues/2333)) ([46c608f](https://github.com/analogjs/analog/commit/46c608f0e365e483e623d52bd7ef61b01d535365))

# [3.0.0-alpha.53](https://github.com/analogjs/analog/compare/v3.0.0-alpha.52...v3.0.0-alpha.53) (2026-04-29)

### Bug Fixes

- **vite-plugin-angular:** improve stylesheet registry compatibility with Tailwind ([#2326](https://github.com/analogjs/analog/issues/2326)) ([fe6c528](https://github.com/analogjs/analog/commit/fe6c528b14ebb10495526886ce3deb4e32eaa217))

# [3.0.0-alpha.52](https://github.com/analogjs/analog/compare/v3.0.0-alpha.51...v3.0.0-alpha.52) (2026-04-29)

### Bug Fixes

- **vite-plugin-angular:** scope `style` package-export condition to .css imports ([#2330](https://github.com/analogjs/analog/issues/2330)) ([0920b62](https://github.com/analogjs/analog/commit/0920b623fc225ceb180ff02fcd25a7ef6f78fdf7))

# [3.0.0-alpha.51](https://github.com/analogjs/analog/compare/v3.0.0-alpha.50...v3.0.0-alpha.51) (2026-04-29)

### Bug Fixes

- **vite-plugin-angular:** wire linker plugin into compilation-API deps optimizer ([39b5a4a](https://github.com/analogjs/analog/commit/39b5a4a9f0cc5d7906107414f7b9053576585920))

# [3.0.0-alpha.50](https://github.com/analogjs/analog/compare/v3.0.0-alpha.49...v3.0.0-alpha.50) (2026-04-29)

### Bug Fixes

- **vite-plugin-angular:** keep fallback-block components eager in defer walker ([6f90b77](https://github.com/analogjs/analog/commit/6f90b777e45af5a566d96fd626d1a49a2c5f401d))
- **vite-plugin-angular:** strip TS in fastCompile bypass for non-Angular files ([#2327](https://github.com/analogjs/analog/issues/2327)) ([d337c55](https://github.com/analogjs/analog/commit/d337c55ffe83b1a961e6aa91e805feab12e1aa1b))
- **vite-plugin-angular:** support [@defer](https://github.com/defer) nested inside [@switch](https://github.com/switch) / [@case](https://github.com/case) ([28c9600](https://github.com/analogjs/analog/commit/28c960068d473dc2cc0f4eff583bd11f0fd22220))
- **vite-plugin-angular:** wrap binary/integer-literal receivers in member access ([8a0bae6](https://github.com/analogjs/analog/commit/8a0bae6c2d7713d26ab4ab99a153fc006a9595ec))

# [3.0.0-alpha.49](https://github.com/analogjs/analog/compare/v3.0.0-alpha.48...v3.0.0-alpha.49) (2026-04-29)

### Bug Fixes

- **content:** scope slash-containing slugs to file's subdirectory ([#2318](https://github.com/analogjs/analog/issues/2318)) ([ee69df7](https://github.com/analogjs/analog/commit/ee69df77415582d03f071080d59dc1766419da4c))
- **vite-plugin-angular:** let CSS ?inline imports flow through Vite's native pipeline ([#2310](https://github.com/analogjs/analog/issues/2310)) ([07f8b47](https://github.com/analogjs/analog/commit/07f8b471628cdaa6e3c452a24ff965c06b4d4355))
- **vite-plugin-angular:** stop matching .tsrx in TS extension regex ([2d23b19](https://github.com/analogjs/analog/commit/2d23b197f30146a0822bdf9cec6559b44d2f8135))
- **vite-plugin-angular:** use empty string instead of undefined for mapRoot/sourceRoot overrides (beta) ([#2322](https://github.com/analogjs/analog/issues/2322)) ([cfd6cd6](https://github.com/analogjs/analog/commit/cfd6cd660f04cd98eae7a0dd231ce8ad793ed4d5))

### Features

- **vite-plugin-angular:** add globalThis external-registry hook for fastCompile ([aabb5ab](https://github.com/analogjs/analog/commit/aabb5abcad5c5eb0ceaf34e5234c9ad42aac29d5))
- **vite-plugin-nitro:** add recursive option to PrerenderContentDir ([#2318](https://github.com/analogjs/analog/issues/2318)) ([42a5524](https://github.com/analogjs/analog/commit/42a5524acf0a2860758fc1a11997b3d15215a793))

# [3.0.0-alpha.48](https://github.com/analogjs/analog/compare/v3.0.0-alpha.47...v3.0.0-alpha.48) (2026-04-27)

### Bug Fixes

- **vite-plugin-angular:** use empty string instead of undefined for mapRoot/sourceRoot overrides ([#2320](https://github.com/analogjs/analog/issues/2320)) ([1c210e3](https://github.com/analogjs/analog/commit/1c210e3458da3da8d553b3af73e597df6649a725))

# [3.0.0-alpha.47](https://github.com/analogjs/analog/compare/v3.0.0-alpha.46...v3.0.0-alpha.47) (2026-04-26)

### Bug Fixes

- **vite-plugin-angular:** load virtual raw ids in compilation-api plugin ([4a41cd0](https://github.com/analogjs/analog/commit/4a41cd0ee54217c621e0cd85135a571124b08772))

# [3.0.0-alpha.46](https://github.com/analogjs/analog/compare/v3.0.0-alpha.45...v3.0.0-alpha.46) (2026-04-23)

### Bug Fixes

- **vite-plugin-angular:** don't include angularPlugin twice in plugin array ([d429a2d](https://github.com/analogjs/analog/commit/d429a2d7c45788d29c51a014ab384a14a9db30c8))
- **vite-plugin-angular:** stop matching .tsrx in TS extension regex ([b8b9048](https://github.com/analogjs/analog/commit/b8b9048dd619df5c4562616e900959e61849833e))

### Features

- **vite-plugin-angular:** add globalThis external-registry hook for fastCompile ([3526c03](https://github.com/analogjs/analog/commit/3526c03540dde1adf0d8a4d7874cf685a73922a8))

# [3.0.0-alpha.45](https://github.com/analogjs/analog/compare/v3.0.0-alpha.44...v3.0.0-alpha.45) (2026-04-21)

### Bug Fixes

- **storybook-angular:** use oxc config instead of esbuild for Vite 8 ([#2313](https://github.com/analogjs/analog/issues/2313)) ([ef16e7e](https://github.com/analogjs/analog/commit/ef16e7e9cf1676b37bbbc781f60789ff1e5811ff))
- **vite-plugin-angular:** add Vite Plugin Registry compatibility ([#2314](https://github.com/analogjs/analog/issues/2314)) ([c3444d1](https://github.com/analogjs/analog/commit/c3444d105f8b924cd815f4b8168eaa9575e18035))
- **vite-plugin-angular:** honor Vitest test.css semantics to skip CSS preprocessing ([#2298](https://github.com/analogjs/analog/issues/2298)) ([90ac242](https://github.com/analogjs/analog/commit/90ac242b3d03dd6745b9a957bd6bc7d8c7eaeb1d))
- **vite-plugin-angular:** let CSS ?inline imports flow through Vite's pipeline ([#2311](https://github.com/analogjs/analog/issues/2311)) ([ae803bb](https://github.com/analogjs/analog/commit/ae803bb410638b42436d173ce53b7bb81040988a))
- **vite-plugin-angular:** return empty CSS instead of raw SCSS when test.css is disabled ([#2306](https://github.com/analogjs/analog/issues/2306)) ([5069b75](https://github.com/analogjs/analog/commit/5069b75d4af067a90a36198e6a3da77ae615430b))
- **vite-plugin-angular:** return empty CSS instead of raw SCSS when test.css is disabled ([#2306](https://github.com/analogjs/analog/issues/2306)) ([eef84de](https://github.com/analogjs/analog/commit/eef84de75f5c2ea14a753afe6c2920fb27fc1b35))

# [3.0.0-alpha.44](https://github.com/analogjs/analog/compare/v3.0.0-alpha.43...v3.0.0-alpha.44) (2026-04-20)

### Bug Fixes

- add blog-app e2e post listing test and continuous serve config ([273b143](https://github.com/analogjs/analog/commit/273b14324855cb17d4f0b53199ee754c0a6fc85e))
- **content:** hoist content file bindings to module scope for Rolldown compatibility ([efc9767](https://github.com/analogjs/analog/commit/efc97673a5d73c37f59503626604f94b5b636e5e))
- **create-analog:** pin typescript to ~5.9.0 in templates ([4b45a59](https://github.com/analogjs/analog/commit/4b45a5959dbc497eb66cd437d1ae73a488cf9a87))

# [3.0.0-alpha.43](https://github.com/analogjs/analog/compare/v3.0.0-alpha.42...v3.0.0-alpha.43) (2026-04-20)

### Bug Fixes

- **create-analog:** add nitro and ofetch to dependencies when using pnpm ([9654db2](https://github.com/analogjs/analog/commit/9654db2b9478085e015ee0ecf174ae3ad3f581e9))
- **create-analog:** add rollup to devDependencies in latest, blog, and minimal templates ([54da765](https://github.com/analogjs/analog/commit/54da7659b5904f85150aec036d64b10dc4c71a44))
- **create-analog:** pin nitro and ofetch to current prerelease versions ([a57018a](https://github.com/analogjs/analog/commit/a57018a86ab31d229c4bcad053afdbb9ae6ded54))
- disable route type gen in blog app ([aad8a55](https://github.com/analogjs/analog/commit/aad8a55607898d2b42c93c3be27d21b9371d5eb2))
- **platform:** only generate typed routes when explicitly enabled ([3bded96](https://github.com/analogjs/analog/commit/3bded96b4b663124c4568f175a63710695817d58))
- **router,platform:** add vite-ignore to @angular/localize dynamic imports ([ee29c28](https://github.com/analogjs/analog/commit/ee29c282e597e1743f8884d9dd8cb78a8be5c26e))
- **router,platform:** use non-literal expressions for @angular/localize dynamic imports ([e6d1f1d](https://github.com/analogjs/analog/commit/e6d1f1d78fa802c4aee3cf324f86d9b7258b6252))
- **vite-plugin-angular:** dedupe isTestWatchMode and DRY tailwind injection ([a1c91c6](https://github.com/analogjs/analog/commit/a1c91c61503c62c61a997c0bff5f6b2e9a634b5f))
- **vite-plugin-angular:** remove redundant normalizeIncludeGlob import ([81a6ca0](https://github.com/analogjs/analog/commit/81a6ca0b2c1cb018eb97718ee1458a8d9c8bde55))
- **vite-plugin-angular:** suppress node_modules sourcemap warnings during dev ([1be0e83](https://github.com/analogjs/analog/commit/1be0e832e1ae85b5534c16915cc497efbea18fb5))

# [3.0.0-alpha.42](https://github.com/analogjs/analog/compare/v3.0.0-alpha.41...v3.0.0-alpha.42) (2026-04-20)

### Bug Fixes

- **platform:** add tailwindCss to options interface ([a7ba1cf](https://github.com/analogjs/analog/commit/a7ba1cfed31071eb0f018051e2c05be881d8c41a))

# [3.0.0-alpha.41](https://github.com/analogjs/analog/compare/v3.0.0-alpha.40...v3.0.0-alpha.41) (2026-04-19)

### Bug Fixes

- **vite-plugin-angular:** fix NgtscProgram stylesheet resolution for external styles ([#2305](https://github.com/analogjs/analog/issues/2305)) ([9bb7a9c](https://github.com/analogjs/analog/commit/9bb7a9cf49f9fdd16f1dbe6f1444b8f1b3b02ac1))

# [3.0.0-alpha.40](https://github.com/analogjs/analog/compare/v3.0.0-alpha.39...v3.0.0-alpha.40) (2026-04-19)

### Bug Fixes

- **platform:** reset cached tViews between SSR requests for correct i18n locale switching ([#2301](https://github.com/analogjs/analog/issues/2301)) ([a29465d](https://github.com/analogjs/analog/commit/a29465d31743a8871bc93ed3d62d9649d5d40a71))
- **router:** reset cached tViews between SSR requests for correct i18n locale switching ([#2295](https://github.com/analogjs/analog/issues/2295)) ([d2ce3e5](https://github.com/analogjs/analog/commit/d2ce3e5f1738fd586a39b1a9d87b668cd1971e38))
- **vite-plugin-angular:** honor Vitest test.css semantics to skip CSS preprocessing ([#2298](https://github.com/analogjs/analog/issues/2298)) ([d7bd331](https://github.com/analogjs/analog/commit/d7bd3315543488665c4a9c1cfd0c0a3426552986))

### Features

- **platform:** passthrough fastCompile and fastCompileMode to vite-plugin-angular ([f085ecc](https://github.com/analogjs/analog/commit/f085ecc0389a2bb5e94bd9391f551e960c378e1c))

# [3.0.0-alpha.39](https://github.com/analogjs/analog/compare/v3.0.0-alpha.38...v3.0.0-alpha.39) (2026-04-17)

### Bug Fixes

- **vite-plugin-angular:** ensure [@apply](https://github.com/apply) inside :host works with tailwindCss prefix config ([#2303](https://github.com/analogjs/analog/issues/2303)) ([497badc](https://github.com/analogjs/analog/commit/497badc3ff676a2e6e2810c6c4338c6de2edc187))

# [3.0.0-alpha.38](https://github.com/analogjs/analog/compare/v3.0.0-alpha.37...v3.0.0-alpha.38) (2026-04-17)

### Bug Fixes

- **vite-plugin-nitro:** update nitro to 3.0.260415-beta ([#2300](https://github.com/analogjs/analog/issues/2300)) ([d351d28](https://github.com/analogjs/analog/commit/d351d2818a4f13b178f30279b73f67c7967a55f4))

# [3.0.0-alpha.37](https://github.com/analogjs/analog/compare/v3.0.0-alpha.36...v3.0.0-alpha.37) (2026-04-16)

### Bug Fixes

- remove assert-deps from vite-plugin-angular ([50098fb](https://github.com/analogjs/analog/commit/50098fbbcbaed55129b49dfca176cbbfa620ac83))

# [3.0.0-alpha.36](https://github.com/analogjs/analog/compare/v3.0.0-alpha.35...v3.0.0-alpha.36) (2026-04-15)

### Bug Fixes

- **vite-plugin-angular:** expand Compilation API roots from tsconfig paths and references ([#2290](https://github.com/analogjs/analog/issues/2290)) ([d4350b2](https://github.com/analogjs/analog/commit/d4350b2c84554f327c06e0ede8606fd44003b654))

# [3.0.0-alpha.35](https://github.com/analogjs/analog/compare/v3.0.0-alpha.34...v3.0.0-alpha.35) (2026-04-14)

### Bug Fixes

- **vite-plugin-angular:** remove duplicate hmr option ([#2204](https://github.com/analogjs/analog/issues/2204)) ([aa90171](https://github.com/analogjs/analog/commit/aa9017130078f9749756143ffe1ab3307b405649))

# [3.0.0-alpha.34](https://github.com/analogjs/analog/compare/v3.0.0-alpha.33...v3.0.0-alpha.34) (2026-04-14)

### Bug Fixes

- **vite-plugin-angular:** harden Tailwind [@reference](https://github.com/reference) handling and SSR coordination ([#2289](https://github.com/analogjs/analog/issues/2289)) ([4060566](https://github.com/analogjs/analog/commit/4060566895e82741196a1e56b614c184bd3776d7))

# [3.0.0-alpha.33](https://github.com/analogjs/analog/compare/v3.0.0-alpha.32...v3.0.0-alpha.33) (2026-04-14)

### Features

- **storybook-angular:** add scoped style diagnostics for Nx SCSS setup ([#2243](https://github.com/analogjs/analog/issues/2243)) ([8173b64](https://github.com/analogjs/analog/commit/8173b64c8aa44400fe0620f5fc1d3c5f1f17238c))

# [3.0.0-alpha.32](https://github.com/analogjs/analog/compare/v3.0.0-alpha.31...v3.0.0-alpha.32) (2026-04-13)

### Bug Fixes

- **angular-compiler:** add package.json to release config ([e219ba2](https://github.com/analogjs/analog/commit/e219ba2ed9a20acb427acda2c8a5ac7c6edc04bd))

# [3.0.0-alpha.31](https://github.com/analogjs/analog/compare/v3.0.0-alpha.30...v3.0.0-alpha.31) (2026-04-13)

### Bug Fixes

- add angular-compiler to publish script ([5c86802](https://github.com/analogjs/analog/commit/5c86802ab4e3858414de47f84039181c846c7012))
- **angular-compiler:** add type-only import elision to angular compiler ([#2249](https://github.com/analogjs/analog/issues/2249)) ([f66f042](https://github.com/analogjs/analog/commit/f66f0424afd815b91abbf01528c66eeb3c846dc0))
- **angular-compiler:** auto-import decorator classes for signal api downleveling in jit ([d8a6265](https://github.com/analogjs/analog/commit/d8a62650878e537eac70bdf1285962cf09d6e044))
- **angular-compiler:** construct setClassMetadata entries as plain objects ([546f427](https://github.com/analogjs/analog/commit/546f427e5495232987d497d5ebfe08cad20f6d51))
- **angular-compiler:** correct signal aliases, query refs, inheritance ([d57bc61](https://github.com/analogjs/analog/commit/d57bc61f1736ad66e1b5fabf479e058f63f58484))
- **angular-compiler:** dedupe declarations across imports and module exports ([919009a](https://github.com/analogjs/analog/commit/919009a744c62c1abffdcd7dc9f063d80900c05d))
- **angular-compiler:** default contentChild() descendants to true ([4849312](https://github.com/analogjs/analog/commit/4849312e327aa9363a6f024269981d2de93f284a))
- **angular-compiler:** defensive BinaryOperator map for Angular v19/v20 ([1a91f93](https://github.com/analogjs/analog/commit/1a91f932cc353efff9caf907bd48ceecc4480635))
- **angular-compiler:** defensive isAssignment check for Angular 20.0.0 ([8583dd1](https://github.com/analogjs/analog/commit/8583dd1ee3d5a61850975d45b677f423fb772895))
- **angular-compiler:** emit /_@**PURE**_/ on Ivy field assignments ([c0d4f69](https://github.com/analogjs/analog/commit/c0d4f696110becded1b90c77dd0d5b84f46ac2de))
- **angular-compiler:** emit bracket access for non-identifier field keys ([956c703](https://github.com/analogjs/analog/commit/956c703af97b1628b93f93fdd688910178a4dd5d))
- **angular-compiler:** emit defer deps as import().then(m => m.X) ([56d9fd5](https://github.com/analogjs/analog/commit/56d9fd580c25a77cde285876babffc6564a12543))
- **angular-compiler:** emit invalidfactory for explicit import type di tokens ([2f2204f](https://github.com/analogjs/analog/commit/2f2204f2883677636a7d4678594d6bf2b6c4f871))
- **angular-compiler:** extract output() alias in registry ([e7b1d0d](https://github.com/analogjs/analog/commit/e7b1d0d71fe2332b0eedf1f97bd76e3d34655308))
- **angular-compiler:** forward @Injectable provider config to compileInjectable ([ed9c264](https://github.com/analogjs/analog/commit/ed9c2641e36bc503b1611551b2d265f236b0a959))
- **angular-compiler:** hoist helpers via appendLeft when insertPos is 0 ([8a15184](https://github.com/analogjs/analog/commit/8a15184d423b0818c3c6d9f7429095554eecbd05))
- **angular-compiler:** hoisted helpers survive type-only import elision ([99e1ba4](https://github.com/analogjs/analog/commit/99e1ba48d8b08f8eb8de53fdae5801ea7e909d7a))
- **angular-compiler:** hostDirectives, emitExpr safety, TDZ hoisting, misc compilation fixes ([#2255](https://github.com/analogjs/analog/issues/2255)) ([796e3e0](https://github.com/analogjs/analog/commit/796e3e09b0e7e5055fed2f1c765cd60a35c6d5b2))
- **angular-compiler:** improve handling of type elision for imports/exports ([#2257](https://github.com/analogjs/analog/issues/2257)) ([1605a7b](https://github.com/analogjs/analog/commit/1605a7b6eb0870f9bb09e79c07debf2ac63984c4))
- **angular-compiler:** make hoisting dependency-aware to prevent TDZ ([#2286](https://github.com/analogjs/analog/issues/2286)) ([f33f6b5](https://github.com/analogjs/analog/commit/f33f6b514cd204df79e7661058fc79312e561324))
- **angular-compiler:** merge styleUrl into existing inline styles array ([56b109f](https://github.com/analogjs/analog/commit/56b109f2c0c8c7e79f5116758b501519a610380d))
- **angular-compiler:** parse signal query read/descendants options ([175356c](https://github.com/analogjs/analog/commit/175356c0f45a90bd6a159c0c6ce43b04ef54b3fe))
- **angular-compiler:** preserve @Injectable in JIT mode for providedIn registration ([1a9745c](https://github.com/analogjs/analog/commit/1a9745c41745d5c9c3c538b905b9a3861dd5e421))
- **angular-compiler:** preserve constructor di token imports from elision ([#2270](https://github.com/analogjs/analog/issues/2270)) ([9de43fa](https://github.com/analogjs/analog/commit/9de43fa35ee1926170d936d848098c62fafd7c74))
- **angular-compiler:** preserve ivy fields when lowering trailing class field ([79cd5c1](https://github.com/analogjs/analog/commit/79cd5c1a1a97c5964ffba2a53a8fd0769d12b381))
- **angular-compiler:** preserve operator precedence in emitted binary expressions ([#2275](https://github.com/analogjs/analog/issues/2275)) ([e2dfb5a](https://github.com/analogjs/analog/commit/e2dfb5a9211b7f7718eb10e953379271f6ca5597))
- **angular-compiler:** provide flat defer fields on Angular v17 ([70a4d9b](https://github.com/analogjs/analog/commit/70a4d9b20dd10db0261d22e81d46640de323c8da))
- **angular-compiler:** reject ambiguous union/intersection DI tokens ([c379707](https://github.com/analogjs/analog/commit/c3797079ec4b6b92451d9a642524ac5f92cc07a9))
- **angular-compiler:** set componentMeta.interpolation for partial mode on v19/v20 ([a09ff88](https://github.com/analogjs/analog/commit/a09ff889e2b93a6a6c1c0839884e1f91f537497b))
- **angular-compiler:** skip arrow fn types when finding assignment = … ([#2274](https://github.com/analogjs/analog/issues/2274)) ([992e180](https://github.com/analogjs/analog/commit/992e1803937db2fac381940982cc2f1141ddf3ff))
- **angular-compiler:** strip ESM .js extension when probing dts re-exports ([d1f65ef](https://github.com/analogjs/analog/commit/d1f65efb69f2972279425c47ee63b73edeb980ae))
- **angular-compiler:** track hasTransform on signal inputs in registry ([fd8acd4](https://github.com/analogjs/analog/commit/fd8acd49ebf2f80ee7b6e861fca5ad4578cfa78b))
- **angular-compiler:** unwrap forwardRef inside @Inject decorator ([dcb221a](https://github.com/analogjs/analog/commit/dcb221a5cef963ee97feee80f8ac77ecd52393da))
- **angular-compiler:** use original export name for aliased defer imports ([6ab34dd](https://github.com/analogjs/analog/commit/6ab34dd0be10784b26e2117e4dd54fb21ed10f50))
- **angular-compiler:** wrap switch cases in blocks for biome lint ([8fc75d9](https://github.com/analogjs/analog/commit/8fc75d9f6a55e0592aae4a72c831c4f6f951bfea))
- **angular-compiler:** wrap Write\*Expr emissions in parens for nesting precedence ([48f80e4](https://github.com/analogjs/analog/commit/48f80e422bfe58b30810f5a850af4accf171cd94))
- **astro-angular:** add NGH client/server entries and focus hydration directive ([9317bc9](https://github.com/analogjs/analog/commit/9317bc9dd2847649e55a507f6a7e5592c4bc4d10))
- **astro-angular:** fix type and argument errors in getViteConfiguration ([3f36931](https://github.com/analogjs/analog/commit/3f3693137cbf25487ab6178fe95da7623ba3161b))
- correct release config replacement file path ([c91ce2d](https://github.com/analogjs/analog/commit/c91ce2dc2fb5e49991acf16a6fd2fb147835b579))
- **platform:** await async angular() plugin in platformPlugin ([8b339f9](https://github.com/analogjs/analog/commit/8b339f96f7f5d0191ddb842ff5781b58c1bf4a01))
- resolve all oxlint errors ([3800488](https://github.com/analogjs/analog/commit/3800488860cc0ec810a24256e6006cb18cf8179a))
- resolve stash conflict markers and fix dual Angular version SSR error ([0dfedd3](https://github.com/analogjs/analog/commit/0dfedd35619bf4db6d6e2680079a556409e4fcb7))
- **router:** resolve type errors in router build ([b200929](https://github.com/analogjs/analog/commit/b200929ac959e2c93567a90ac06ff8bf1fc18e32))
- **router:** use safe header accessor in detectLocale ([3567b81](https://github.com/analogjs/analog/commit/3567b813d1dee6336550ee7c89e233519cdc5c95))
- **storybook-angular:** forward applyDecorators in testing ([#2236](https://github.com/analogjs/analog/issues/2236)) ([31d996c](https://github.com/analogjs/analog/commit/31d996c035f7a6b9e533a39f735176663fcc07d3))
- **vite-plugin-angular,angular-compiler:** support Vite 6-8 and fix type-elision helper loss ([0aa26e0](https://github.com/analogjs/analog/commit/0aa26e06b99cc52b6e2b09c69602d44c62a0fdee))
- **vite-plugin-angular:** bypass server.fs restrictions on ?raw template imports ([#2259](https://github.com/analogjs/analog/issues/2259)) ([2872a94](https://github.com/analogjs/analog/commit/2872a942aae7468481a21ca19777a74679453e7f))
- **vite-plugin-angular:** bypass server.fs restrictions on ?raw template imports ([#2259](https://github.com/analogjs/analog/issues/2259)) ([87512a2](https://github.com/analogjs/analog/commit/87512a254698ce78439d0c79eb86a7784dea0c17))
- **vite-plugin-angular:** bypass Vite 7.3.2+ server.fs restrictions for style ?inline imports ([#2262](https://github.com/analogjs/analog/issues/2262)) ([7e43cc4](https://github.com/analogjs/analog/commit/7e43cc4281b0a78ebee93bbdd58b64381b5cab2a))
- **vite-plugin-angular:** bypass Vite 8.0.5+ Denied ID for style ?inline imports ([#2264](https://github.com/analogjs/analog/issues/2264)) ([812c011](https://github.com/analogjs/analog/commit/812c011277ad72382def7ff77581b0fa61eec695))
- **vite-plugin-angular:** emit ?analog-{inline,raw} from JIT transform output ([#2272](https://github.com/analogjs/analog/issues/2272)) ([48f3ff9](https://github.com/analogjs/analog/commit/48f3ff9c7db10028fd08e95a5153043bf591d5f9))
- **vite-plugin-angular:** fix vitest sourcemap plugin for Vite 7 ([74d52e7](https://github.com/analogjs/analog/commit/74d52e7f72d01e972df1c182f5c11c6c70e033a4))
- **vite-plugin-angular:** handle ?inline style imports in load hook for Vitest ([#2271](https://github.com/analogjs/analog/issues/2271)) ([32d5b2d](https://github.com/analogjs/analog/commit/32d5b2ddeea0b7f7e93c32b40f53b184bd12923e))
- **vite-plugin-angular:** handle .ts files not in Angular program ([#2265](https://github.com/analogjs/analog/issues/2265)) ([fda852d](https://github.com/analogjs/analog/commit/fda852d389b1506d8969ff05c4c610b6673b7888))
- **vite-plugin-angular:** keep barrel registry in sync at dev time ([f5f7ef1](https://github.com/analogjs/analog/commit/f5f7ef1e013b8352d1875764a74337f18ced271f))
- **vite-plugin-angular:** restore missing test imports and mocks ([3d6c721](https://github.com/analogjs/analog/commit/3d6c721f70e4838ca72c7a835ced853c8f63db69))
- **vite-plugin-angular:** route template/style imports through virtual module ids ([#2287](https://github.com/analogjs/analog/issues/2287)) ([6ae244c](https://github.com/analogjs/analog/commit/6ae244c421b54a2834f58bc3ee8a51958f8d3347))
- **vite-plugin-angular:** route template/style imports through virtual module ids ([#2287](https://github.com/analogjs/analog/issues/2287)) ([98cfe64](https://github.com/analogjs/analog/commit/98cfe649c3a72c9e1a6daf97cc5ba6eb9f825c5f))
- **vite-plugin-angular:** use virtual modules for external JIT styles ([#2283](https://github.com/analogjs/analog/issues/2283)) ([358faf7](https://github.com/analogjs/analog/commit/358faf70499680f29f60e05bcaa61055f0f52557))
- **vite-plugin-angular:** use virtual modules for external JIT styles ([#2283](https://github.com/analogjs/analog/issues/2283)) ([add0337](https://github.com/analogjs/analog/commit/add033798aa82e806dbe94cb66dab8bee53ba792))
- **vitest-angular:** clean generated snapshot ids ([#2238](https://github.com/analogjs/analog/issues/2238)) ([ac933ba](https://github.com/analogjs/analog/commit/ac933ba18321c5536a59ccd067fefdd769e59c9c))
- **vitest-angular:** normalize snapshot whitespace ([#2237](https://github.com/analogjs/analog/issues/2237)) ([d1ba31f](https://github.com/analogjs/analog/commit/d1ba31f90b7515ba49e7cbe27857b5bb983d8ceb))
- **vitest-angular:** remove duplicate TestBed init in tanstack-query-app tests ([cc41d7b](https://github.com/analogjs/analog/commit/cc41d7bc055299324d28cb2f82b255804a114a51))

### Features

- add @analogjs/angular-compiler package ([#2221](https://github.com/analogjs/analog/issues/2221)) ([d2dfbe0](https://github.com/analogjs/analog/commit/d2dfbe0b599d4739d62fffb3f7b3740e84eb31d6))
- **angular-compiler:** add partial compilation mode for library support ([#2269](https://github.com/analogjs/analog/issues/2269)) ([bfe0c62](https://github.com/analogjs/analog/commit/bfe0c62d86fd6286942d06eff41f06e7db314357))
- **angular-compiler:** expand tuple barrel imports for spartan-style libs ([bf4595f](https://github.com/analogjs/analog/commit/bf4595f19f03bedcbb0ba8fa80376b68285a90f5))
- **angular-compiler:** resolve ${var} interpolation in metadata strings ([79ade33](https://github.com/analogjs/analog/commit/79ade33e96e8f07316b7231c97837d2384fdb96d))
- **angular-compiler:** structured debug logging via obug ([b155f53](https://github.com/analogjs/analog/commit/b155f53b9fd207c09fccca019d3939e891c344a8))
- **angular-compiler:** support useDefineForClassFields: false ([#2267](https://github.com/analogjs/analog/issues/2267)) ([f0a5908](https://github.com/analogjs/analog/commit/f0a59081593fdfec28656c719f27117f3f0bd325))
- **astro-angular:** add support for client hydration with Angular components ([#2212](https://github.com/analogjs/analog/issues/2212)) ([d36de5b](https://github.com/analogjs/analog/commit/d36de5baa8fa70341c0d67731d5ba32fe70ea743))
- **docs:** add AI integrations guide ([#2234](https://github.com/analogjs/analog/issues/2234)) ([545f8fc](https://github.com/analogjs/analog/commit/545f8fc5c714e97ee784ed9f6db0052eb2ee086b))
- improve hmr with dynamic ivy field copying and directive/pipe support ([d568bf2](https://github.com/analogjs/analog/commit/d568bf26b8cf562cb6aebffddadb01b827c40ae8))
- **platform:** add shiki skipLangs option for analog v2 ([#2282](https://github.com/analogjs/analog/issues/2282)) ([d6e932c](https://github.com/analogjs/analog/commit/d6e932c0d4031d45bc259b89c7b4bc797e5099aa))
- resolve ngmodule exports to correct sub-entry import paths ([07bc3d1](https://github.com/analogjs/analog/commit/07bc3d141104082664a55cf928918194f9ba8850))
- runtime i18n support with $localize ([#2268](https://github.com/analogjs/analog/issues/2268)) ([7dbc7df](https://github.com/analogjs/analog/commit/7dbc7dfa65140b63c7e0958a3c5da49963ea9b05))

### Performance Improvements

- **angular-compiler:** optimize using oxc, add tests, consolidate strings ([#2260](https://github.com/analogjs/analog/issues/2260)) ([64a4696](https://github.com/analogjs/analog/commit/64a469627926e2125cf45b95925fecb4919e13a7))

# [3.0.0-alpha.30](https://github.com/analogjs/analog/compare/v3.0.0-alpha.29...v3.0.0-alpha.30) (2026-04-13)

### Bug Fixes

- **storybook-angular:** forward applyDecorators in testing ([#2236](https://github.com/analogjs/analog/issues/2236)) ([4d3c6c1](https://github.com/analogjs/analog/commit/4d3c6c166c24af8d342864b9f8a5da1349a17c4c))
- **vitest-angular:** clean generated snapshot ids ([#2238](https://github.com/analogjs/analog/issues/2238)) ([775ff97](https://github.com/analogjs/analog/commit/775ff974995f68a57b6d36003dbdd83addb0675d))
- **vitest-angular:** normalize snapshot whitespace ([#2237](https://github.com/analogjs/analog/issues/2237)) ([8853dc0](https://github.com/analogjs/analog/commit/8853dc00eae161178db8a0c9aba21496cb42a272))

### Features

- **docs:** add AI integrations guide ([#2234](https://github.com/analogjs/analog/issues/2234)) ([29d228b](https://github.com/analogjs/analog/commit/29d228b9a7d552f4e9fc10c03c1d0fbe1fe30910))
- **platform:** add shiki skipLangs option for analog v3 ([#2239](https://github.com/analogjs/analog/issues/2239)) ([ec6bc0f](https://github.com/analogjs/analog/commit/ec6bc0f60033fe8748e3b5281d70d7289711c907))

# [3.0.0-alpha.29](https://github.com/analogjs/analog/compare/v3.0.0-alpha.28...v3.0.0-alpha.29) (2026-04-13)

### Features

- add bundle size analysis and comparison workflows with associated scripts and fixtures ([#2230](https://github.com/analogjs/analog/issues/2230)) ([7a8cab1](https://github.com/analogjs/analog/commit/7a8cab1ef46d4498006386cad6ef6c9633775ddc))

# [3.0.0-alpha.28](https://github.com/analogjs/analog/compare/v3.0.0-alpha.27...v3.0.0-alpha.28) (2026-04-13)

### Bug Fixes

- **router:** forward prerender params and declare standard-schema peer dependency ([#2247](https://github.com/analogjs/analog/issues/2247)) ([5f8e912](https://github.com/analogjs/analog/commit/5f8e9125540f02211b4aec8b27e75c5eec607e87))

# [3.0.0-alpha.27](https://github.com/analogjs/analog/compare/v3.0.0-alpha.26...v3.0.0-alpha.27) (2026-04-13)

### Bug Fixes

- **vite-plugin-angular:** migrate legacy setup-vitest users ([#2235](https://github.com/analogjs/analog/issues/2235)) ([73d3a1e](https://github.com/analogjs/analog/commit/73d3a1e9e72e8e6aa8bf54ee7f2a2fa7d77c915a))

# [3.0.0-alpha.26](https://github.com/analogjs/analog/compare/v3.0.0-alpha.25...v3.0.0-alpha.26) (2026-04-06)

### Features

- **platform:** add generic style-pipeline hooks for community plugins ([#2245](https://github.com/analogjs/analog/issues/2245)) ([df8971a](https://github.com/analogjs/analog/commit/df8971a50be6f00715a01d3ee66ceea07e3c71f0))

# [3.0.0-alpha.25](https://github.com/analogjs/analog/compare/v3.0.0-alpha.24...v3.0.0-alpha.25) (2026-04-05)

### Bug Fixes

- **content:** split devtools into a dedicated entrypoint ([8fcf903](https://github.com/analogjs/analog/commit/8fcf90344885549431a2f195d7f12434ce8aa2aa))
- **create-analog:** scaffold Tailwind v4 PostCSS config ([2681c11](https://github.com/analogjs/analog/commit/2681c11b7e8c8aa17ffdafb31cfac957173ed703))
- harden tailwind debug app HMR diagnostics ([aea14b1](https://github.com/analogjs/analog/commit/aea14b1aaf5a7ccb0e3e86a168af0a19fcfe9a81))
- **platform:** cache page-route discovery for diagnostics ([d4e2d25](https://github.com/analogjs/analog/commit/d4e2d25c56fa01a118bf8f58f667f85450dd66c9))
- **platform:** emit debug reload reasons for content changes ([484d8e9](https://github.com/analogjs/analog/commit/484d8e9a5f4d73f2bfcb7729c1874ab1f2cb2750))
- **platform:** refresh route diagnostics on route graph changes ([2262f54](https://github.com/analogjs/analog/commit/2262f54b3802a258ea3034b014a85086779ee5de))
- **platform:** restore analog-app action and content examples ([583f75d](https://github.com/analogjs/analog/commit/583f75d69863da1dd4c96425c05010bac793e875))
- **router:** defer route metadata setup during bootstrap ([e5d81b0](https://github.com/analogjs/analog/commit/e5d81b09c3359c5c4cff1ca653ad4e5528003a19))
- **router:** prefer app routes over shared duplicates ([8201d06](https://github.com/analogjs/analog/commit/8201d067e5c505090e84794489cdee182d6e51a9))
- **router:** preserve app route precedence in production ([7c7e292](https://github.com/analogjs/analog/commit/7c7e29262bbba5606fea089887793657e4d16faf))
- **router:** preserve last-wins behavior for equal-priority collisions ([52f8d61](https://github.com/analogjs/analog/commit/52f8d61f2f611443ef864ba44e9f0d74b0dc73d1))
- **router:** register route metadata listeners during app init ([f246172](https://github.com/analogjs/analog/commit/f24617235459d4f2f9d629bc63db1dfa8b96ca5a))
- **vite-plugin-angular:** centralize stylesheet handling for hmr ([73a004f](https://github.com/analogjs/analog/commit/73a004f1bf82bdd8b3b180b1fe43749931260f4c))
- **vite-plugin-angular:** evict stale metadata on file deletion ([92da97e](https://github.com/analogjs/analog/commit/92da97ec8b67bcd13bbb22080baa6b07a8288b7f))
- **vite-plugin-angular:** handle > inside quoted class bindings ([2010565](https://github.com/analogjs/analog/commit/2010565a27797fc26ebb5a6af8619c43e3e41d6f))
- **vite-plugin-angular:** ignore [class.foo] in ngClass conflict guard ([5ef798d](https://github.com/analogjs/analog/commit/5ef798d7945f72bc8d5cdc9b4daaa871af6a26a1))
- **vite-plugin-angular:** restore rxjs optimizeDeps prebundling ([c994d14](https://github.com/analogjs/analog/commit/c994d1427584df408e1dc431a7d23b780a54b02f))
- **vite-plugin-angular:** restrict metadata extraction to component decorators ([aec4836](https://github.com/analogjs/analog/commit/aec4836c60a2aa6164a61d0059d6cb939a0d7334))
- **vite-plugin-nitro:** avoid SSR entry lookup for ssr:false apps with empty prerender routes ([4200fd8](https://github.com/analogjs/analog/commit/4200fd8ca8c6bc5e8b135213d467c0bddb7b0c24))

### Features

- **platform:** add dev-time route idiom diagnostics ([befa033](https://github.com/analogjs/analog/commit/befa033c6e245f99e37e1d257abae506a443832e))
- **vite-plugin-angular:** expand debug logging controls ([9fa4140](https://github.com/analogjs/analog/commit/9fa4140213783ec5386d1b71ab95a9b3b14e0dd8))
- **vite-plugin-angular:** improve component stylesheet hmr ([15b0d8e](https://github.com/analogjs/analog/commit/15b0d8e13b02eda5f63490e78a5d5c779fbcc62e))

# [3.0.0-alpha.24](https://github.com/analogjs/analog/compare/v3.0.0-alpha.23...v3.0.0-alpha.24) (2026-04-04)

### Features

- add logFile option to debug system ([#2228](https://github.com/analogjs/analog/issues/2228)) ([65d7de7](https://github.com/analogjs/analog/commit/65d7de709ca75b41d70fc3c0e601f2621a7b6351))

# [3.0.0-alpha.23](https://github.com/analogjs/analog/compare/v3.0.0-alpha.22...v3.0.0-alpha.23) (2026-04-03)

### Features

- **platform:** integrate obug structured debug logging ([#2223](https://github.com/analogjs/analog/issues/2223)) ([9089be2](https://github.com/analogjs/analog/commit/9089be20153465dec55e45afcab91b30115d588d))

# [3.0.0-alpha.22](https://github.com/analogjs/analog/compare/v3.0.0-alpha.21...v3.0.0-alpha.22) (2026-04-01)

### Features

- **platform:** auto-discover library route directories and fail build on route collisions ([#2217](https://github.com/analogjs/analog/issues/2217)) ([4569579](https://github.com/analogjs/analog/commit/4569579273da1524dee691559b7799af76e804c5))

# [3.0.0-alpha.21](https://github.com/analogjs/analog/compare/v3.0.0-alpha.20...v3.0.0-alpha.21) (2026-04-01)

### Bug Fixes

- **platform:** enhance route manifest generation to handle pathless layouts and prevent collisions ([#2181](https://github.com/analogjs/analog/issues/2181)) ([db2de8a](https://github.com/analogjs/analog/commit/db2de8adbcb6de2e3d5f31a111b55c73e4f76fb4))

# [3.0.0-alpha.20](https://github.com/analogjs/analog/compare/v3.0.0-alpha.19...v3.0.0-alpha.20) (2026-04-01)

### Features

- **router:** split content routing into @analogjs/router/content ([#2216](https://github.com/analogjs/analog/issues/2216)) ([d0aa1af](https://github.com/analogjs/analog/commit/d0aa1af58ca0e07b89d9f4e21ee7701cb2ca19c8))

# [3.0.0-alpha.19](https://github.com/analogjs/analog/compare/v3.0.0-alpha.18...v3.0.0-alpha.19) (2026-03-30)

### Bug Fixes

- **astro-angular:** style tag ordering for multiple islands ([#2210](https://github.com/analogjs/analog/issues/2210)) ([b306097](https://github.com/analogjs/analog/commit/b306097442be5f1f38f7b47762c67c09febec628))
- **content:** resolve content files by bare slug lookup ([#2205](https://github.com/analogjs/analog/issues/2205)) ([7e79d24](https://github.com/analogjs/analog/commit/7e79d24a9cd2a8e70dea5b458db59cd4e5ae31ff))
- **create-analog:** bump to Vitest 4.1, update CI workflow versions ([54b5112](https://github.com/analogjs/analog/commit/54b51125130e897faf787db2b918d5ae16e4802f))
- fix vitest build and ci workflows ([a4b129a](https://github.com/analogjs/analog/commit/a4b129a589090043d0b06f6e72bbbc259aa23f9e))
- **nx-plugin:** remove full path to main.ts for Nx projects ([#2164](https://github.com/analogjs/analog/issues/2164)) ([39f0d7c](https://github.com/analogjs/analog/commit/39f0d7ce411cf4c59b5b446337affaa818a4e48f))
- **nx-plugin:** restore builders configuration ([1d2e4e8](https://github.com/analogjs/analog/commit/1d2e4e8b115da2fb1b63c67f017f861dac7b2f4c))
- **nx-plugin:** restore schematics configuration ([#2167](https://github.com/analogjs/analog/issues/2167)) ([e74fa68](https://github.com/analogjs/analog/commit/e74fa6829c340976403ba46ca933bd72be2dde2d))
- **vite-plugin-angular:** skip esm transform with Rolldown for Vitest ([#2169](https://github.com/analogjs/analog/issues/2169)) ([20c720b](https://github.com/analogjs/analog/commit/20c720bc8178174041002f400ed4d694dabb30c1))
- **vitest-angular:** fix imports for snapshot serializers ([#2211](https://github.com/analogjs/analog/issues/2211)) ([8e9f73d](https://github.com/analogjs/analog/commit/8e9f73dfde0e03e0943512dd18f432f20307f3f5))

### Features

- **astro-angular:** add option to move component styles to document head ([#2162](https://github.com/analogjs/analog/issues/2162)) ([2361afa](https://github.com/analogjs/analog/commit/2361afaa31247e61483517d321f541c7419bc79b))
- **create-analog:** add snapshot serializers ([3318263](https://github.com/analogjs/analog/commit/33182636a130e4c7b3f213aece7a020cf0981c3e))
- **vitest-angular:** add reusable snapshot serializers ([#2163](https://github.com/analogjs/analog/issues/2163)) ([9089c8d](https://github.com/analogjs/analog/commit/9089c8d8f315aad4792d6b37b18db62d951301b2))

### Reverts

- roll back CI configuration temporarily and disable smoke tests ([#2203](https://github.com/analogjs/analog/issues/2203)) ([5a68f5a](https://github.com/analogjs/analog/commit/5a68f5af771793267add17dc354ad693e6f37986))

# [3.0.0-alpha.18](https://github.com/analogjs/analog/compare/v3.0.0-alpha.17...v3.0.0-alpha.18) (2026-03-26)

### Bug Fixes

- **vite-plugin-angular:** defer liveReload CSS preprocessing to Vite load ([2dcf773](https://github.com/analogjs/analog/commit/2dcf773107db18d3a921c9e44a46804316dcd081))
- **vite-plugin-angular:** gate liveReload stylesheet ids to watch mode ([5568146](https://github.com/analogjs/analog/commit/55681461eb0e89b809def99612d2d71b8632153e))

### Features

- **platform:** export tailwindPreprocessor for Analog Vite config ([971b2a8](https://github.com/analogjs/analog/commit/971b2a82c9c0c76e0a80483b9483503139c9ec7e))
- **vite-plugin-angular:** add tailwindCss preprocessing for component styles ([87b49db](https://github.com/analogjs/analog/commit/87b49db4da45fba3360c895bf3df08dd16b2cc75))

# [3.0.0-alpha.17](https://github.com/analogjs/analog/compare/v3.0.0-alpha.16...v3.0.0-alpha.17) (2026-03-26)

### Features

- **vite-plugin-angular:** add stylePreprocessor and Tailwind CSS integration for component styles ([#2190](https://github.com/analogjs/analog/issues/2190)) ([b2e4901](https://github.com/analogjs/analog/commit/b2e49019dccb418cd80552a7889fb0637eb7ffff))

# [3.0.0-alpha.16](https://github.com/analogjs/analog/compare/v3.0.0-alpha.15...v3.0.0-alpha.16) (2026-03-25)

### Bug Fixes

- fix release process ([4c610db](https://github.com/analogjs/analog/commit/4c610db4e1e609cd9b6a13fb0f392b3fc76d305e))
- **nx-plugin:** restore Angular schematic compatibility with named exports ([#2183](https://github.com/analogjs/analog/issues/2183)) ([a546f7d](https://github.com/analogjs/analog/commit/a546f7d874e7f4f5e17811d7bc9626b0e6980b13))
- **vite-plugin-nitro:** prevent setting headers with keys starting with ':' ([#2180](https://github.com/analogjs/analog/issues/2180)) ([c53a135](https://github.com/analogjs/analog/commit/c53a135f87bf76fe6211c81b6239ecab0066613a))

# [3.0.0-alpha.15](https://github.com/analogjs/analog/compare/v3.0.0-alpha.14...v3.0.0-alpha.15) (2026-03-25)

### Features

- **router:** add typed file routes with codegen and Standard Schema validation with JSON-LD support ([#2125](https://github.com/analogjs/analog/issues/2125)) ([9ed63a6](https://github.com/analogjs/analog/commit/9ed63a6b98185e0e5ebc67a09986b6ba65269dca))

# [3.0.0-alpha.14](https://github.com/analogjs/analog/compare/v3.0.0-alpha.13...v3.0.0-alpha.14) (2026-03-25)

### Features

- demo app integration with typed routes and live data ([69eac8e](https://github.com/analogjs/analog/commit/69eac8e01362a7f0ead0457191e6578fe2a81e95))
- **platform:** route manifest generation, typed routes plugin, and JSON-LD manifest ([4dcdc85](https://github.com/analogjs/analog/commit/4dcdc8562542ba2c93c8827f8dccb1e7422736dd))
- **router:** add typed route path utilities and validation error handling ([f4c63da](https://github.com/analogjs/analog/commit/f4c63dafdb3a990c21cb3be8d69a8092ff507e04))
- **router:** defineApiRoute with Standard Schema validation ([69873d0](https://github.com/analogjs/analog/commit/69873d0c2f77800de9174884a33fc7586b02a430))
- **router:** support for JSON-LD structured data ([38ff618](https://github.com/analogjs/analog/commit/38ff6180ff910f7a0e82421621c7b8e1af760833))
- **router:** typed navigation, params injection, and experimental APIs ([f7bc325](https://github.com/analogjs/analog/commit/f7bc32514268720f68d7d9ee9994fe627f796f73))
- **vite-plugin-nitro:** drop Vite <6, refactor plugin, and enhance sitemap ([76a55ea](https://github.com/analogjs/analog/commit/76a55eaf9182897a7c399b797dafb5cbd836e6ff))

# [3.0.0-alpha.13](https://github.com/analogjs/analog/compare/v3.0.0-alpha.12...v3.0.0-alpha.13) (2026-03-24)

### chore

- latest dependencies, include astro in builds, typescript v6 hygiene ([#2171](https://github.com/analogjs/analog/issues/2171)) ([1d35ba3](https://github.com/analogjs/analog/commit/1d35ba3fbca7f68a67b6b0acb9173d8064273242))

### BREAKING CHANGES

- The `marked` peer dependency in `@analogjs/platform` and `@analogjs/content` has been bumped from `^15.0.x` to `^17.0.5`, skipping the v16 major entirely.

BEFORE:

- Removed the CommonJS build — marked is now ESM-only.
- Minimum Node.js version raised to Node 20.

AFTER:

- `listItem` renderer signature simplified (child tokens are pre-rendered; the renderer receives a single text string instead of structured sub-tokens).
- A new `checkbox` token is emitted for task-list items.
- Loose list text tokens now use the `paragraph` type instead of `text`, which affects custom renderers that match on token type.

# [3.0.0-alpha.12](https://github.com/analogjs/analog/compare/v3.0.0-alpha.11...v3.0.0-alpha.12) (2026-03-23)

### Bug Fixes

- **content:** align md4x and content tests with local renderer APIs ([eff74be](https://github.com/analogjs/analog/commit/eff74be679b0e62410c1da362d2bc6be3867cf7d))

# [3.0.0-alpha.11](https://github.com/analogjs/analog/compare/v3.0.0-alpha.10...v3.0.0-alpha.11) (2026-03-23)

### Features

- **content:** add experimental content DevTools browser panel ([#2157](https://github.com/analogjs/analog/issues/2157)) ([d06a07a](https://github.com/analogjs/analog/commit/d06a07ae500dba4f5234865841906684af716331))
- **content:** add experimental md4x content rendering pipeline ([#2156](https://github.com/analogjs/analog/issues/2156)) ([da1d372](https://github.com/analogjs/analog/commit/da1d3728273fe1fb24c185c33ee418dd6876f312))

# [3.0.0-alpha.10](https://github.com/analogjs/analog/compare/v3.0.0-alpha.9...v3.0.0-alpha.10) (2026-03-23)

### Bug Fixes

- **content-plugin:** use type-only Tree import and update eslint config ([#2154](https://github.com/analogjs/analog/issues/2154)) ([aa42f02](https://github.com/analogjs/analog/commit/aa42f024d36c673e8dd9d2e1a268ee67ca038da0))
- **platform:** normalize route and content map keys to avoid absolute path leaks ([#2139](https://github.com/analogjs/analog/issues/2139)) ([9b06af1](https://github.com/analogjs/analog/commit/9b06af180526bbc3e4d4cf981545639d03b86bf8))
- **storybook-angular:** update preset for Vite 8 compatibility ([#2153](https://github.com/analogjs/analog/issues/2153)) ([61fbcf0](https://github.com/analogjs/analog/commit/61fbcf0a25be4c245696807d074141ac529bb5f4))
- **vite-plugin-angular:** forward OXC compilation API and fix transform lang ([#2152](https://github.com/analogjs/analog/issues/2152)) ([db054c9](https://github.com/analogjs/analog/commit/db054c97af813e2aa9333450f75626c7fab687e5))
- **vite-plugin-nitro:** build-output leak in Nitro renderer artifacts ([#2138](https://github.com/analogjs/analog/issues/2138)) ([464265e](https://github.com/analogjs/analog/commit/464265e339ac5286cb15ade950f23014a4b3ea57))
- **vite-plugin-nitro:** clean alias map, emptyOutDir, dev-server rebuild watcher, and node-web-bridge error handling ([#2141](https://github.com/analogjs/analog/issues/2141)) ([b95e39d](https://github.com/analogjs/analog/commit/b95e39da4e8e20312b358b37c5140cd41e6acfae))
- **vitest-angular:** use process.once to prevent listener accumulation ([#2143](https://github.com/analogjs/analog/issues/2143)) ([f434fd6](https://github.com/analogjs/analog/commit/f434fd62c3d85c1fc2dbfae89de65eff1fff3499))

### Features

- **content:** enhance content-file-resource and parse-raw-content-file with schema validation ([#2148](https://github.com/analogjs/analog/issues/2148)) ([94d274a](https://github.com/analogjs/analog/commit/94d274a66b166b93797eb01b19caa6b42259adfa))
- **platform:** simplify deps-plugin and fix shiki highlighter init ([#2150](https://github.com/analogjs/analog/issues/2150)) ([7cc36db](https://github.com/analogjs/analog/commit/7cc36db15113ecb27237524a5032437259a59326))
- **router:** add typed server primitives and TanStack Query integration ([#2149](https://github.com/analogjs/analog/issues/2149)) ([79f3e98](https://github.com/analogjs/analog/commit/79f3e98ba409ed96c3c836928db38256e1c7103e))

# [3.0.0-alpha.9](https://github.com/analogjs/analog/compare/v3.0.0-alpha.8...v3.0.0-alpha.9) (2026-03-20)

### Bug Fixes

- **astro-angular:** make Astro Angular builds work on Windows CI ([e45fb72](https://github.com/analogjs/analog/commit/e45fb72c3afe63cb6449df2ac50d7021507b86e3))
- **content:** make content packages build on Windows CI ([ea57af6](https://github.com/analogjs/analog/commit/ea57af69e81094e8f7df8fd069aaeda177a8a35b))
- fix overrides for nitropack ([0eb4274](https://github.com/analogjs/analog/commit/0eb42742857696c6c0843102af8eaeb1a930d64d))
- **nx-plugin:** make generator and build configs work on Windows CI ([c9102ae](https://github.com/analogjs/analog/commit/c9102aeb6a75729099e9fabddadf4616aea60d9a))
- **platform:** make platform builds work on Windows CI ([5a42fb8](https://github.com/analogjs/analog/commit/5a42fb8616f67e6ed11c6a23e02fb8d74c5e1273))
- replace @semantic-release/npm with replace-plugin for version bumps ([9c3e4f2](https://github.com/analogjs/analog/commit/9c3e4f2d55c294f5ac6560db118e64004d0654fe))
- **router:** make router builds work on Windows CI ([6576c6a](https://github.com/analogjs/analog/commit/6576c6ad0550b090ca2eaa896b5cd54d0c8a4fda))
- **storybook-angular:** make Storybook builds work on Windows CI ([5f46f59](https://github.com/analogjs/analog/commit/5f46f596e41c85360c72986bf64031664ee8e4d6))
- **vite-plugin-angular:** make Angular Vite packages load configs cross-platform ([4afab61](https://github.com/analogjs/analog/commit/4afab617588238d0fa1c36838bd44b466fb25885))
- **vite-plugin-nitro:** make Nitro plugin builds work on Windows CI ([8c6ff82](https://github.com/analogjs/analog/commit/8c6ff82376a1d0c2a89ad0577928df360c7a43c9))
- **vitest-angular:** make Vitest Angular packages work on Windows CI ([eb871bd](https://github.com/analogjs/analog/commit/eb871bd2a378a8bb0240e3ec1195bd7674e60efd))

# [3.0.0-alpha.8](https://github.com/analogjs/analog/compare/v3.0.0-alpha.7...v3.0.0-alpha.8) (2026-03-18)

### Features

- **platform:** align Vite 8 / Rolldown integration with native Vite APIs ([#2124](https://github.com/analogjs/analog/issues/2124)) ([cd6df36](https://github.com/analogjs/analog/commit/cd6df36ecf3c49847aad247dae750662ab8760de))

# [3.0.0-alpha.7](https://github.com/analogjs/analog/compare/v3.0.0-alpha.6...v3.0.0-alpha.7) (2026-03-17)

### Features

- OXC test downlevel, router exports, platform plugin ordering, build improvements ([#2117](https://github.com/analogjs/analog/issues/2117)) ([2044f7b](https://github.com/analogjs/analog/commit/2044f7bd4a784e86c7dbb2efc243ef03b3f82f26))

# [3.0.0-alpha.6](https://github.com/analogjs/analog/compare/v3.0.0-alpha.5...v3.0.0-alpha.6) (2026-03-17)

### Bug Fixes

- **astro-angular:** support astro v6 using vite environment api ([#2133](https://github.com/analogjs/analog/issues/2133)) ([e9fd9c6](https://github.com/analogjs/analog/commit/e9fd9c6134fa33aa0283bda7efb3c8f54cef15ab))
- fix build and unit tests ([dc6842c](https://github.com/analogjs/analog/commit/dc6842cd9ef79cc1274d92b908f25ec80bbca9d3))
- **router:** fix and add unit tests for route module invalidation on file changes ([b9325af](https://github.com/analogjs/analog/commit/b9325af0f0748c7a69610de5782e1fe12461164e))
- **vite-plugin-angular:** normalize paths across plugin & live reload ([#2126](https://github.com/analogjs/analog/issues/2126)) ([cc98bf7](https://github.com/analogjs/analog/commit/cc98bf727b181077c87a536f29d7128414d8904d))
- **vitest-angular:** support environment providers ([#2129](https://github.com/analogjs/analog/issues/2129)) ([a90aa12](https://github.com/analogjs/analog/commit/a90aa1272ed64d626386283ae7b9a09775a07287))

### Features

- **vite-plugin-angular:** working fileReplacements and liveReload for Angular Compilation API ([7adf8c1](https://github.com/analogjs/analog/commit/7adf8c18b7786047dc6156eb6c2eaeff0961e5f4))
- **vitest-angular:** add `teardown.destroyAfterEach` option and deprecate `browserMode` option ([#2054](https://github.com/analogjs/analog/issues/2054)) ([2fe2e1c](https://github.com/analogjs/analog/commit/2fe2e1c9304a933b0070fb2e28c8e92def68f077))

# [3.0.0-alpha.5](https://github.com/analogjs/analog/compare/v3.0.0-alpha.4...v3.0.0-alpha.5) (2026-03-17)

### Features

- add Vite 8 OXC config support to storybook and astro packages ([#2121](https://github.com/analogjs/analog/issues/2121)) ([62987d3](https://github.com/analogjs/analog/commit/62987d3b63cbf9d38d0106ca9a4f4fe4d004aec1))

# [3.0.0-alpha.4](https://github.com/analogjs/analog/compare/v3.0.0-alpha.3...v3.0.0-alpha.4) (2026-03-17)

### Bug Fixes

- **vite-plugin-nitro:** fail on invalid Vercel build output ([73dd7dd](https://github.com/analogjs/analog/commit/73dd7dd5929fbc0e36dc1bea66fadf6ef85e522c))

### Features

- **nx-plugin:** drop Tailwind v2/v3 support, require v4+ ([d9e607e](https://github.com/analogjs/analog/commit/d9e607eaf3cbeb7789298e059dc2e52667ba37dd))

# [3.0.0-alpha.3](https://github.com/analogjs/analog/compare/v3.0.0-alpha.2...v3.0.0-alpha.3) (2026-03-16)

### Bug Fixes

- add CLAUDE.md to reference AGENTS.md ([715ec17](https://github.com/analogjs/analog/commit/715ec17b69b8947a37a7d7761ff559533c510671))

# [3.0.0-alpha.2](https://github.com/analogjs/analog/compare/v3.0.0-alpha.1...v3.0.0-alpha.2) (2026-03-16)

### Bug Fixes

- **platform:** separate disabling highlighting from content discovery ([#2110](https://github.com/analogjs/analog/issues/2110)) ([618c42c](https://github.com/analogjs/analog/commit/618c42cf7bc859e552cb1a3b02c6092c18e99e21))
- **vite-plugin-angular:** ensure sequential compilation for client and ssr bundles ([#2109](https://github.com/analogjs/analog/issues/2109)) ([008bd1c](https://github.com/analogjs/analog/commit/008bd1c20daa4c16fe92da036e99219056da4ff3))

### Features

- update vite to stable v8.0.0 ([#2111](https://github.com/analogjs/analog/issues/2111)) ([cf35c65](https://github.com/analogjs/analog/commit/cf35c658a3966a514e95aa2c0e4c9c514999c4bd))

# [3.0.0-alpha.1](https://github.com/analogjs/analog/compare/v2.4.0-alpha.3...v3.0.0-alpha.1) (2026-03-11)

### Features

- release 3.0.0-alpha.1 ([9b02f44](https://github.com/analogjs/analog/commit/9b02f442ee5ce7be92ed326aa038b136a6bf9319))

### BREAKING CHANGES

- Nitro and h2 dependencies have been updated

BEFORE:

Nitro is on v2, h2 is on v1

AFTER:

Nitro is on v3, h2 is on v2

# [2.4.0-alpha.3](https://github.com/analogjs/analog/compare/v2.4.0-alpha.2...v2.4.0-alpha.3) (2026-03-11)

### Features

- bump package.json to 3.0.0-alpha ([19472aa](https://github.com/analogjs/analog/commit/19472aab8ab72e1834e902ae34449ffe402dea25))

# [2.4.0-alpha.2](https://github.com/analogjs/analog/compare/v2.4.0-alpha.1...v2.4.0-alpha.2) (2026-03-11)

### Features

- update Nitro to v3 alpha and h3 to v2 alpha ([bac5729](https://github.com/analogjs/analog/commit/bac57297068e978db01e6e8fda4c1173c4b950fe))

# [2.4.0-alpha.1](https://github.com/analogjs/analog/compare/v2.3.1...v2.4.0-alpha.1) (2026-03-10)

### Bug Fixes

- **platform:** allow using custom vite plugins for Angular compilation ([#2102](https://github.com/analogjs/analog/issues/2102)) ([8bb4fb4](https://github.com/analogjs/analog/commit/8bb4fb44c4ccb1a0d9c51dcd6fe8c9ab840f0e4e))
- **router:** use non-greedy regex for path normalization ([#2093](https://github.com/analogjs/analog/issues/2093)) ([fa5dd9b](https://github.com/analogjs/analog/commit/fa5dd9b7e6f9e245f5c6379f2f35ee35c7be75e3))
- update dependencies and package manager versions across projects ([#2106](https://github.com/analogjs/analog/issues/2106)) ([429536c](https://github.com/analogjs/analog/commit/429536c7e5f479aa06eb61a3df51cf4223e30e14)), closes [#2040](https://github.com/analogjs/analog/issues/2040)
- **vite-plugin-angular:** hash styleId to prevent filename exceeding max length ([#2090](https://github.com/analogjs/analog/issues/2090)) ([2aa2114](https://github.com/analogjs/analog/commit/2aa211479e16cc106f957d5e373ea3a1386abfc6))

### Features

- **content:** extract TOC to be property on contentFile ([#2091](https://github.com/analogjs/analog/issues/2091)) ([4e870cc](https://github.com/analogjs/analog/commit/4e870cc99e74c889743503522ae4c6f3be5d9247))

# [2.4.0-alpha.1](https://github.com/analogjs/analog/compare/v2.4.0-beta.4...v2.4.0-alpha.1) (2026-03-10)

### Bug Fixes

- update dependencies and package manager versions across projects ([#2106](https://github.com/analogjs/analog/issues/2106)) ([429536c](https://github.com/analogjs/analog/commit/429536c7e5f479aa06eb61a3df51cf4223e30e14)), closes [#2040](https://github.com/analogjs/analog/issues/2040)

# [2.4.0-beta.4](https://github.com/analogjs/analog/compare/v2.4.0-beta.3...v2.4.0-beta.4) (2026-03-05)

### Bug Fixes

- **platform:** allow using custom vite plugins for Angular compilation ([#2102](https://github.com/analogjs/analog/issues/2102)) ([8bb4fb4](https://github.com/analogjs/analog/commit/8bb4fb44c4ccb1a0d9c51dcd6fe8c9ab840f0e4e))

# [2.4.0-beta.3](https://github.com/analogjs/analog/compare/v2.4.0-beta.2...v2.4.0-beta.3) (2026-03-01)

### Bug Fixes

- **vite-plugin-angular:** use single ? for JIT style resolve suffix ([#2096](https://github.com/analogjs/analog/issues/2096)) ([7693930](https://github.com/analogjs/analog/commit/76939300492d60a6e4253499e85fa75dad6649d0))

# [2.4.0-beta.2](https://github.com/analogjs/analog/compare/v2.4.0-beta.1...v2.4.0-beta.2) (2026-03-01)

### Bug Fixes

- **router:** use non-greedy regex for path normalization ([#2093](https://github.com/analogjs/analog/issues/2093)) ([fa5dd9b](https://github.com/analogjs/analog/commit/fa5dd9b7e6f9e245f5c6379f2f35ee35c7be75e3))

# [2.4.0-beta.1](https://github.com/analogjs/analog/compare/v2.3.1-beta.1...v2.4.0-beta.1) (2026-02-27)

### Features

- **content:** extract TOC to be property on contentFile ([#2091](https://github.com/analogjs/analog/issues/2091)) ([4e870cc](https://github.com/analogjs/analog/commit/4e870cc99e74c889743503522ae4c6f3be5d9247))

## [2.3.1-beta.1](https://github.com/analogjs/analog/compare/v2.3.0...v2.3.1-beta.1) (2026-02-27)

### Bug Fixes

- **vite-plugin-angular:** hash styleId to prevent filename exceeding max length ([#2090](https://github.com/analogjs/analog/issues/2090)) ([2aa2114](https://github.com/analogjs/analog/commit/2aa211479e16cc106f957d5e373ea3a1386abfc6))

# [2.3.0](https://github.com/analogjs/analog/compare/v2.2.3...v2.3.0) (2026-02-25)

### Bug Fixes

- add dependsOn to astro-angular build ([1a6182d](https://github.com/analogjs/analog/commit/1a6182d311e6235a6b1d3ae2e6a3dfa37697ee46))
- build before publish ([432ffa6](https://github.com/analogjs/analog/commit/432ffa6a987c679bb7eea45f5c6fa7eb235dc286))
- bump build ([1c61fbc](https://github.com/analogjs/analog/commit/1c61fbc289a079a2ef5e3ce65dce9c7e9f2a7fed))
- publish from workflow ([390dd74](https://github.com/analogjs/analog/commit/390dd747f2d2e341260ac20d57f2b7d4057e371c))
- remove npm token from semantic release ([ba42f16](https://github.com/analogjs/analog/commit/ba42f16842772315e61e7ea29608c9df42504c97))
- remove npm token publishing ([1c490ad](https://github.com/analogjs/analog/commit/1c490ad360733095e56abd9be97f59f81322714a))
- revert back to semantic release ([ea10b1b](https://github.com/analogjs/analog/commit/ea10b1b7caa573ef65b7796ab81796073fc6183b))
- **storybook-angular): revert "fix(storybook-angular:** add missing applyDecorators to render annotaions" ([#2088](https://github.com/analogjs/analog/issues/2088)) ([86e2a6a](https://github.com/analogjs/analog/commit/86e2a6a4c30aa7ab2d469bd18db32b0ec7daca44))
- **storybook-angular:** add missing applyDecorators to render annotaions ([#2086](https://github.com/analogjs/analog/issues/2086)) ([9a14163](https://github.com/analogjs/analog/commit/9a141638ad674e4b5356ed6a0120f41d8ac90f18))
- **storybook-angular:** add missing await to storybook-angular preset core ([#2081](https://github.com/analogjs/analog/issues/2081)) ([352870a](https://github.com/analogjs/analog/commit/352870a86ca8dd08446b8538e04487e64398d0f4))
- **storybook-angular:** resolve experimentalZoneless in Vitest path ([#2059](https://github.com/analogjs/analog/issues/2059)) ([447dad2](https://github.com/analogjs/analog/commit/447dad2129f8840bb279d1e1eda6e838bca0d8da))
- update implicit dependencies for build ([cfb0abc](https://github.com/analogjs/analog/commit/cfb0abc5b0be91dc498f443778e5fa1bef95a2c3))
- update node setup in release workflow ([5bd0923](https://github.com/analogjs/analog/commit/5bd0923d965dcea4fda160cdde8aab9b61601a76))
- update node version ([4aaa6bd](https://github.com/analogjs/analog/commit/4aaa6bdb79e1909b1b8671a6cda7312a190e9082))
- **vite-plugin-angular:** add missing tinyglobby dependency ([#2069](https://github.com/analogjs/analog/issues/2069)) ([8661cb6](https://github.com/analogjs/analog/commit/8661cb6ab3754c05ed3b38a268570cd92dfd7147))
- **vitest-angular:** add missing zone.js optional peer dependency ([#2071](https://github.com/analogjs/analog/issues/2071)) ([88a1a55](https://github.com/analogjs/analog/commit/88a1a55825e715842e28d810894fa86986c1b1e4))
- **vitest-angular:** fix setupTestBed's providers option ([#2072](https://github.com/analogjs/analog/issues/2072)) ([2e7a02f](https://github.com/analogjs/analog/commit/2e7a02f4f541b8c5a02a0f5e9f7f0b7ad354f087))

### Features

- **router:** support optional catch all routes ([#2043](https://github.com/analogjs/analog/issues/2043)) ([ba9fc09](https://github.com/analogjs/analog/commit/ba9fc09fdd293d338299d949cadbfdc8137677e8))
- **vite-plugin-nitro:** add option for markdown source output alongside prerendered routes ([#2082](https://github.com/analogjs/analog/issues/2082)) ([c15d20b](https://github.com/analogjs/analog/commit/c15d20b9887008fda7714437280dbfc1bb66b336))
- **vitest-angular:** add setup schematic and ng-add support ([#2056](https://github.com/analogjs/analog/issues/2056)) ([cc26771](https://github.com/analogjs/analog/commit/cc26771aa72cb2a38c2fb7ca070840eccf1e7951))

# [2.3.0-beta.18](https://github.com/analogjs/analog/compare/v2.3.0-beta.17...v2.3.0-beta.18) (2026-02-25)

### Bug Fixes

- **storybook-angular): revert "fix(storybook-angular:** add missing applyDecorators to render annotaions" ([#2088](https://github.com/analogjs/analog/issues/2088)) ([86e2a6a](https://github.com/analogjs/analog/commit/86e2a6a4c30aa7ab2d469bd18db32b0ec7daca44))

# [2.3.0-beta.17](https://github.com/analogjs/analog/compare/v2.3.0-beta.16...v2.3.0-beta.17) (2026-02-24)

### Bug Fixes

- **storybook-angular:** add missing applyDecorators to render annotaions ([#2086](https://github.com/analogjs/analog/issues/2086)) ([9a14163](https://github.com/analogjs/analog/commit/9a141638ad674e4b5356ed6a0120f41d8ac90f18))

# [2.3.0-beta.16](https://github.com/analogjs/analog/compare/v2.3.0-beta.15...v2.3.0-beta.16) (2026-02-24)

### Features

- **router:** support optional catch all routes ([#2043](https://github.com/analogjs/analog/issues/2043)) ([ba9fc09](https://github.com/analogjs/analog/commit/ba9fc09fdd293d338299d949cadbfdc8137677e8))

# [2.3.0-beta.15](https://github.com/analogjs/analog/compare/v2.3.0-beta.14...v2.3.0-beta.15) (2026-02-22)

### Features

- **vite-plugin-nitro:** add option for markdown source output alongside prerendered routes ([#2082](https://github.com/analogjs/analog/issues/2082)) ([c15d20b](https://github.com/analogjs/analog/commit/c15d20b9887008fda7714437280dbfc1bb66b336))

# [2.3.0-beta.14](https://github.com/analogjs/analog/compare/v2.3.0-beta.13...v2.3.0-beta.14) (2026-02-22)

### Bug Fixes

- **storybook-angular:** add missing await to storybook-angular preset core ([#2081](https://github.com/analogjs/analog/issues/2081)) ([352870a](https://github.com/analogjs/analog/commit/352870a86ca8dd08446b8538e04487e64398d0f4))

# [2.3.0-beta.13](https://github.com/analogjs/analog/compare/v2.3.0-beta.12...v2.3.0-beta.13) (2026-02-18)

### Bug Fixes

- **vitest-angular:** add missing zone.js optional peer dependency ([#2071](https://github.com/analogjs/analog/issues/2071)) ([88a1a55](https://github.com/analogjs/analog/commit/88a1a55825e715842e28d810894fa86986c1b1e4))

# [2.3.0-beta.12](https://github.com/analogjs/analog/compare/v2.3.0-beta.11...v2.3.0-beta.12) (2026-02-18)

### Bug Fixes

- revert back to semantic release ([ea10b1b](https://github.com/analogjs/analog/commit/ea10b1b7caa573ef65b7796ab81796073fc6183b))
- update node setup in release workflow ([5bd0923](https://github.com/analogjs/analog/commit/5bd0923d965dcea4fda160cdde8aab9b61601a76))
- update node version ([4aaa6bd](https://github.com/analogjs/analog/commit/4aaa6bdb79e1909b1b8671a6cda7312a190e9082))

# [2.3.0-beta.11](https://github.com/analogjs/analog/compare/v2.3.0-beta.10...v2.3.0-beta.11) (2026-02-17)

### Bug Fixes

- build before publish ([432ffa6](https://github.com/analogjs/analog/commit/432ffa6a987c679bb7eea45f5c6fa7eb235dc286))

# [2.3.0-beta.10](https://github.com/analogjs/analog/compare/v2.3.0-beta.9...v2.3.0-beta.10) (2026-02-17)

### Bug Fixes

- publish from workflow ([390dd74](https://github.com/analogjs/analog/commit/390dd747f2d2e341260ac20d57f2b7d4057e371c))

# [2.3.0-beta.9](https://github.com/analogjs/analog/compare/v2.3.0-beta.8...v2.3.0-beta.9) (2026-02-17)

### Bug Fixes

- remove npm token from semantic release ([ba42f16](https://github.com/analogjs/analog/commit/ba42f16842772315e61e7ea29608c9df42504c97))

# [2.3.0-beta.8](https://github.com/analogjs/analog/compare/v2.3.0-beta.7...v2.3.0-beta.8) (2026-02-17)

### Bug Fixes

- remove npm token publishing ([1c490ad](https://github.com/analogjs/analog/commit/1c490ad360733095e56abd9be97f59f81322714a))

# [2.3.0-beta.7](https://github.com/analogjs/analog/compare/v2.3.0-beta.6...v2.3.0-beta.7) (2026-02-17)

### Bug Fixes

- **vite-plugin-angular:** add missing tinyglobby dependency ([#2069](https://github.com/analogjs/analog/issues/2069)) ([8661cb6](https://github.com/analogjs/analog/commit/8661cb6ab3754c05ed3b38a268570cd92dfd7147))

# [2.3.0-beta.6](https://github.com/analogjs/analog/compare/v2.3.0-beta.5...v2.3.0-beta.6) (2026-02-17)

### Bug Fixes

- **vitest-angular:** fix setupTestBed's providers option ([#2072](https://github.com/analogjs/analog/issues/2072)) ([2e7a02f](https://github.com/analogjs/analog/commit/2e7a02f4f541b8c5a02a0f5e9f7f0b7ad354f087))

# [2.3.0-beta.5](https://github.com/analogjs/analog/compare/v2.3.0-beta.4...v2.3.0-beta.5) (2026-02-10)

### Bug Fixes

- bump build ([1c61fbc](https://github.com/analogjs/analog/commit/1c61fbc289a079a2ef5e3ce65dce9c7e9f2a7fed))

# [2.3.0-beta.4](https://github.com/analogjs/analog/compare/v2.3.0-beta.3...v2.3.0-beta.4) (2026-02-10)

### Bug Fixes

- add dependsOn to astro-angular build ([1a6182d](https://github.com/analogjs/analog/commit/1a6182d311e6235a6b1d3ae2e6a3dfa37697ee46))

# [2.3.0-beta.3](https://github.com/analogjs/analog/compare/v2.3.0-beta.2...v2.3.0-beta.3) (2026-02-10)

### Bug Fixes

- update implicit dependencies for build ([cfb0abc](https://github.com/analogjs/analog/commit/cfb0abc5b0be91dc498f443778e5fa1bef95a2c3))

# [2.3.0-beta.2](https://github.com/analogjs/analog/compare/v2.3.0-beta.1...v2.3.0-beta.2) (2026-02-10)

### Bug Fixes

- **storybook-angular:** resolve experimentalZoneless in Vitest path ([#2059](https://github.com/analogjs/analog/issues/2059)) ([447dad2](https://github.com/analogjs/analog/commit/447dad2129f8840bb279d1e1eda6e838bca0d8da))

# [2.3.0-beta.1](https://github.com/analogjs/analog/compare/v2.2.3...v2.3.0-beta.1) (2026-02-07)

### Features

- **vitest-angular:** add setup schematic and ng-add support ([#2056](https://github.com/analogjs/analog/issues/2056)) ([cc26771](https://github.com/analogjs/analog/commit/cc26771aa72cb2a38c2fb7ca070840eccf1e7951))

## [2.2.3](https://github.com/analogjs/analog/compare/v2.2.2...v2.2.3) (2026-01-29)

### Bug Fixes

- **content:** allow retrieving content file resource by slug ([#2051](https://github.com/analogjs/analog/issues/2051)) ([5ac1013](https://github.com/analogjs/analog/commit/5ac101396c73856e52a1fb888c55eacd54abd62a))
- **content:** export content loader tokens for custom content list/file ([#2050](https://github.com/analogjs/analog/issues/2050)) ([e45f189](https://github.com/analogjs/analog/commit/e45f1894cb8ba204481df7bd1d17d133639370c4))
- **vite-plugin-nitro:** trigger environment builds before server build ([#2048](https://github.com/analogjs/analog/issues/2048)) ([3dd3755](https://github.com/analogjs/analog/commit/3dd375532d4f830ab5e04e970b4c1f869f99abcc))

## [2.2.3-beta.3](https://github.com/analogjs/analog/compare/v2.2.3-beta.2...v2.2.3-beta.3) (2026-01-27)

### Bug Fixes

- **content:** allow retrieving content file resource by slug ([#2051](https://github.com/analogjs/analog/issues/2051)) ([5ac1013](https://github.com/analogjs/analog/commit/5ac101396c73856e52a1fb888c55eacd54abd62a))

## [2.2.3-beta.2](https://github.com/analogjs/analog/compare/v2.2.3-beta.1...v2.2.3-beta.2) (2026-01-27)

### Bug Fixes

- **content:** export content loader tokens for custom content list/file ([#2050](https://github.com/analogjs/analog/issues/2050)) ([e45f189](https://github.com/analogjs/analog/commit/e45f1894cb8ba204481df7bd1d17d133639370c4))

## [2.2.3-beta.1](https://github.com/analogjs/analog/compare/v2.2.2...v2.2.3-beta.1) (2026-01-25)

### Bug Fixes

- **vite-plugin-nitro:** trigger environment builds before server build ([#2048](https://github.com/analogjs/analog/issues/2048)) ([3dd3755](https://github.com/analogjs/analog/commit/3dd375532d4f830ab5e04e970b4c1f869f99abcc))

## [2.2.2](https://github.com/analogjs/analog/compare/v2.2.1...v2.2.2) (2026-01-14)

### Bug Fixes

- **storybook-angular:** use vite config root when angularBuilderContext unavailable ([#2033](https://github.com/analogjs/analog/issues/2033)) ([76cfb94](https://github.com/analogjs/analog/commit/76cfb948c2571bf21522d185d4dc43fa4e4c121e))

## [2.2.2-beta.1](https://github.com/analogjs/analog/compare/v2.2.1...v2.2.2-beta.1) (2026-01-08)

### Bug Fixes

- **storybook-angular:** use vite config root when angularBuilderContext unavailable ([#2033](https://github.com/analogjs/analog/issues/2033)) ([76cfb94](https://github.com/analogjs/analog/commit/76cfb948c2571bf21522d185d4dc43fa4e4c121e))

## [2.2.1](https://github.com/analogjs/analog/compare/v2.2.0...v2.2.1) (2026-01-05)

### Bug Fixes

- **nx-plugin:** add @nx/vite for Nx workspaces ([08ba372](https://github.com/analogjs/analog/commit/08ba372257044890aa2f90bff8898c293b15dba5))
- **nx-plugin:** add @nx/vite to preset packages ([0aca507](https://github.com/analogjs/analog/commit/0aca507648fb28e1d77a2902ab10299856270e11))
- **nx-plugin:** skip installing Vitest packages when skipped during migration ([#2017](https://github.com/analogjs/analog/issues/2017)) ([a573684](https://github.com/analogjs/analog/commit/a57368484ca8632f325d966964dae07055e43dcb))
- **storybook-angular:** resolve relative styles from project root ([#2025](https://github.com/analogjs/analog/issues/2025)) ([33e7b6c](https://github.com/analogjs/analog/commit/33e7b6cf19a51b49774b7405cec1abed494d46f7))
- **vite-plugin-angular:** improve compatibility with older TypeScript versions ([#2021](https://github.com/analogjs/analog/issues/2021)) ([aab2f2a](https://github.com/analogjs/analog/commit/aab2f2a4e7297bc1c86b7f185efe204c4592a828))
- **vite-plugin-angular:** process styles in jit mode instead of returning raw output ([#2024](https://github.com/analogjs/analog/issues/2024)) ([bcb6da9](https://github.com/analogjs/analog/commit/bcb6da9f6d112fe174e90a390235eb5adf14982e))
- **vitest-angular:** ensure setupTestBed defaults merge ([#2019](https://github.com/analogjs/analog/issues/2019)) ([f36339f](https://github.com/analogjs/analog/commit/f36339ff9835b04f6137b1a235ec2f35157293d7))

## [2.2.1-beta.6](https://github.com/analogjs/analog/compare/v2.2.1-beta.5...v2.2.1-beta.6) (2025-12-19)

### Bug Fixes

- **storybook-angular:** resolve relative styles from project root ([#2025](https://github.com/analogjs/analog/issues/2025)) ([33e7b6c](https://github.com/analogjs/analog/commit/33e7b6cf19a51b49774b7405cec1abed494d46f7))

## [2.2.1-beta.5](https://github.com/analogjs/analog/compare/v2.2.1-beta.4...v2.2.1-beta.5) (2025-12-19)

### Bug Fixes

- **vite-plugin-angular:** process styles in jit mode instead of returning raw output ([#2024](https://github.com/analogjs/analog/issues/2024)) ([bcb6da9](https://github.com/analogjs/analog/commit/bcb6da9f6d112fe174e90a390235eb5adf14982e))

## [2.2.1-beta.4](https://github.com/analogjs/analog/compare/v2.2.1-beta.3...v2.2.1-beta.4) (2025-12-19)

### Bug Fixes

- **vite-plugin-angular:** improve compatibility with older TypeScript versions ([#2021](https://github.com/analogjs/analog/issues/2021)) ([aab2f2a](https://github.com/analogjs/analog/commit/aab2f2a4e7297bc1c86b7f185efe204c4592a828))
- **vitest-angular:** ensure setupTestBed defaults merge ([#2019](https://github.com/analogjs/analog/issues/2019)) ([f36339f](https://github.com/analogjs/analog/commit/f36339ff9835b04f6137b1a235ec2f35157293d7))

## [2.2.1-beta.3](https://github.com/analogjs/analog/compare/v2.2.1-beta.2...v2.2.1-beta.3) (2025-12-18)

### Bug Fixes

- **nx-plugin:** add @nx/vite for Nx workspaces ([08ba372](https://github.com/analogjs/analog/commit/08ba372257044890aa2f90bff8898c293b15dba5))

## [2.2.1-beta.2](https://github.com/analogjs/analog/compare/v2.2.1-beta.1...v2.2.1-beta.2) (2025-12-18)

### Bug Fixes

- **nx-plugin:** add @nx/vite to preset packages ([0aca507](https://github.com/analogjs/analog/commit/0aca507648fb28e1d77a2902ab10299856270e11))

## [2.2.1-beta.1](https://github.com/analogjs/analog/compare/v2.2.0...v2.2.1-beta.1) (2025-12-18)

### Bug Fixes

- **nx-plugin:** skip installing Vitest packages when skipped during migration ([#2017](https://github.com/analogjs/analog/issues/2017)) ([a573684](https://github.com/analogjs/analog/commit/a57368484ca8632f325d966964dae07055e43dcb))

# [2.2.0](https://github.com/analogjs/analog/compare/v2.1.3...v2.2.0) (2025-12-16)

### Bug Fixes

- **create-analog:** remove angular-devkit/build-angular from devDependencies ([ada2ecc](https://github.com/analogjs/analog/commit/ada2ecc7fddf8247472b30439d15ba014eb4df30))
- **nx-plugin:** adjust Vitest version for Angular v20 ([c4b2ea7](https://github.com/analogjs/analog/commit/c4b2ea77c757ebd1aa6c17ff5e3aaab96d239fb3))
- **nx-plugin:** pass Nx version for package version detection ([42a9630](https://github.com/analogjs/analog/commit/42a963025bd31cc6279e9d135d7cd7cce894e00c))
- **storybook-angular:** creates config.plugin array when undefined ([#1998](https://github.com/analogjs/analog/issues/1998)) ([0dd147c](https://github.com/analogjs/analog/commit/0dd147c4f764dbaa2c82a04e887b3ecad91d1e1a))
- support canary Nx releases ([664b1a2](https://github.com/analogjs/analog/commit/664b1a27d86acbc53c71d4ab2fedbf0e1a12040f))
- **vitest-angular:** reset TestBed between tests ([6f704b0](https://github.com/analogjs/analog/commit/6f704b0146303f6804ca0be1e4af959b1b70e0e4)), closes [#1994](https://github.com/analogjs/analog/issues/1994)

### Features

- add itemprop meta tag support to MetaTag types ([543b351](https://github.com/analogjs/analog/commit/543b35196da5f07676c2e065a6d6a108b846638c))
- add itemprop meta tag support to parent and child meta tag values ([830a50f](https://github.com/analogjs/analog/commit/830a50fe72dc3a58eddb6431581fe2169f99a36e))
- add support for Vite 8.x releases ([#1989](https://github.com/analogjs/analog/issues/1989)) ([fd4031e](https://github.com/analogjs/analog/commit/fd4031e49efb4f12e9cb874055c0cfb4ef012fb9))
- **storybook-angular:** allows setting tsconfig via framework options ([#1999](https://github.com/analogjs/analog/issues/1999)) ([cbd358d](https://github.com/analogjs/analog/commit/cbd358dd7c28d5f9c1212c428af77f44a2bd5498))
- **vite-plugin-angular:** improve dev/build performance with caches and plugin optimizations ([#1987](https://github.com/analogjs/analog/issues/1987)) ([47ed20f](https://github.com/analogjs/analog/commit/47ed20f17bd42502c6d9845361a61556f7fdd2ae))
- **vitest-angular:** added support for browser mode preview ([#2012](https://github.com/analogjs/analog/issues/2012)) ([dc27af2](https://github.com/analogjs/analog/commit/dc27af22c5f251d2bb583476fcb953c7fe9cc5e4))

### Performance Improvements

- **vite-plugin-angular:** apply transform filter to plugins ([#2011](https://github.com/analogjs/analog/issues/2011)) ([0bfe92d](https://github.com/analogjs/analog/commit/0bfe92d4ec2a5422b9decec09c54f045fac8c135))
- **vite-plugin-angular:** pass modified files for incremental compilation ([#2010](https://github.com/analogjs/analog/issues/2010)) ([7cb7970](https://github.com/analogjs/analog/commit/7cb797067f2df37b7f884cac6f6b211e88d2e662))
- **vite-plugin-angular:** re-use builder between compilations ([#1990](https://github.com/analogjs/analog/issues/1990)) ([e4ae778](https://github.com/analogjs/analog/commit/e4ae7787ece34443d6cbe8b77050ea94447a97e0))

# [2.2.0-beta.14](https://github.com/analogjs/analog/compare/v2.2.0-beta.13...v2.2.0-beta.14) (2025-12-15)

### Bug Fixes

- support canary Nx releases ([664b1a2](https://github.com/analogjs/analog/commit/664b1a27d86acbc53c71d4ab2fedbf0e1a12040f))

# [2.2.0-beta.13](https://github.com/analogjs/analog/compare/v2.2.0-beta.12...v2.2.0-beta.13) (2025-12-15)

### Features

- **vitest-angular:** added support for browser mode preview ([#2012](https://github.com/analogjs/analog/issues/2012)) ([dc27af2](https://github.com/analogjs/analog/commit/dc27af22c5f251d2bb583476fcb953c7fe9cc5e4))

# [2.2.0-beta.12](https://github.com/analogjs/analog/compare/v2.2.0-beta.11...v2.2.0-beta.12) (2025-12-13)

### Bug Fixes

- **create-analog:** remove angular-devkit/build-angular from devDependencies ([ada2ecc](https://github.com/analogjs/analog/commit/ada2ecc7fddf8247472b30439d15ba014eb4df30))

# [2.2.0-beta.11](https://github.com/analogjs/analog/compare/v2.2.0-beta.10...v2.2.0-beta.11) (2025-12-13)

### Performance Improvements

- **vite-plugin-angular:** apply transform filter to plugins ([#2011](https://github.com/analogjs/analog/issues/2011)) ([0bfe92d](https://github.com/analogjs/analog/commit/0bfe92d4ec2a5422b9decec09c54f045fac8c135))

# [2.2.0-beta.10](https://github.com/analogjs/analog/compare/v2.2.0-beta.9...v2.2.0-beta.10) (2025-12-13)

### Performance Improvements

- **vite-plugin-angular:** pass modified files for incremental compilation ([#2010](https://github.com/analogjs/analog/issues/2010)) ([7cb7970](https://github.com/analogjs/analog/commit/7cb797067f2df37b7f884cac6f6b211e88d2e662))

# [2.2.0-beta.9](https://github.com/analogjs/analog/compare/v2.2.0-beta.8...v2.2.0-beta.9) (2025-12-11)

### Features

- **storybook-angular:** allows setting tsconfig via framework options ([#1999](https://github.com/analogjs/analog/issues/1999)) ([cbd358d](https://github.com/analogjs/analog/commit/cbd358dd7c28d5f9c1212c428af77f44a2bd5498))

# [2.2.0-beta.8](https://github.com/analogjs/analog/compare/v2.2.0-beta.7...v2.2.0-beta.8) (2025-12-10)

### Bug Fixes

- **nx-plugin:** pass Nx version for package version detection ([42a9630](https://github.com/analogjs/analog/commit/42a963025bd31cc6279e9d135d7cd7cce894e00c))

# [2.2.0-beta.7](https://github.com/analogjs/analog/compare/v2.2.0-beta.6...v2.2.0-beta.7) (2025-12-09)

### Bug Fixes

- **nx-plugin:** adjust Vitest version for Angular v20 ([c4b2ea7](https://github.com/analogjs/analog/commit/c4b2ea77c757ebd1aa6c17ff5e3aaab96d239fb3))

# [2.2.0-beta.6](https://github.com/analogjs/analog/compare/v2.2.0-beta.5...v2.2.0-beta.6) (2025-12-08)

### Bug Fixes

- **storybook-angular:** creates config.plugin array when undefined ([#1998](https://github.com/analogjs/analog/issues/1998)) ([0dd147c](https://github.com/analogjs/analog/commit/0dd147c4f764dbaa2c82a04e887b3ecad91d1e1a))

# [2.2.0-beta.5](https://github.com/analogjs/analog/compare/v2.2.0-beta.4...v2.2.0-beta.5) (2025-12-08)

### Bug Fixes

- **vitest-angular:** reset TestBed between tests ([6f704b0](https://github.com/analogjs/analog/commit/6f704b0146303f6804ca0be1e4af959b1b70e0e4)), closes [#1994](https://github.com/analogjs/analog/issues/1994)

# [2.2.0-beta.4](https://github.com/analogjs/analog/compare/v2.2.0-beta.3...v2.2.0-beta.4) (2025-12-07)

### Features

- add itemprop meta tag support to MetaTag types ([543b351](https://github.com/analogjs/analog/commit/543b35196da5f07676c2e065a6d6a108b846638c))
- add itemprop meta tag support to parent and child meta tag values ([830a50f](https://github.com/analogjs/analog/commit/830a50fe72dc3a58eddb6431581fe2169f99a36e))

# [2.2.0-beta.3](https://github.com/analogjs/analog/compare/v2.2.0-beta.2...v2.2.0-beta.3) (2025-12-05)

### Performance Improvements

- **vite-plugin-angular:** re-use builder between compilations ([#1990](https://github.com/analogjs/analog/issues/1990)) ([e4ae778](https://github.com/analogjs/analog/commit/e4ae7787ece34443d6cbe8b77050ea94447a97e0))

# [2.2.0-beta.2](https://github.com/analogjs/analog/compare/v2.2.0-beta.1...v2.2.0-beta.2) (2025-12-03)

### Features

- add support for Vite 8.x releases ([#1989](https://github.com/analogjs/analog/issues/1989)) ([fd4031e](https://github.com/analogjs/analog/commit/fd4031e49efb4f12e9cb874055c0cfb4ef012fb9))

# [2.2.0-beta.1](https://github.com/analogjs/analog/compare/v2.1.2...v2.2.0-beta.1) (2025-12-02)

### Features

- **vite-plugin-angular:** improve dev/build performance with caches and plugin optimizations ([#1987](https://github.com/analogjs/analog/issues/1987)) ([47ed20f](https://github.com/analogjs/analog/commit/47ed20f17bd42502c6d9845361a61556f7fdd2ae))

## [2.1.3](https://github.com/analogjs/analog/compare/v2.1.2...v2.1.3) (2025-12-08)

### Bug Fixes

- **vitest-angular:** reset TestBed between tests ([a8d9be0](https://github.com/analogjs/analog/commit/a8d9be0996574d074a9f144f1e1436dc3a2b571f)), closes [#1994](https://github.com/analogjs/analog/issues/1994)

## [2.1.2](https://github.com/analogjs/analog/compare/v2.1.1...v2.1.2) (2025-12-01)

### Bug Fixes

- **platform:** remove @analogjs/content import from bundle when not used ([#1985](https://github.com/analogjs/analog/issues/1985)) ([29e4744](https://github.com/analogjs/analog/commit/29e4744f33be16bdc1c5f337e220ec1c005d0183))
- **vite-plugin-nitro:** update xmlbuilder2@^4.0.1 ([#1982](https://github.com/analogjs/analog/issues/1982)) ([0bb32a6](https://github.com/analogjs/analog/commit/0bb32a6f5aa0853f14b81810a827d09317211c51))

## [2.1.2-beta.2](https://github.com/analogjs/analog/compare/v2.1.2-beta.1...v2.1.2-beta.2) (2025-12-01)

### Bug Fixes

- **platform:** remove @analogjs/content import from bundle when not used ([#1985](https://github.com/analogjs/analog/issues/1985)) ([29e4744](https://github.com/analogjs/analog/commit/29e4744f33be16bdc1c5f337e220ec1c005d0183))

## [2.1.2-beta.1](https://github.com/analogjs/analog/compare/v2.1.1...v2.1.2-beta.1) (2025-11-27)

### Bug Fixes

- **vite-plugin-nitro:** update xmlbuilder2@^4.0.1 ([#1982](https://github.com/analogjs/analog/issues/1982)) ([0bb32a6](https://github.com/analogjs/analog/commit/0bb32a6f5aa0853f14b81810a827d09317211c51))

## [2.1.1](https://github.com/analogjs/analog/compare/v2.1.0...v2.1.1) (2025-11-25)

### Bug Fixes

- **create-analog:** update blog template to zoneless ([#1977](https://github.com/analogjs/analog/issues/1977)) ([a15835f](https://github.com/analogjs/analog/commit/a15835fd3327fc4676a09347cf1d6d711d5619c7))
- **nx-plugin:** add @angular-devkit/core,rxjs to install ([#1971](https://github.com/analogjs/analog/issues/1971)) ([6247409](https://github.com/analogjs/analog/commit/62474099af210709cf0e05e0bca2514e12475d0a))
- **nx-plugin:** adjust migrations to Analog for Angular v21 ([#1968](https://github.com/analogjs/analog/issues/1968)) ([eb96db6](https://github.com/analogjs/analog/commit/eb96db6d124c896edf92717b3639c6e5993029cb))
- **vite-plugin-angular:** allow opt-in for Angular CDK transforms ([#1978](https://github.com/analogjs/analog/issues/1978)) ([72abf2e](https://github.com/analogjs/analog/commit/72abf2e6b3933839d31f464f790468db39376300))
- **vite-plugin-nitro:** add SSR renderer alias to env API builds ([#1974](https://github.com/analogjs/analog/issues/1974)) ([5d6577c](https://github.com/analogjs/analog/commit/5d6577c37eb3ddf43092d51453eccd4ebdbdba29))
- **vite-plugin-nitro:** configure default Netlify functions output directory ([#1975](https://github.com/analogjs/analog/issues/1975)) ([5600b77](https://github.com/analogjs/analog/commit/5600b77d9424c34988acc96f66a4e71f7b1dd143))
- **vite-plugin-nitro:** use virtual files for SSR/client renderers ([#1972](https://github.com/analogjs/analog/issues/1972)) ([2065eea](https://github.com/analogjs/analog/commit/2065eeaa9adc63143ae3636df80851f46e417257))

## [2.1.1-beta.7](https://github.com/analogjs/analog/compare/v2.1.1-beta.6...v2.1.1-beta.7) (2025-11-25)

### Bug Fixes

- **vite-plugin-angular:** allow opt-in for Angular CDK transforms ([#1978](https://github.com/analogjs/analog/issues/1978)) ([72abf2e](https://github.com/analogjs/analog/commit/72abf2e6b3933839d31f464f790468db39376300))

## [2.1.1-beta.6](https://github.com/analogjs/analog/compare/v2.1.1-beta.5...v2.1.1-beta.6) (2025-11-25)

### Bug Fixes

- **create-analog:** update blog template to zoneless ([#1977](https://github.com/analogjs/analog/issues/1977)) ([a15835f](https://github.com/analogjs/analog/commit/a15835fd3327fc4676a09347cf1d6d711d5619c7))

## [2.1.1-beta.5](https://github.com/analogjs/analog/compare/v2.1.1-beta.4...v2.1.1-beta.5) (2025-11-25)

### Bug Fixes

- **vite-plugin-nitro:** configure default Netlify functions output directory ([#1975](https://github.com/analogjs/analog/issues/1975)) ([5600b77](https://github.com/analogjs/analog/commit/5600b77d9424c34988acc96f66a4e71f7b1dd143))

## [2.1.1-beta.4](https://github.com/analogjs/analog/compare/v2.1.1-beta.3...v2.1.1-beta.4) (2025-11-24)

### Bug Fixes

- **vite-plugin-nitro:** add SSR renderer alias to env API builds ([#1974](https://github.com/analogjs/analog/issues/1974)) ([5d6577c](https://github.com/analogjs/analog/commit/5d6577c37eb3ddf43092d51453eccd4ebdbdba29))

## [2.1.1-beta.3](https://github.com/analogjs/analog/compare/v2.1.1-beta.2...v2.1.1-beta.3) (2025-11-23)

### Bug Fixes

- **vite-plugin-nitro:** use virtual files for SSR/client renderers ([#1972](https://github.com/analogjs/analog/issues/1972)) ([2065eea](https://github.com/analogjs/analog/commit/2065eeaa9adc63143ae3636df80851f46e417257))

## [2.1.1-beta.2](https://github.com/analogjs/analog/compare/v2.1.1-beta.1...v2.1.1-beta.2) (2025-11-23)

### Bug Fixes

- **nx-plugin:** add @angular-devkit/core,rxjs to install ([#1971](https://github.com/analogjs/analog/issues/1971)) ([6247409](https://github.com/analogjs/analog/commit/62474099af210709cf0e05e0bca2514e12475d0a))

## [2.1.1-beta.1](https://github.com/analogjs/analog/compare/v2.1.0...v2.1.1-beta.1) (2025-11-20)

### Bug Fixes

- **nx-plugin:** adjust migrations to Analog for Angular v21 ([#1968](https://github.com/analogjs/analog/issues/1968)) ([eb96db6](https://github.com/analogjs/analog/commit/eb96db6d124c896edf92717b3639c6e5993029cb))

# [2.1.0](https://github.com/analogjs/analog/compare/v2.0.5...v2.1.0) (2025-11-20)

### Bug Fixes

- **content:** stripped filename to match filename also for additionalContentDirs ([#1962](https://github.com/analogjs/analog/issues/1962)) ([cdacae0](https://github.com/analogjs/analog/commit/cdacae056d0de3cadec8e85bffe0812a6067230f))
- **create-analog:** bump TypeScript to 5.9.x ([7a94868](https://github.com/analogjs/analog/commit/7a9486896e4ab5b120d0f42f6896da94518347ae))
- **platform:** enable esbuild with Angular Compilation API ([e91752e](https://github.com/analogjs/analog/commit/e91752e57286be5eee83b7ef067e69aaf16e14c6))
- **vite-plugin-angular:** close compilation after each completion ([39b17e9](https://github.com/analogjs/analog/commit/39b17e9f15a04e0595302e9f8fc9e10cdc6a0d68))
- **vite-plugin-angular:** loosen checks on angular compilation ([e183cd2](https://github.com/analogjs/analog/commit/e183cd29e5a8e7d5b98d76c6fe898d6d8e820402))
- **vite-plugin-angular:** resolve tsconfig dynamically at the correct place ([#1959](https://github.com/analogjs/analog/issues/1959)) ([04dd8f3](https://github.com/analogjs/analog/commit/04dd8f3bbc5f24204eb6f73c1b3db6ea27ac6537))

### Features

- add support for Angular v21 RCs ([#1956](https://github.com/analogjs/analog/issues/1956)) ([4b9dcc5](https://github.com/analogjs/analog/commit/4b9dcc5c066ac5d843de51a0e2626675b66356a5))
- add support for Angular v21 release ([#1963](https://github.com/analogjs/analog/issues/1963)) ([755dac2](https://github.com/analogjs/analog/commit/755dac2be40130ea8dbeccaeca098271bf673b46))
- **vite-plugin-angular:** add support for rolldown-vite plugins ([#1964](https://github.com/analogjs/analog/issues/1964)) ([729d76e](https://github.com/analogjs/analog/commit/729d76eb7db2599b9ef6e31aa8d2ad876c3cbedc))
- **vite-plugin-angular:** introduce support for Angular Compilation API ([#1957](https://github.com/analogjs/analog/issues/1957)) ([51cf433](https://github.com/analogjs/analog/commit/51cf433524ee0dff7354bdb35ac6d0abc7429921))

### Performance Improvements

- **platform:** skip deps auto-discovery when running tests ([5c79ac6](https://github.com/analogjs/analog/commit/5c79ac6c18de06fe97aca6266cd85f680017a43c))

# [2.1.0-beta.10](https://github.com/analogjs/analog/compare/v2.1.0-beta.9...v2.1.0-beta.10) (2025-11-20)

### Features

- **vite-plugin-angular:** add support for rolldown-vite plugins ([#1964](https://github.com/analogjs/analog/issues/1964)) ([729d76e](https://github.com/analogjs/analog/commit/729d76eb7db2599b9ef6e31aa8d2ad876c3cbedc))

# [2.1.0-beta.9](https://github.com/analogjs/analog/compare/v2.1.0-beta.8...v2.1.0-beta.9) (2025-11-19)

### Bug Fixes

- **vite-plugin-angular:** loosen checks on angular compilation ([e183cd2](https://github.com/analogjs/analog/commit/e183cd29e5a8e7d5b98d76c6fe898d6d8e820402))

# [2.1.0-beta.8](https://github.com/analogjs/analog/compare/v2.1.0-beta.7...v2.1.0-beta.8) (2025-11-19)

### Bug Fixes

- **vite-plugin-angular:** close compilation after each completion ([39b17e9](https://github.com/analogjs/analog/commit/39b17e9f15a04e0595302e9f8fc9e10cdc6a0d68))

### Performance Improvements

- **platform:** skip deps auto-discovery when running tests ([5c79ac6](https://github.com/analogjs/analog/commit/5c79ac6c18de06fe97aca6266cd85f680017a43c))

# [2.1.0-beta.7](https://github.com/analogjs/analog/compare/v2.1.0-beta.6...v2.1.0-beta.7) (2025-11-19)

### Bug Fixes

- **platform:** enable esbuild with Angular Compilation API ([e91752e](https://github.com/analogjs/analog/commit/e91752e57286be5eee83b7ef067e69aaf16e14c6))

# [2.1.0-beta.6](https://github.com/analogjs/analog/compare/v2.1.0-beta.5...v2.1.0-beta.6) (2025-11-19)

### Bug Fixes

- **create-analog:** bump TypeScript to 5.9.x ([7a94868](https://github.com/analogjs/analog/commit/7a9486896e4ab5b120d0f42f6896da94518347ae))

# [2.1.0-beta.5](https://github.com/analogjs/analog/compare/v2.1.0-beta.4...v2.1.0-beta.5) (2025-11-19)

### Features

- add support for Angular v21 release ([#1963](https://github.com/analogjs/analog/issues/1963)) ([755dac2](https://github.com/analogjs/analog/commit/755dac2be40130ea8dbeccaeca098271bf673b46))

# [2.1.0-beta.4](https://github.com/analogjs/analog/compare/v2.1.0-beta.3...v2.1.0-beta.4) (2025-11-19)

### Features

- **vite-plugin-angular:** introduce support for Angular Compilation API ([#1957](https://github.com/analogjs/analog/issues/1957)) ([51cf433](https://github.com/analogjs/analog/commit/51cf433524ee0dff7354bdb35ac6d0abc7429921))

# [2.1.0-beta.3](https://github.com/analogjs/analog/compare/v2.1.0-beta.2...v2.1.0-beta.3) (2025-11-18)

### Bug Fixes

- **content:** stripped filename to match filename also for additionalContentDirs ([#1962](https://github.com/analogjs/analog/issues/1962)) ([cdacae0](https://github.com/analogjs/analog/commit/cdacae056d0de3cadec8e85bffe0812a6067230f))

# [2.1.0-beta.2](https://github.com/analogjs/analog/compare/v2.1.0-beta.1...v2.1.0-beta.2) (2025-11-18)

### Bug Fixes

- **vite-plugin-angular:** resolve tsconfig dynamically at the correct place ([#1959](https://github.com/analogjs/analog/issues/1959)) ([04dd8f3](https://github.com/analogjs/analog/commit/04dd8f3bbc5f24204eb6f73c1b3db6ea27ac6537))

# [2.1.0-beta.1](https://github.com/analogjs/analog/compare/v2.0.5...v2.1.0-beta.1) (2025-11-18)

### Features

- add support for Angular v21 RCs ([#1956](https://github.com/analogjs/analog/issues/1956)) ([4b9dcc5](https://github.com/analogjs/analog/commit/4b9dcc5c066ac5d843de51a0e2626675b66356a5))

## [2.0.5](https://github.com/analogjs/analog/compare/v2.0.4...v2.0.5) (2025-11-17)

### Bug Fixes

- **nx-plugin:** generate postcss configuration for Tailwind ([#1951](https://github.com/analogjs/analog/issues/1951)) ([2bc2395](https://github.com/analogjs/analog/commit/2bc2395344e45723365dba5448912fd6c9174047))
- **vite-plugin-angular:** fix build errors for rolldown-vite integration ([#1949](https://github.com/analogjs/analog/issues/1949)) ([6f62a1d](https://github.com/analogjs/analog/commit/6f62a1d61ee3f263924aab7790cb06c3ae7a026a))

## [2.0.5-beta.2](https://github.com/analogjs/analog/compare/v2.0.5-beta.1...v2.0.5-beta.2) (2025-11-14)

### Bug Fixes

- **nx-plugin:** generate postcss configuration for Tailwind ([#1951](https://github.com/analogjs/analog/issues/1951)) ([2bc2395](https://github.com/analogjs/analog/commit/2bc2395344e45723365dba5448912fd6c9174047))

## [2.0.5-beta.1](https://github.com/analogjs/analog/compare/v2.0.4...v2.0.5-beta.1) (2025-11-12)

### Bug Fixes

- **vite-plugin-angular:** fix build errors for rolldown-vite integration ([#1949](https://github.com/analogjs/analog/issues/1949)) ([6f62a1d](https://github.com/analogjs/analog/commit/6f62a1d61ee3f263924aab7790cb06c3ae7a026a))

## [2.0.4](https://github.com/analogjs/analog/compare/v2.0.3...v2.0.4) (2025-11-11)

### Bug Fixes

- **nx-plugin:** add Vitest 4 ui/browser deps ([#1947](https://github.com/analogjs/analog/issues/1947)) ([527addf](https://github.com/analogjs/analog/commit/527addf86043d6226147894653e138e7fbfc88b9))
- **nx-plugin:** bump Nx app generator to Vitest 4.x ([#1946](https://github.com/analogjs/analog/issues/1946)) ([97aad59](https://github.com/analogjs/analog/commit/97aad59fd40452e1d4452149b136689beb93e138))
- **nx-plugin:** pin to Vitest 3.x for Nx/Angular ([c0d5b10](https://github.com/analogjs/analog/commit/c0d5b10f0f40f2e5c4d718594ae3ea369a1e2284))
- **vite-plugin-angular:** remove Storybook ESM workaround plugin ([#1943](https://github.com/analogjs/analog/issues/1943)) ([52a3501](https://github.com/analogjs/analog/commit/52a350143005f669fe8e16db6ef8949ddcdf4b31))

## [2.0.4-beta.4](https://github.com/analogjs/analog/compare/v2.0.4-beta.3...v2.0.4-beta.4) (2025-11-11)

### Bug Fixes

- **nx-plugin:** pin to Vitest 3.x for Nx/Angular ([c0d5b10](https://github.com/analogjs/analog/commit/c0d5b10f0f40f2e5c4d718594ae3ea369a1e2284))

## [2.0.4-beta.3](https://github.com/analogjs/analog/compare/v2.0.4-beta.2...v2.0.4-beta.3) (2025-11-11)

### Bug Fixes

- **nx-plugin:** add Vitest 4 ui/browser deps ([#1947](https://github.com/analogjs/analog/issues/1947)) ([527addf](https://github.com/analogjs/analog/commit/527addf86043d6226147894653e138e7fbfc88b9))

## [2.0.4-beta.2](https://github.com/analogjs/analog/compare/v2.0.4-beta.1...v2.0.4-beta.2) (2025-11-11)

### Bug Fixes

- **nx-plugin:** bump Nx app generator to Vitest 4.x ([#1946](https://github.com/analogjs/analog/issues/1946)) ([97aad59](https://github.com/analogjs/analog/commit/97aad59fd40452e1d4452149b136689beb93e138))

## [2.0.4-beta.1](https://github.com/analogjs/analog/compare/v2.0.3...v2.0.4-beta.1) (2025-11-09)

### Bug Fixes

- **vite-plugin-angular:** remove Storybook ESM workaround plugin ([#1943](https://github.com/analogjs/analog/issues/1943)) ([52a3501](https://github.com/analogjs/analog/commit/52a350143005f669fe8e16db6ef8949ddcdf4b31))

## [2.0.3](https://github.com/analogjs/analog/compare/v2.0.2...v2.0.3) (2025-11-06)

### Performance Improvements

- **platform:** use singleton instances for marked and highlighters for content ([#1935](https://github.com/analogjs/analog/issues/1935)) ([9c63726](https://github.com/analogjs/analog/commit/9c637265eb1e4403b825656beb03c83139ab9d4a))

## [2.0.3-beta.1](https://github.com/analogjs/analog/compare/v2.0.2...v2.0.3-beta.1) (2025-11-06)

### Performance Improvements

- **platform:** use singleton instances for marked and highlighters for content ([#1935](https://github.com/analogjs/analog/issues/1935)) ([9c63726](https://github.com/analogjs/analog/commit/9c637265eb1e4403b825656beb03c83139ab9d4a))

## [2.0.2](https://github.com/analogjs/analog/compare/v2.0.1...v2.0.2) (2025-11-05)

### Bug Fixes

- **docs:** add `netlify init` configuration steps for Netlify ([#1929](https://github.com/analogjs/analog/issues/1929)) ([144712c](https://github.com/analogjs/analog/commit/144712c3f67e0652c61c74999229fca9c0350873))
- **nx-plugin:** install Vitest 3 in Nx workspaces ([#1931](https://github.com/analogjs/analog/issues/1931)) ([dc39b8a](https://github.com/analogjs/analog/commit/dc39b8a8d5651e7daef8b1eca9fe1312d233f77e))

## [2.0.2-beta.2](https://github.com/analogjs/analog/compare/v2.0.2-beta.1...v2.0.2-beta.2) (2025-11-05)

### Bug Fixes

- **nx-plugin:** install Vitest 3 in Nx workspaces ([#1931](https://github.com/analogjs/analog/issues/1931)) ([dc39b8a](https://github.com/analogjs/analog/commit/dc39b8a8d5651e7daef8b1eca9fe1312d233f77e))

## [2.0.2-beta.1](https://github.com/analogjs/analog/compare/v2.0.1...v2.0.2-beta.1) (2025-11-03)

### Bug Fixes

- **docs:** add `netlify init` configuration steps for Netlify ([#1929](https://github.com/analogjs/analog/issues/1929)) ([144712c](https://github.com/analogjs/analog/commit/144712c3f67e0652c61c74999229fca9c0350873))

## [2.0.1](https://github.com/analogjs/analog/compare/v2.0.0...v2.0.1) (2025-11-03)

### Bug Fixes

- **content:** fix normalization for content filenames ([#1927](https://github.com/analogjs/analog/issues/1927)) ([6033634](https://github.com/analogjs/analog/commit/6033634bbab8da8baf1637f527737b7c8c5a5861))

## [2.0.1-beta.1](https://github.com/analogjs/analog/compare/v2.0.0...v2.0.1-beta.1) (2025-11-03)

### Bug Fixes

- **content:** fix normalization for content filenames ([#1927](https://github.com/analogjs/analog/issues/1927)) ([6033634](https://github.com/analogjs/analog/commit/6033634bbab8da8baf1637f527737b7c8c5a5861))

# [2.0.0](https://github.com/analogjs/analog/compare/v1.22.5...v2.0.0) (2025-11-03)

### Bug Fixes

- add support for Nx 22.x ([7a571d4](https://github.com/analogjs/analog/commit/7a571d4fb38bd36f97481a6adcb7941568129ecb))
- analyze files for HMR updates ([a1fad0a](https://github.com/analogjs/analog/commit/a1fad0a96ffa4960ecd0beb907164e2538999daa))
- **content-plugin:** remove old migrations ([1953f86](https://github.com/analogjs/analog/commit/1953f86fa2e9cf8dd62cf5a468c916c8c88de989))
- **content:** fix server-side rendering with content resources ([#1884](https://github.com/analogjs/analog/issues/1884)) ([4e11f21](https://github.com/analogjs/analog/commit/4e11f21c295ee5e3881ba46f4cc101857b1d9d7d))
- **create-analog:** fix app component in templates ([9ab109a](https://github.com/analogjs/analog/commit/9ab109af67a78b08488e1e1595a135c08ff91266))
- **create-analog:** update Angular template versions ([791a8ab](https://github.com/analogjs/analog/commit/791a8ab813a891b18a706ee45071d678a48bb2ee))
- **nx-plugin:** bump Nx deps to 22.x ([21e31bd](https://github.com/analogjs/analog/commit/21e31bd6151e315e94a50b4f37f823814b271318))
- **nx-plugin:** remove tRPC from application generator ([#1898](https://github.com/analogjs/analog/issues/1898)) ([0b5afbb](https://github.com/analogjs/analog/commit/0b5afbb5482b5f66464ca17833d3460370c1a357))
- **platform:** externalize @analogjs/content package until configured ([#1921](https://github.com/analogjs/analog/issues/1921)) ([119e2b9](https://github.com/analogjs/analog/commit/119e2b9a304dd52532bef9eb788b0b47cdb87d72))
- **platform:** update nitropack/vitefu deps ([5d87039](https://github.com/analogjs/analog/commit/5d8703957691205001fd410579bdf7ca6a76789e))
- remove Angular v16 from release config ([6afc4fa](https://github.com/analogjs/analog/commit/6afc4fa6fc7139620d18068667dc14f4d525572d))
- **router:** adjust peer deps for Angular v20 ([f6612fe](https://github.com/analogjs/analog/commit/f6612fe721d4295ed9824fac44aeae7d6c44fe37))
- **storybook-angular:** bump Storybook deps to ^10.0.0 ([c96d2af](https://github.com/analogjs/analog/commit/c96d2af242a8000ff23d93cf719493abb42a4a7e))
- **storybook-angular:** don't mangle class names during the build ([7a140df](https://github.com/analogjs/analog/commit/7a140dffe736ba15cd534bc9c1be404cc9d983d4))
- **storybook-angular:** export preset.js from root ([9b70f86](https://github.com/analogjs/analog/commit/9b70f86b54d207f238758ae23dd18b5a30ca9ce1))
- **storybook-angular:** set exports to use defaults ([7c66c04](https://github.com/analogjs/analog/commit/7c66c04706640b73221c46f5d68a4091017ae310))
- **storybook-angular:** update type exports ([f35c8f9](https://github.com/analogjs/analog/commit/f35c8f97b51187453f19102c85e6733fbfb85990))
- update lockfile ([3adfd16](https://github.com/analogjs/analog/commit/3adfd16250ae527f6fd4efece87446372ee30b7e))
- update to support Nx 22.0.2 ([#1913](https://github.com/analogjs/analog/issues/1913)) ([d38fa61](https://github.com/analogjs/analog/commit/d38fa61747ce9028105fe379133ae41ac3bb1e8b))
- **vite-plugin-angular:** expand optimization for Angular packages ([43395f0](https://github.com/analogjs/analog/commit/43395f06256c069c57b448e310030a43132e9879))
- **vite-plugin-angular:** more agx cleanup ([91e0262](https://github.com/analogjs/analog/commit/91e0262ad40aaf8c49ee76c28060b4efc6c19a57))
- **vite-plugin-angular:** remove support for Analog SFCs ([#1867](https://github.com/analogjs/analog/issues/1867)) ([52817cc](https://github.com/analogjs/analog/commit/52817ccf50412da2455ac40bd83c7aa29c2b52fe))
- **vite-plugin-angular:** remove vfile dependency ([63e8dd8](https://github.com/analogjs/analog/commit/63e8dd8c429dd1f839e6dde85064d0265fbf5baf))
- **vitest-angular:** add import attribute for json schema ([5c745ef](https://github.com/analogjs/analog/commit/5c745ef742d79a8461f4989badd82d90abcd69ee))

### Features

- **astro-angular:** use zoneless change detection by default ([#1899](https://github.com/analogjs/analog/issues/1899)) ([75149b6](https://github.com/analogjs/analog/commit/75149b697cc91226b7f13ba5fdd5568781f228ae))
- drop support for Angular <=16 ([#1825](https://github.com/analogjs/analog/issues/1825)) ([9d7176a](https://github.com/analogjs/analog/commit/9d7176a1e692b1e3c18c0746e1bf23e3f1c7bcaf))
- migrate from fast-glob to tinyglobby for improved performance ([#1923](https://github.com/analogjs/analog/issues/1923)) ([036290a](https://github.com/analogjs/analog/commit/036290a66cc4baae9369653a19c4e0e29c855864))
- **storybook-angular:** add support for Storybook 10 ([#1903](https://github.com/analogjs/analog/issues/1903)) ([8715bea](https://github.com/analogjs/analog/commit/8715bea76fc1da573224fc446390d75779718dca))
- **storybook-angular:** add test-storybook builder as alias ([4384988](https://github.com/analogjs/analog/commit/4384988a07fcc515acc5b044cc5ed609d7073c4d))
- update Angular builders to compile to ESM ([#1868](https://github.com/analogjs/analog/issues/1868)) ([68d37a7](https://github.com/analogjs/analog/commit/68d37a714ba65c941d680d13d1c7a985ea4f190b))
- upgrade to Vite 6.x ([5ce9829](https://github.com/analogjs/analog/commit/5ce9829a87b586a178a29d041f2a9221661f72f8))
- **vite-plugin-angular:** add support for tsconfig as getter function ([#1892](https://github.com/analogjs/analog/issues/1892)) ([6411a7c](https://github.com/analogjs/analog/commit/6411a7c1995f1536a826161f0371a03e742d8b77))
- **vite-plugin-angular:** introduce support for Angular v19 HMR/live reload ([3820dc4](https://github.com/analogjs/analog/commit/3820dc4e000c216216d881e7ee4e3fad4fb13d3c))

### BREAKING CHANGES

- The base version of Vite is updated.

BEFORE:

Vite 5.x is the base version.

AFTER:

Vite 6.x is the base version.

# [2.0.0-beta.23](https://github.com/analogjs/analog/compare/v2.0.0-beta.22...v2.0.0-beta.23) (2025-11-03)

### Bug Fixes

- **nx-plugin:** bump Nx deps to 22.x ([21e31bd](https://github.com/analogjs/analog/commit/21e31bd6151e315e94a50b4f37f823814b271318))

# [2.0.0-beta.22](https://github.com/analogjs/analog/compare/v2.0.0-beta.21...v2.0.0-beta.22) (2025-11-03)

### Bug Fixes

- add support for Nx 22.x ([7a571d4](https://github.com/analogjs/analog/commit/7a571d4fb38bd36f97481a6adcb7941568129ecb))

# [2.0.0-beta.21](https://github.com/analogjs/analog/compare/v2.0.0-beta.20...v2.0.0-beta.21) (2025-11-02)

### Bug Fixes

- **vite-plugin-angular:** expand optimization for Angular packages ([43395f0](https://github.com/analogjs/analog/commit/43395f06256c069c57b448e310030a43132e9879))

# [2.0.0-beta.20](https://github.com/analogjs/analog/compare/v2.0.0-beta.19...v2.0.0-beta.20) (2025-10-31)

### Bug Fixes

- **storybook-angular:** update type exports ([f35c8f9](https://github.com/analogjs/analog/commit/f35c8f97b51187453f19102c85e6733fbfb85990))

# [2.0.0-beta.19](https://github.com/analogjs/analog/compare/v2.0.0-beta.18...v2.0.0-beta.19) (2025-10-31)

### Bug Fixes

- **storybook-angular:** bump Storybook deps to ^10.0.0 ([c96d2af](https://github.com/analogjs/analog/commit/c96d2af242a8000ff23d93cf719493abb42a4a7e))

# [2.0.0-beta.18](https://github.com/analogjs/analog/compare/v2.0.0-beta.17...v2.0.0-beta.18) (2025-10-31)

### Features

- migrate from fast-glob to tinyglobby for improved performance ([#1923](https://github.com/analogjs/analog/issues/1923)) ([036290a](https://github.com/analogjs/analog/commit/036290a66cc4baae9369653a19c4e0e29c855864))

# [2.0.0-beta.17](https://github.com/analogjs/analog/compare/v2.0.0-beta.16...v2.0.0-beta.17) (2025-10-31)

### Bug Fixes

- **platform:** externalize @analogjs/content package until configured ([#1921](https://github.com/analogjs/analog/issues/1921)) ([119e2b9](https://github.com/analogjs/analog/commit/119e2b9a304dd52532bef9eb788b0b47cdb87d72))

# [2.0.0-beta.16](https://github.com/analogjs/analog/compare/v2.0.0-beta.15...v2.0.0-beta.16) (2025-10-29)

### Bug Fixes

- update to support Nx 22.0.2 ([#1913](https://github.com/analogjs/analog/issues/1913)) ([d38fa61](https://github.com/analogjs/analog/commit/d38fa61747ce9028105fe379133ae41ac3bb1e8b))

# [2.0.0-beta.15](https://github.com/analogjs/analog/compare/v2.0.0-beta.14...v2.0.0-beta.15) (2025-10-28)

### Bug Fixes

- **create-analog:** add overrides for Vitest 4 and .env gitignore ([837de30](https://github.com/analogjs/analog/commit/837de308094024174df73dd7403a3aa5ee217561))
- **vite-plugin-angular:** allow `TestBed.overrideXXX()` APIs in AOT mode ([#1909](https://github.com/analogjs/analog/issues/1909)) ([a8fd510](https://github.com/analogjs/analog/commit/a8fd5106497f3dcae6ca8302a14bfffb2d91efd2))

# [2.0.0-beta.14](https://github.com/analogjs/analog/compare/v2.0.0-beta.13...v2.0.0-beta.14) (2025-10-25)

### Bug Fixes

- **storybook-angular:** export preset.js from root ([9b70f86](https://github.com/analogjs/analog/commit/9b70f86b54d207f238758ae23dd18b5a30ca9ce1))

# [2.0.0-beta.13](https://github.com/analogjs/analog/compare/v2.0.0-beta.12...v2.0.0-beta.13) (2025-10-25)

### Bug Fixes

- **storybook-angular:** set exports to use defaults ([7c66c04](https://github.com/analogjs/analog/commit/7c66c04706640b73221c46f5d68a4091017ae310))

### Reverts

- "fix(storybook-angular): use preset.mjs for Windows support ([#1907](https://github.com/analogjs/analog/issues/1907))" ([165955f](https://github.com/analogjs/analog/commit/165955fb12377403964a36fa10c04d2cc7f0d0a1))

# [2.0.0-beta.12](https://github.com/analogjs/analog/compare/v2.0.0-beta.11...v2.0.0-beta.12) (2025-10-23)

### Bug Fixes

- **storybook-angular:** use preset.mjs for Windows support ([#1907](https://github.com/analogjs/analog/issues/1907)) ([c97dc8d](https://github.com/analogjs/analog/commit/c97dc8dc5b4aeaed37c902d5aecb2b39a5840a5c))

# [2.0.0-beta.11](https://github.com/analogjs/analog/compare/v2.0.0-beta.10...v2.0.0-beta.11) (2025-10-22)

### Features

- **storybook-angular:** add support for Storybook 10 ([#1903](https://github.com/analogjs/analog/issues/1903)) ([8715bea](https://github.com/analogjs/analog/commit/8715bea76fc1da573224fc446390d75779718dca))

# [2.0.0-beta.10](https://github.com/analogjs/analog/compare/v2.0.0-beta.9...v2.0.0-beta.10) (2025-10-22)

### Bug Fixes

- **storybook-angular:** don't mangle class names during the build ([00d74d1](https://github.com/analogjs/analog/commit/00d74d180fda959aa7e4581cb98b99e29795d913))
- **vite-plugin-angular:** log warning when configured tsconfig path doesn't exist ([19a58ba](https://github.com/analogjs/analog/commit/19a58ba91394654090b2b60479ac0ebcaa876d4c))

### Features

- add support for Vitest 4 ([4e9ff62](https://github.com/analogjs/analog/commit/4e9ff622018331953ae7fa84d7da9a48a4914aa1))

# [2.0.0-beta.9](https://github.com/analogjs/analog/compare/v2.0.0-beta.8...v2.0.0-beta.9) (2025-10-16)

### Features

- **astro-angular:** use zoneless change detection by default ([#1899](https://github.com/analogjs/analog/issues/1899)) ([75149b6](https://github.com/analogjs/analog/commit/75149b697cc91226b7f13ba5fdd5568781f228ae))

# [2.0.0-beta.8](https://github.com/analogjs/analog/compare/v2.0.0-beta.7...v2.0.0-beta.8) (2025-10-15)

### Bug Fixes

- **nx-plugin:** remove tRPC from application generator ([#1898](https://github.com/analogjs/analog/issues/1898)) ([0b5afbb](https://github.com/analogjs/analog/commit/0b5afbb5482b5f66464ca17833d3460370c1a357))

# [2.0.0-beta.7](https://github.com/analogjs/analog/compare/v2.0.0-beta.6...v2.0.0-beta.7) (2025-10-11)

### Features

- **vite-plugin-angular:** add support for tsconfig as getter function ([#1892](https://github.com/analogjs/analog/issues/1892)) ([6411a7c](https://github.com/analogjs/analog/commit/6411a7c1995f1536a826161f0371a03e742d8b77))

# [2.0.0-beta.6](https://github.com/analogjs/analog/compare/v2.0.0-beta.5...v2.0.0-beta.6) (2025-10-03)

### Features

- **storybook-angular:** add test-storybook builder as alias ([4384988](https://github.com/analogjs/analog/commit/4384988a07fcc515acc5b044cc5ed609d7073c4d))

# [2.0.0-beta.5](https://github.com/analogjs/analog/compare/v2.0.0-beta.4...v2.0.0-beta.5) (2025-10-03)

### Bug Fixes

- **storybook-angular:** don't mangle class names during the build ([7a140df](https://github.com/analogjs/analog/commit/7a140dffe736ba15cd534bc9c1be404cc9d983d4))

# [2.0.0-beta.4](https://github.com/analogjs/analog/compare/v2.0.0-beta.3...v2.0.0-beta.4) (2025-09-22)

### Bug Fixes

- **platform:** update nitropack/vitefu deps ([5d87039](https://github.com/analogjs/analog/commit/5d8703957691205001fd410579bdf7ca6a76789e))

# [2.0.0-beta.3](https://github.com/analogjs/analog/compare/v2.0.0-beta.2...v2.0.0-beta.3) (2025-09-22)

### Bug Fixes

- **content:** fix server-side rendering with content resources ([#1884](https://github.com/analogjs/analog/issues/1884)) ([4e11f21](https://github.com/analogjs/analog/commit/4e11f21c295ee5e3881ba46f4cc101857b1d9d7d))

# [2.0.0-beta.2](https://github.com/analogjs/analog/compare/v2.0.0-beta.1...v2.0.0-beta.2) (2025-09-20)

### Bug Fixes

- **create-analog:** fix app component in templates ([9ab109a](https://github.com/analogjs/analog/commit/9ab109af67a78b08488e1e1595a135c08ff91266))
- **vite-plugin-angular:** remove vfile dependency ([63e8dd8](https://github.com/analogjs/analog/commit/63e8dd8c429dd1f839e6dde85064d0265fbf5baf))

# [2.0.0-beta.1](https://github.com/analogjs/analog/compare/v1.21.1...v2.0.0-beta.1) (2025-09-19)

### Bug Fixes

- analyze files for HMR updates ([a1fad0a](https://github.com/analogjs/analog/commit/a1fad0a96ffa4960ecd0beb907164e2538999daa))
- **content-plugin:** remove old migrations ([1953f86](https://github.com/analogjs/analog/commit/1953f86fa2e9cf8dd62cf5a468c916c8c88de989))
- **create-analog:** update Angular template versions ([791a8ab](https://github.com/analogjs/analog/commit/791a8ab813a891b18a706ee45071d678a48bb2ee))
- remove Angular v16 from release config ([6afc4fa](https://github.com/analogjs/analog/commit/6afc4fa6fc7139620d18068667dc14f4d525572d))
- **router:** adjust peer deps for Angular v20 ([f6612fe](https://github.com/analogjs/analog/commit/f6612fe721d4295ed9824fac44aeae7d6c44fe37))
- update lockfile ([3adfd16](https://github.com/analogjs/analog/commit/3adfd16250ae527f6fd4efece87446372ee30b7e))
- **vite-plugin-angular:** more agx cleanup ([91e0262](https://github.com/analogjs/analog/commit/91e0262ad40aaf8c49ee76c28060b4efc6c19a57))
- **vite-plugin-angular:** remove support for Analog SFCs ([#1867](https://github.com/analogjs/analog/issues/1867)) ([52817cc](https://github.com/analogjs/analog/commit/52817ccf50412da2455ac40bd83c7aa29c2b52fe))
- **vitest-angular:** add import attribute for json schema ([5c745ef](https://github.com/analogjs/analog/commit/5c745ef742d79a8461f4989badd82d90abcd69ee))

### Features

- drop support for Angular <=16 ([#1825](https://github.com/analogjs/analog/issues/1825)) ([9d7176a](https://github.com/analogjs/analog/commit/9d7176a1e692b1e3c18c0746e1bf23e3f1c7bcaf))
- update Angular builders to compile to ESM ([#1868](https://github.com/analogjs/analog/issues/1868)) ([68d37a7](https://github.com/analogjs/analog/commit/68d37a714ba65c941d680d13d1c7a985ea4f190b))
- upgrade to Vite 6.x ([5ce9829](https://github.com/analogjs/analog/commit/5ce9829a87b586a178a29d041f2a9221661f72f8))
- **vite-plugin-angular:** introduce support for Angular v19 HMR/live reload ([3820dc4](https://github.com/analogjs/analog/commit/3820dc4e000c216216d881e7ee4e3fad4fb13d3c))

### BREAKING CHANGES

- The base version of Vite is updated.

BEFORE:

Vite 5.x is the base version.

AFTER:

Vite 6.x is the base version.

# [2.0.0-beta.1](https://github.com/analogjs/analog/compare/v1.21.1...v2.0.0-beta.1) (2025-09-19)

### Bug Fixes

- analyze files for HMR updates ([a1fad0a](https://github.com/analogjs/analog/commit/a1fad0a96ffa4960ecd0beb907164e2538999daa))
- **content-plugin:** remove old migrations ([1953f86](https://github.com/analogjs/analog/commit/1953f86fa2e9cf8dd62cf5a468c916c8c88de989))
- remove Angular v16 from release config ([6afc4fa](https://github.com/analogjs/analog/commit/6afc4fa6fc7139620d18068667dc14f4d525572d))
- **router:** adjust peer deps for Angular v20 ([f6612fe](https://github.com/analogjs/analog/commit/f6612fe721d4295ed9824fac44aeae7d6c44fe37))
- update lockfile ([3adfd16](https://github.com/analogjs/analog/commit/3adfd16250ae527f6fd4efece87446372ee30b7e))
- **vite-plugin-angular:** more agx cleanup ([91e0262](https://github.com/analogjs/analog/commit/91e0262ad40aaf8c49ee76c28060b4efc6c19a57))
- **vite-plugin-angular:** remove support for Analog SFCs ([#1867](https://github.com/analogjs/analog/issues/1867)) ([52817cc](https://github.com/analogjs/analog/commit/52817ccf50412da2455ac40bd83c7aa29c2b52fe))
- **vitest-angular:** add import attribute for json schema ([5c745ef](https://github.com/analogjs/analog/commit/5c745ef742d79a8461f4989badd82d90abcd69ee))

### Features

- drop support for Angular <=16 ([#1825](https://github.com/analogjs/analog/issues/1825)) ([9d7176a](https://github.com/analogjs/analog/commit/9d7176a1e692b1e3c18c0746e1bf23e3f1c7bcaf))
- update Angular builders to compile to ESM ([#1868](https://github.com/analogjs/analog/issues/1868)) ([68d37a7](https://github.com/analogjs/analog/commit/68d37a714ba65c941d680d13d1c7a985ea4f190b))
- upgrade to Vite 6.x ([5ce9829](https://github.com/analogjs/analog/commit/5ce9829a87b586a178a29d041f2a9221661f72f8))
- **vite-plugin-angular:** introduce support for Angular v19 HMR/live reload ([3820dc4](https://github.com/analogjs/analog/commit/3820dc4e000c216216d881e7ee4e3fad4fb13d3c))

### BREAKING CHANGES

- The base version of Vite is updated.

BEFORE:

Vite 5.x is the base version.

AFTER:

Vite 6.x is the base version.

# [2.0.0-alpha.27](https://github.com/analogjs/analog/compare/v2.0.0-alpha.26...v2.0.0-alpha.27) (2025-09-19)

### Bug Fixes

- **content-plugin:** remove old migrations ([1953f86](https://github.com/analogjs/analog/commit/1953f86fa2e9cf8dd62cf5a468c916c8c88de989))

# [2.0.0-alpha.26](https://github.com/analogjs/analog/compare/v2.0.0-alpha.25...v2.0.0-alpha.26) (2025-09-19)

### Bug Fixes

- **router:** adjust peer deps for Angular v20 ([f6612fe](https://github.com/analogjs/analog/commit/f6612fe721d4295ed9824fac44aeae7d6c44fe37))

# [2.0.0-alpha.25](https://github.com/analogjs/analog/compare/v2.0.0-alpha.24...v2.0.0-alpha.25) (2025-09-19)

### Bug Fixes

- add provenance to package publishing steps ([c2c1534](https://github.com/analogjs/analog/commit/c2c1534c64259afbe18a8c2b56217a0c232782ab))
- **vite-plugin-angular:** use configured resolve conditions then defaults ([#1882](https://github.com/analogjs/analog/issues/1882)) ([b79ab7b](https://github.com/analogjs/analog/commit/b79ab7ba647f7a9e7cc7a13cc4deaf7c01f51643))

# [2.0.0-alpha.24](https://github.com/analogjs/analog/compare/v2.0.0-alpha.23...v2.0.0-alpha.24) (2025-09-11)

### Bug Fixes

- **create-analog:** remove template overrides ([#1870](https://github.com/analogjs/analog/issues/1870)) ([f2033d8](https://github.com/analogjs/analog/commit/f2033d87e9c4ca9001fffdfcc29602b09239a64e))
- **platform:** add inlineStylesExtension to plugin API ([#1876](https://github.com/analogjs/analog/issues/1876)) ([0535788](https://github.com/analogjs/analog/commit/0535788db7fe941d98878ed87e4e36a9f8b7d0a3))

### Features

- add support for Angular v20.3.x ([#1875](https://github.com/analogjs/analog/issues/1875)) ([34e493a](https://github.com/analogjs/analog/commit/34e493a9deb0ff36ab5e12f879518030e2bb3909))
- **content:** introduce content resources and loaders ([#1874](https://github.com/analogjs/analog/issues/1874)) ([4b2b846](https://github.com/analogjs/analog/commit/4b2b846158fbd0682f941126b54147f609dfff30))
- **nx-plugin:** default to es2022 when setting up Vitest ([#1873](https://github.com/analogjs/analog/issues/1873)) ([ff2f4ca](https://github.com/analogjs/analog/commit/ff2f4ca081a8a983070dbf705cd677c13d6b6bfd))
- **vite-plugin-angular:** add support for file replacements per environment ([#1871](https://github.com/analogjs/analog/issues/1871)) ([62f9a2d](https://github.com/analogjs/analog/commit/62f9a2d9fb71df725bccae3efc0e4ea67dd39b9e))

# [2.0.0-alpha.23](https://github.com/analogjs/analog/compare/v2.0.0-alpha.22...v2.0.0-alpha.23) (2025-09-04)

### Bug Fixes

- **vitest-angular:** add import attribute for json schema ([5c745ef](https://github.com/analogjs/analog/commit/5c745ef742d79a8461f4989badd82d90abcd69ee))

# [2.0.0-alpha.22](https://github.com/analogjs/analog/compare/v2.0.0-alpha.21...v2.0.0-alpha.22) (2025-09-04)

### Bug Fixes

- **vite-plugin-angular:** more agx cleanup ([91e0262](https://github.com/analogjs/analog/commit/91e0262ad40aaf8c49ee76c28060b4efc6c19a57))

# [2.0.0-alpha.21](https://github.com/analogjs/analog/compare/v2.0.0-alpha.20...v2.0.0-alpha.21) (2025-09-04)

### Features

- update Angular builders to compile to ESM ([#1868](https://github.com/analogjs/analog/issues/1868)) ([68d37a7](https://github.com/analogjs/analog/commit/68d37a714ba65c941d680d13d1c7a985ea4f190b))

# [2.0.0-alpha.20](https://github.com/analogjs/analog/compare/v2.0.0-alpha.19...v2.0.0-alpha.20) (2025-09-04)

### Bug Fixes

- **vite-plugin-angular:** remove support for Analog SFCs ([#1867](https://github.com/analogjs/analog/issues/1867)) ([52817cc](https://github.com/analogjs/analog/commit/52817ccf50412da2455ac40bd83c7aa29c2b52fe))

# [2.0.0-alpha.19](https://github.com/analogjs/analog/compare/v2.0.0-alpha.18...v2.0.0-alpha.19) (2025-09-03)

### Bug Fixes

- **storybook-angular:** fix package.json, sass schema, and add static assets example ([#1858](https://github.com/analogjs/analog/issues/1858)) ([422906f](https://github.com/analogjs/analog/commit/422906f42dbd63b9fb2af20a6be40ca16c2ec451))
- **storybook-angular:** flatten array of provided project annotations ([#1865](https://github.com/analogjs/analog/issues/1865)) ([0dee49e](https://github.com/analogjs/analog/commit/0dee49edf9e5e73d0202403c5340bd9cef130d4f))
- **vite-plugin-angular:** add back defaults for `resolve.conditions` ([#1862](https://github.com/analogjs/analog/issues/1862)) ([64eb034](https://github.com/analogjs/analog/commit/64eb03461375a8332554176f56b4a3067fabe4c1))

# [2.0.0-alpha.18](https://github.com/analogjs/analog/compare/v2.0.0-alpha.17...v2.0.0-alpha.18) (2025-08-22)

### Bug Fixes

- **storybook-angular:** update support for CSS and preprocessor options ([#1850](https://github.com/analogjs/analog/issues/1850)) ([c5a9fa6](https://github.com/analogjs/analog/commit/c5a9fa696eeab1aa76902a85fc603d48deb0a86f))

# [2.0.0-alpha.17](https://github.com/analogjs/analog/compare/v2.0.0-alpha.16...v2.0.0-alpha.17) (2025-08-22)

### Bug Fixes

- **content:** make @nx/devkit package optional ([b56b0eb](https://github.com/analogjs/analog/commit/b56b0eb6379639e4986460ac5b6d566e6846b8cc))
- update lockfile ([3adfd16](https://github.com/analogjs/analog/commit/3adfd16250ae527f6fd4efece87446372ee30b7e))
- **vite-plugin-angular:** detect ESM import for storybook transform ([#1835](https://github.com/analogjs/analog/issues/1835)) ([f9cdeaf](https://github.com/analogjs/analog/commit/f9cdeaff0545f37ad93c4d33f1a9f8acf9ff225b))
- **vite-plugin-angular:** pass full set of rootNames to Angular compilations ([#1848](https://github.com/analogjs/analog/issues/1848)) ([85264f0](https://github.com/analogjs/analog/commit/85264f022eafb964e93d8c637519e1786287c956))

### Features

- **storybook-angular:** add support for Vitest addon ([#1833](https://github.com/analogjs/analog/issues/1833)) ([4890fdc](https://github.com/analogjs/analog/commit/4890fdc188f5530798629d88fac5b330dd8de302))
- **vite-plugin-angular:** add Angular builders for Vite ([#1846](https://github.com/analogjs/analog/issues/1846)) ([d63da78](https://github.com/analogjs/analog/commit/d63da782cf9369ad6ed9dad99fb6407d094a7016))

# [2.0.0-alpha.16](https://github.com/analogjs/analog/compare/v2.0.0-alpha.15...v2.0.0-alpha.16) (2025-08-16)

### Bug Fixes

- remove Angular v16 from release config ([6afc4fa](https://github.com/analogjs/analog/commit/6afc4fa6fc7139620d18068667dc14f4d525572d))

### Features

- drop support for Angular <=16 ([#1825](https://github.com/analogjs/analog/issues/1825)) ([9d7176a](https://github.com/analogjs/analog/commit/9d7176a1e692b1e3c18c0746e1bf23e3f1c7bcaf))

# [2.0.0-alpha.15](https://github.com/analogjs/analog/compare/v2.0.0-alpha.14...v2.0.0-alpha.15) (2025-08-05)

### Bug Fixes

- **storybook-angular:** add platform-browser to optimized dependencies ([#1817](https://github.com/analogjs/analog/issues/1817)) ([170b56c](https://github.com/analogjs/analog/commit/170b56c4453e1948958d8bfc22694d6cb64c9c51))

# [2.0.0-alpha.14](https://github.com/analogjs/analog/compare/v2.0.0-alpha.13...v2.0.0-alpha.14) (2025-08-02)

### Bug Fixes

- **create-analog:** add overrides for Vite 7 to templates ([07f0a88](https://github.com/analogjs/analog/commit/07f0a88b9bdb789d96c0823025bb6dee12d008b4))
- **create-analog:** fix template and styles for SFCs ([#1778](https://github.com/analogjs/analog/issues/1778)) ([902fe23](https://github.com/analogjs/analog/commit/902fe23e56b4ba542bc0da0583921aad5054d0f5))
- **create-analog:** remove extra comma from minimal template ([906998d](https://github.com/analogjs/analog/commit/906998d4f8ed2a5196b0baa563312c8b23252888))
- **create-analog:** update template dependencies to Angular v20 ([#1768](https://github.com/analogjs/analog/issues/1768)) ([8e1fae5](https://github.com/analogjs/analog/commit/8e1fae5ed9565286dcc4bb5eff8908e8600e1bea))
- **create-analog:** update template package.json deps ([#1789](https://github.com/analogjs/analog/issues/1789)) ([abb9900](https://github.com/analogjs/analog/commit/abb990046486bf08880813bed2a5caa5954d4976))
- **nx-plugin:** add caret to platform-server package for preset ([a97ad4b](https://github.com/analogjs/analog/commit/a97ad4bae8e8adfc54440321291794c4245b284b))
- **nx-plugin:** add css for tailwind, fix global import reference ([#1796](https://github.com/analogjs/analog/issues/1796)) ([28b9558](https://github.com/analogjs/analog/commit/28b955826ab3a00f998f7262fd68152475b920fe))
- **nx-plugin:** add fallback for json.files property in preset ([6e2241a](https://github.com/analogjs/analog/commit/6e2241a63ca5e921570341e38c46abb6441467f1))
- **nx-plugin:** ensure that tags option is used on app generation ([#1764](https://github.com/analogjs/analog/issues/1764)) ([df001b0](https://github.com/analogjs/analog/commit/df001b0bed89fb44baa6dc932b9c7e43c2e83eb8))
- **nx-plugin:** fix platform server dep for new app ([#1797](https://github.com/analogjs/analog/issues/1797)) ([c3d9660](https://github.com/analogjs/analog/commit/c3d966055e0174658c3f3c961106d70dc79c4309))
- **nx-plugin:** support migration for Angular v20 app component ([#1785](https://github.com/analogjs/analog/issues/1785)) ([7f2a240](https://github.com/analogjs/analog/commit/7f2a240195faf89da7063df1feb1371fd229407a))
- **storybook-angular:** prevent duplicate loading of analogjs plugins ([#1794](https://github.com/analogjs/analog/issues/1794)) ([6aeed12](https://github.com/analogjs/analog/commit/6aeed127caf31cc60fe11c1f5447afb6f6062a33))
- **vite-plugin-angular:** skip compilation for inline assets, .nx for HMR ([#1795](https://github.com/analogjs/analog/issues/1795)) ([0f4413a](https://github.com/analogjs/analog/commit/0f4413a6ecabbe41dbec3ad1249e3ef41691b6c6))
- **vite-plugin-angular:** trigger compilation from external templates/styles ([#1779](https://github.com/analogjs/analog/issues/1779)) ([e3a1f27](https://github.com/analogjs/analog/commit/e3a1f278b6e39bca4e1b14a4555e977b32ba341c))
- **vite-plugin-angular:** update file emitter after compilation ([#1812](https://github.com/analogjs/analog/issues/1812)) ([474b6cc](https://github.com/analogjs/analog/commit/474b6cc2f2713100781032016973ed9bb05e9825))
- **vite-plugin-nitro:** fix page handler URLs ([#1788](https://github.com/analogjs/analog/issues/1788)) ([5fdcf7f](https://github.com/analogjs/analog/commit/5fdcf7f4dadaaa48acd722983b1f9afb1273679f))

### Features

- add support for Vite 7.0 ([#1787](https://github.com/analogjs/analog/issues/1787)) ([5c1ec4a](https://github.com/analogjs/analog/commit/5c1ec4a5fccd39ef13501f64945fded7f4138a5c))
- **vite-plugin-nitro:** support static server side data fetching during prerendering ([#1771](https://github.com/analogjs/analog/issues/1771)) ([377cdd2](https://github.com/analogjs/analog/commit/377cdd227e005a0f73c01ad026a584834a49c044))

### Performance Improvements

- **vite-plugin-angular:** decrease dev server startup time by emitting files on demand ([#1807](https://github.com/analogjs/analog/issues/1807)) ([f829652](https://github.com/analogjs/analog/commit/f82965247d8ddfa938952af9e0a866b9534b9a05))

# [2.0.0-alpha.13](https://github.com/analogjs/analog/compare/v2.0.0-alpha.12...v2.0.0-alpha.13) (2025-06-09)

### Bug Fixes

- **vite-plugin-angular:** update file emitter after compilation ([#1812](https://github.com/analogjs/analog/issues/1812)) ([474b6cc](https://github.com/analogjs/analog/commit/474b6cc2f2713100781032016973ed9bb05e9825))

## [1.19.3-beta.1](https://github.com/analogjs/analog/compare/v1.19.2...v1.19.3-beta.1) (2025-07-30)

### Bug Fixes

- **vite-plugin-angular:** update file emitter after compilation ([#1812](https://github.com/analogjs/analog/issues/1812)) ([474b6cc](https://github.com/analogjs/analog/commit/474b6cc2f2713100781032016973ed9bb05e9825))

## [1.19.2](https://github.com/analogjs/analog/compare/v1.19.1...v1.19.2) (2025-07-28)

### Performance Improvements

- **vite-plugin-angular:** decrease dev server startup time by emitting files on demand ([#1807](https://github.com/analogjs/analog/issues/1807)) ([f829652](https://github.com/analogjs/analog/commit/f82965247d8ddfa938952af9e0a866b9534b9a05))

## [1.19.2-beta.1](https://github.com/analogjs/analog/compare/v1.19.1...v1.19.2-beta.1) (2025-07-28)

### Performance Improvements

- **vite-plugin-angular:** decrease dev server startup time by emitting files on demand ([#1807](https://github.com/analogjs/analog/issues/1807)) ([f829652](https://github.com/analogjs/analog/commit/f82965247d8ddfa938952af9e0a866b9534b9a05))

## [1.19.1](https://github.com/analogjs/analog/compare/v1.19.0...v1.19.1) (2025-07-08)

### Bug Fixes

- **nx-plugin:** add css for tailwind, fix global import reference ([#1796](https://github.com/analogjs/analog/issues/1796)) ([28b9558](https://github.com/analogjs/analog/commit/28b955826ab3a00f998f7262fd68152475b920fe))
- **nx-plugin:** fix platform server dep for new app ([#1797](https://github.com/analogjs/analog/issues/1797)) ([c3d9660](https://github.com/analogjs/analog/commit/c3d966055e0174658c3f3c961106d70dc79c4309))
- **storybook-angular:** prevent duplicate loading of analogjs plugins ([#1794](https://github.com/analogjs/analog/issues/1794)) ([6aeed12](https://github.com/analogjs/analog/commit/6aeed127caf31cc60fe11c1f5447afb6f6062a33))
- **vite-plugin-angular:** skip compilation for inline assets, .nx for HMR ([#1795](https://github.com/analogjs/analog/issues/1795)) ([0f4413a](https://github.com/analogjs/analog/commit/0f4413a6ecabbe41dbec3ad1249e3ef41691b6c6))

## [1.19.1-beta.4](https://github.com/analogjs/analog/compare/v1.19.1-beta.3...v1.19.1-beta.4) (2025-07-08)

### Bug Fixes

- **nx-plugin:** fix platform server dep for new app ([#1797](https://github.com/analogjs/analog/issues/1797)) ([c3d9660](https://github.com/analogjs/analog/commit/c3d966055e0174658c3f3c961106d70dc79c4309))

## [1.19.1-beta.3](https://github.com/analogjs/analog/compare/v1.19.1-beta.2...v1.19.1-beta.3) (2025-07-08)

### Bug Fixes

- **nx-plugin:** add css for tailwind, fix global import reference ([#1796](https://github.com/analogjs/analog/issues/1796)) ([28b9558](https://github.com/analogjs/analog/commit/28b955826ab3a00f998f7262fd68152475b920fe))

## [1.19.1-beta.2](https://github.com/analogjs/analog/compare/v1.19.1-beta.1...v1.19.1-beta.2) (2025-07-03)

### Bug Fixes

- **vite-plugin-angular:** skip compilation for inline assets, .nx for HMR ([#1795](https://github.com/analogjs/analog/issues/1795)) ([0f4413a](https://github.com/analogjs/analog/commit/0f4413a6ecabbe41dbec3ad1249e3ef41691b6c6))

## [1.19.1-beta.1](https://github.com/analogjs/analog/compare/v1.19.0...v1.19.1-beta.1) (2025-07-03)

### Bug Fixes

- **storybook-angular:** prevent duplicate loading of analogjs plugins ([#1794](https://github.com/analogjs/analog/issues/1794)) ([6aeed12](https://github.com/analogjs/analog/commit/6aeed127caf31cc60fe11c1f5447afb6f6062a33))

# [1.19.0](https://github.com/analogjs/analog/compare/v1.18.0...v1.19.0) (2025-06-26)

### Bug Fixes

- **create-analog:** add overrides for Vite 7 to templates ([07f0a88](https://github.com/analogjs/analog/commit/07f0a88b9bdb789d96c0823025bb6dee12d008b4))
- **create-analog:** remove extra comma from minimal template ([906998d](https://github.com/analogjs/analog/commit/906998d4f8ed2a5196b0baa563312c8b23252888))
- **create-analog:** update template package.json deps ([#1789](https://github.com/analogjs/analog/issues/1789)) ([abb9900](https://github.com/analogjs/analog/commit/abb990046486bf08880813bed2a5caa5954d4976))
- **nx-plugin:** add caret to platform-server package for preset ([a97ad4b](https://github.com/analogjs/analog/commit/a97ad4bae8e8adfc54440321291794c4245b284b))
- **nx-plugin:** support migration for Angular v20 app component ([#1785](https://github.com/analogjs/analog/issues/1785)) ([7f2a240](https://github.com/analogjs/analog/commit/7f2a240195faf89da7063df1feb1371fd229407a))
- **vite-plugin-nitro:** fix page handler URLs ([#1788](https://github.com/analogjs/analog/issues/1788)) ([5fdcf7f](https://github.com/analogjs/analog/commit/5fdcf7f4dadaaa48acd722983b1f9afb1273679f))

### Features

- add support for Vite 7.0 ([#1787](https://github.com/analogjs/analog/issues/1787)) ([5c1ec4a](https://github.com/analogjs/analog/commit/5c1ec4a5fccd39ef13501f64945fded7f4138a5c))

# [1.19.0-beta.5](https://github.com/analogjs/analog/compare/v1.19.0-beta.4...v1.19.0-beta.5) (2025-06-26)

### Bug Fixes

- **nx-plugin:** add caret to platform-server package for preset ([a97ad4b](https://github.com/analogjs/analog/commit/a97ad4bae8e8adfc54440321291794c4245b284b))

# [1.19.0-beta.4](https://github.com/analogjs/analog/compare/v1.19.0-beta.3...v1.19.0-beta.4) (2025-06-26)

### Bug Fixes

- **create-analog:** remove extra comma from minimal template ([906998d](https://github.com/analogjs/analog/commit/906998d4f8ed2a5196b0baa563312c8b23252888))

# [1.19.0-beta.3](https://github.com/analogjs/analog/compare/v1.19.0-beta.2...v1.19.0-beta.3) (2025-06-26)

### Bug Fixes

- **create-analog:** update template package.json deps ([#1789](https://github.com/analogjs/analog/issues/1789)) ([abb9900](https://github.com/analogjs/analog/commit/abb990046486bf08880813bed2a5caa5954d4976))

# [1.19.0-beta.2](https://github.com/analogjs/analog/compare/v1.19.0-beta.1...v1.19.0-beta.2) (2025-06-25)

### Bug Fixes

- **create-analog:** add overrides for Vite 7 to templates ([07f0a88](https://github.com/analogjs/analog/commit/07f0a88b9bdb789d96c0823025bb6dee12d008b4))

# [1.19.0-beta.1](https://github.com/analogjs/analog/compare/v1.18.1-beta.2...v1.19.0-beta.1) (2025-06-25)

### Features

- add support for Vite 7.0 ([#1787](https://github.com/analogjs/analog/issues/1787)) ([5c1ec4a](https://github.com/analogjs/analog/commit/5c1ec4a5fccd39ef13501f64945fded7f4138a5c))

## [1.18.1-beta.2](https://github.com/analogjs/analog/compare/v1.18.1-beta.1...v1.18.1-beta.2) (2025-06-25)

### Bug Fixes

- **vite-plugin-nitro:** fix page handler URLs ([#1788](https://github.com/analogjs/analog/issues/1788)) ([5fdcf7f](https://github.com/analogjs/analog/commit/5fdcf7f4dadaaa48acd722983b1f9afb1273679f))

## [1.18.1-beta.1](https://github.com/analogjs/analog/compare/v1.18.0...v1.18.1-beta.1) (2025-06-21)

### Bug Fixes

- **nx-plugin:** support migration for Angular v20 app component ([#1785](https://github.com/analogjs/analog/issues/1785)) ([7f2a240](https://github.com/analogjs/analog/commit/7f2a240195faf89da7063df1feb1371fd229407a))

# [1.18.0](https://github.com/analogjs/analog/compare/v1.17.1...v1.18.0) (2025-06-20)

### Bug Fixes

- **create-analog:** fix template and styles for SFCs ([#1778](https://github.com/analogjs/analog/issues/1778)) ([902fe23](https://github.com/analogjs/analog/commit/902fe23e56b4ba542bc0da0583921aad5054d0f5))
- **create-analog:** update template dependencies to Angular v20 ([#1768](https://github.com/analogjs/analog/issues/1768)) ([8e1fae5](https://github.com/analogjs/analog/commit/8e1fae5ed9565286dcc4bb5eff8908e8600e1bea))
- **nx-plugin:** add fallback for json.files property in preset ([6e2241a](https://github.com/analogjs/analog/commit/6e2241a63ca5e921570341e38c46abb6441467f1))
- **nx-plugin:** ensure that tags option is used on app generation ([#1764](https://github.com/analogjs/analog/issues/1764)) ([df001b0](https://github.com/analogjs/analog/commit/df001b0bed89fb44baa6dc932b9c7e43c2e83eb8))
- **vite-plugin-angular:** trigger compilation from external templates/styles ([#1779](https://github.com/analogjs/analog/issues/1779)) ([e3a1f27](https://github.com/analogjs/analog/commit/e3a1f278b6e39bca4e1b14a4555e977b32ba341c))

### Features

- **vite-plugin-nitro:** support static server side data fetching during prerendering ([#1771](https://github.com/analogjs/analog/issues/1771)) ([377cdd2](https://github.com/analogjs/analog/commit/377cdd227e005a0f73c01ad026a584834a49c044))

# [1.18.0-beta.4](https://github.com/analogjs/analog/compare/v1.18.0-beta.3...v1.18.0-beta.4) (2025-06-20)

### Bug Fixes

- **nx-plugin:** add fallback for json.files property in preset ([6e2241a](https://github.com/analogjs/analog/commit/6e2241a63ca5e921570341e38c46abb6441467f1))

# [1.18.0-beta.3](https://github.com/analogjs/analog/compare/v1.18.0-beta.2...v1.18.0-beta.3) (2025-06-19)

### Bug Fixes

- **vite-plugin-angular:** trigger compilation from external templates/styles ([#1779](https://github.com/analogjs/analog/issues/1779)) ([e3a1f27](https://github.com/analogjs/analog/commit/e3a1f278b6e39bca4e1b14a4555e977b32ba341c))

# [1.18.0-beta.2](https://github.com/analogjs/analog/compare/v1.18.0-beta.1...v1.18.0-beta.2) (2025-06-17)

### Bug Fixes

- **create-analog:** fix template and styles for SFCs ([#1778](https://github.com/analogjs/analog/issues/1778)) ([902fe23](https://github.com/analogjs/analog/commit/902fe23e56b4ba542bc0da0583921aad5054d0f5))

# [1.18.0-beta.1](https://github.com/analogjs/analog/compare/v1.17.2-beta.1...v1.18.0-beta.1) (2025-06-13)

### Features

- **vite-plugin-nitro:** support static server side data fetching during prerendering ([#1771](https://github.com/analogjs/analog/issues/1771)) ([377cdd2](https://github.com/analogjs/analog/commit/377cdd227e005a0f73c01ad026a584834a49c044))

## [1.17.2-beta.1](https://github.com/analogjs/analog/compare/v1.17.1...v1.17.2-beta.1) (2025-06-09)

### Bug Fixes

- **create-analog:** update template dependencies to Angular v20 ([#1768](https://github.com/analogjs/analog/issues/1768)) ([8e1fae5](https://github.com/analogjs/analog/commit/8e1fae5ed9565286dcc4bb5eff8908e8600e1bea))
- **nx-plugin:** ensure that tags option is used on app generation ([#1764](https://github.com/analogjs/analog/issues/1764)) ([df001b0](https://github.com/analogjs/analog/commit/df001b0bed89fb44baa6dc932b9c7e43c2e83eb8))

## [1.17.1-beta.3](https://github.com/analogjs/analog/compare/v1.17.1-beta.2...v1.17.1-beta.3) (2025-06-03)

### Bug Fixes

- **nx-plugin:** ensure that tags option is used on app generation ([#1764](https://github.com/analogjs/analog/issues/1764)) ([df001b0](https://github.com/analogjs/analog/commit/df001b0bed89fb44baa6dc932b9c7e43c2e83eb8))

# [2.0.0-alpha.12](https://github.com/analogjs/analog/compare/v2.0.0-alpha.11...v2.0.0-alpha.12) (2025-05-29)

### Bug Fixes

- **nx-plugin:** improve application template for Angular CLI workspaces ([#1747](https://github.com/analogjs/analog/issues/1747)) ([f9b6033](https://github.com/analogjs/analog/commit/f9b60330c2fa8e53bf73a28b9a83c2687cc1dc88))
- **nx-plugin:** install @nx/angular package for preset ([#1746](https://github.com/analogjs/analog/issues/1746)) ([3369b75](https://github.com/analogjs/analog/commit/3369b7534bd61a869b41105fce3a0219f93c420d))
- **nx-plugin:** keep dependencies after migration ([#1749](https://github.com/analogjs/analog/issues/1749)) ([2dc8a0d](https://github.com/analogjs/analog/commit/2dc8a0d6f803706050220b166f87b7902b47bb83))
- **nx-plugin:** update Angular migration command and scripts ([#1748](https://github.com/analogjs/analog/issues/1748)) ([8a1c12b](https://github.com/analogjs/analog/commit/8a1c12b8bf412dfa9b8b273b30458ba5b6238a22))
- **vite-plugin-nitro:** resolve SSR entry point in subdirectory ([#1750](https://github.com/analogjs/analog/issues/1750)) ([b59d21c](https://github.com/analogjs/analog/commit/b59d21c3f0dec258966d91d92a429a2fbbd9a5b2))

### Features

- add support for Angular v20 ([#1751](https://github.com/analogjs/analog/issues/1751)) ([6d69e06](https://github.com/analogjs/analog/commit/6d69e0621fae2363ba43454fbcc90806b36bc6b7))
- **nx-plugin:** use Angular app generator for new apps ([#1745](https://github.com/analogjs/analog/issues/1745)) ([a2dcbbf](https://github.com/analogjs/analog/commit/a2dcbbf23b40033c1628e6ca4106033141a44b8e))

# [2.0.0-alpha.11](https://github.com/analogjs/analog/compare/v2.0.0-alpha.10...v2.0.0-alpha.11) (2025-05-23)

### Bug Fixes

- **create-analog:** use latest version of marked w/shiki, fix tailwind support ([#1736](https://github.com/analogjs/analog/issues/1736)) ([3bebec9](https://github.com/analogjs/analog/commit/3bebec99b08fb653eebc2a66c28fe9727d6f2283))
- **vite-plugin-angular:** fix live reload and move to separate plugin ([#1739](https://github.com/analogjs/analog/issues/1739)) ([0204e30](https://github.com/analogjs/analog/commit/0204e304b2d71d72c1c3cafe5222a3734dc920d2))
- **vite-plugin-angular:** normalize version string for pending tasks replacement ([#1731](https://github.com/analogjs/analog/issues/1731)) ([624696c](https://github.com/analogjs/analog/commit/624696c6ce1061951373dc0a94b29710d8997eaa))

# [2.0.0-alpha.10](https://github.com/analogjs/analog/compare/v2.0.0-alpha.9...v2.0.0-alpha.10) (2025-05-12)

### Bug Fixes

- **nx-plugin:** update Angular v19 template files ([#1720](https://github.com/analogjs/analog/issues/1720)) ([9b1e065](https://github.com/analogjs/analog/commit/9b1e06576c491093d18ac03622e12b57cf5aa9d1))
- **platform:** add support for Nx 21 release ([#1727](https://github.com/analogjs/analog/issues/1727)) ([ef442a7](https://github.com/analogjs/analog/commit/ef442a7ae2a1292535ea9e22d65998d56f45a4b9))
- **storybook-angular:** include preset as ESM for Windows support ([#1725](https://github.com/analogjs/analog/issues/1725)) ([c8bace5](https://github.com/analogjs/analog/commit/c8bace5c221e90fcab97c5c25eca8ec92fa6981f))
- **vite-plugin-angular:** adjust output path for library dts files ([#1728](https://github.com/analogjs/analog/issues/1728)) ([54390e0](https://github.com/analogjs/analog/commit/54390e019a0841ad3d538275197b71b8bbc3f60f))
- **vite-plugin-angular:** defer initial compilation in Vitest VSCode extension ([#1721](https://github.com/analogjs/analog/issues/1721)) ([fc89624](https://github.com/analogjs/analog/commit/fc896241683cc1c74fdb21b5565cf82e0549d522))
- **vite-plugin-angular:** improve support for building Angular libraries ([#1724](https://github.com/analogjs/analog/issues/1724)) ([a2d9141](https://github.com/analogjs/analog/commit/a2d9141c72cd56575138dcfe9f54e36768b33b30))
- **vite-plugin-nitro:** check for custom apiPrefix with api directory ([#1715](https://github.com/analogjs/analog/issues/1715)) ([11c4f36](https://github.com/analogjs/analog/commit/11c4f36bb76e74dda2cffa08a6b17dd6cea069c4))

### Performance Improvements

- **vite-plugin-angular:** optimize memory usage for large workspaces ([#1719](https://github.com/analogjs/analog/issues/1719)) ([6364190](https://github.com/analogjs/analog/commit/6364190da3212d1d29fded36fe9d2deea1fa7be5))

# [2.0.0-alpha.9](https://github.com/analogjs/analog/compare/v2.0.0-alpha.8...v2.0.0-alpha.9) (2025-04-29)

### Bug Fixes

- **nx-plugin:** add middleware include to app templates, update docs ([#1701](https://github.com/analogjs/analog/issues/1701)) ([1ff4ebb](https://github.com/analogjs/analog/commit/1ff4ebb1f0dee0857ee5f4f86a0c18962f731b57))
- **platform:** align logic for determining client only rendering ([#1695](https://github.com/analogjs/analog/issues/1695)) ([1f7f560](https://github.com/analogjs/analog/commit/1f7f5601f43e4a9dd99c4783a20eaeb2b55b83a3))
- **platform:** allow marked extensions to add new renderers ([#1708](https://github.com/analogjs/analog/issues/1708)) ([a0bfb70](https://github.com/analogjs/analog/commit/a0bfb705c097f12bfd13f46f8da516c1eff0033c))
- **storybook-angular:** adjust peer deps versions ([0042da6](https://github.com/analogjs/analog/commit/0042da6955e170f6f9e2ee6865e0b72525318366))
- **storybook-angular:** adjust vite peer dep ([17e23d5](https://github.com/analogjs/analog/commit/17e23d5bd75d56e6f5957ff7509c649ad807a226))
- **storybook-angular:** move storybook to peer deps ([dc91f4b](https://github.com/analogjs/analog/commit/dc91f4be0af0dcccef4b0380b0861399e3cf185d))
- **storybook-angular:** only include explicit deps in package.json ([#1703](https://github.com/analogjs/analog/issues/1703)) ([63ef9fe](https://github.com/analogjs/analog/commit/63ef9fec6a9b66637192ec0cf4e30820e0258e43))
- **vite-plugin-angular:** allow the plugin to be imported with commonjs/require ([#1710](https://github.com/analogjs/analog/issues/1710)) ([84cb758](https://github.com/analogjs/analog/commit/84cb758f6bb256fa5c9875a6bdf5564bcbc80ca5))
- **vite-plugin-angular:** check for compiler when using JiT and HMR ([#1693](https://github.com/analogjs/analog/issues/1693)) ([0173944](https://github.com/analogjs/analog/commit/01739448589da6100a3b9cfd4274174db3f1050e))
- **vite-plugin-nitro:** fix behavior when opting out of prerendering ([#1688](https://github.com/analogjs/analog/issues/1688)) ([aa7f02a](https://github.com/analogjs/analog/commit/aa7f02abc457d2d8d7a2af97b4fb1847ebb0ae19))
- **vite-plugin-nitro:** remove compressed index files for SSR-only rendering ([#1700](https://github.com/analogjs/analog/issues/1700)) ([06419c1](https://github.com/analogjs/analog/commit/06419c108f7753a50990e85ee28995c50affc079))

### Features

- **content:** add ability to pass extensions to marked instance ([#1707](https://github.com/analogjs/analog/issues/1707)) ([47d1598](https://github.com/analogjs/analog/commit/47d15989fdcfa3a9dfa072ebe5925381b6812cbb))
- introduce @analogjs/storybook-angular package ([#1699](https://github.com/analogjs/analog/issues/1699)) ([f0c5760](https://github.com/analogjs/analog/commit/f0c5760226fe6c80b63e6c521d2ecaacdb2f3b86))
- **nx-plugin:** update templates to use Tailwind version 4.x ([#1692](https://github.com/analogjs/analog/issues/1692)) ([2e561ed](https://github.com/analogjs/analog/commit/2e561ed41e2be22893115455a2f57f6082856a58))
- **vite-plugin-nitro:** make source root configurable/optional ([#1681](https://github.com/analogjs/analog/issues/1681)) ([6477173](https://github.com/analogjs/analog/commit/6477173e7b4ab3759421b96bbd4c6df1aea25b05))

# [2.0.0-alpha.8](https://github.com/analogjs/analog/compare/v2.0.0-alpha.7...v2.0.0-alpha.8) (2025-04-09)

### Bug Fixes

- **nx-plugin:** adjust marked-mangle version ([cdad143](https://github.com/analogjs/analog/commit/cdad14326bda0ee589d8bc7d91c1e1f446309469))
- **nx-plugin:** update marked dependencies for Nx generator/preset ([#1668](https://github.com/analogjs/analog/issues/1668)) ([2a7dba5](https://github.com/analogjs/analog/commit/2a7dba5bc90d181a7d57060c764305eb280eeae2))
- **vite-plugin-angular:** reenables test bed and jit mode for partial compilations ([#1675](https://github.com/analogjs/analog/issues/1675)) ([2d9999d](https://github.com/analogjs/analog/commit/2d9999d57798250949133ea3d75d6057d465ecad))

# [2.0.0-alpha.7](https://github.com/analogjs/analog/compare/v2.0.0-alpha.6...v2.0.0-alpha.7) (2025-04-01)

### Bug Fixes

- **vite-plugin-angular:** update angular-storybook-plugin with @storybook/angular v8.6.8+ ([#1661](https://github.com/analogjs/analog/issues/1661)) ([6ab7038](https://github.com/analogjs/analog/commit/6ab7038bf1f035324836109e8dafc141d0441371))
- **vite-plugin-nitro:** disable internal autoImports by default ([#1665](https://github.com/analogjs/analog/issues/1665)) ([1d09c74](https://github.com/analogjs/analog/commit/1d09c74edb6f18879aaaf2d3ae9305ed7989f9b9))

### Features

- **content:** update marked to latest version and fix custom renderer compatibility ([#1658](https://github.com/analogjs/analog/issues/1658)) ([ade8a0a](https://github.com/analogjs/analog/commit/ade8a0a7c47fd5906db2ff35f950546a6022e97b))
- **vite-plugin-nitro:** allow customization of sitemap definition for prerendered routes ([#1650](https://github.com/analogjs/analog/issues/1650)) ([7edff18](https://github.com/analogjs/analog/commit/7edff1869f906d88ddd482f93d7fc8400539ed19))
- **vite-plugin-nitro:** update nitropack to 2.11.x ([#1666](https://github.com/analogjs/analog/issues/1666)) ([8414192](https://github.com/analogjs/analog/commit/8414192db6154f62a7147fb78d6c607bada75956))

### Performance Improvements

- **vite-plugin-nitro:** remove server assets from build process ([#1656](https://github.com/analogjs/analog/issues/1656)) ([5a148d7](https://github.com/analogjs/analog/commit/5a148d7a58dd187c4606b32bf04c9b7e4dae83df))

# [2.0.0-alpha.6](https://github.com/analogjs/analog/compare/v2.0.0-alpha.5...v2.0.0-alpha.6) (2025-03-18)

### Bug Fixes

- **create-analog:** remove overrides from templates for Vite/Vitest ([#1640](https://github.com/analogjs/analog/issues/1640)) ([e428f80](https://github.com/analogjs/analog/commit/e428f80c00280569630b849f237efa6a3e9c331d))
- **nx-plugin:** add check for nx version inside generator for Vite/Vitest ([#1635](https://github.com/analogjs/analog/issues/1635)) ([9db028c](https://github.com/analogjs/analog/commit/9db028cec93eccb19ec0a518a590b3896c64d503))
- **nx-plugin:** overwrite files array when setting up Vitest ([#1646](https://github.com/analogjs/analog/issues/1646)) ([17f5c65](https://github.com/analogjs/analog/commit/17f5c652ee9a07cf2c5307c19fd57dc5e2bc4afb))
- **router:** set full parent path for route path on debug page ([#1632](https://github.com/analogjs/analog/issues/1632)) ([ccfeca5](https://github.com/analogjs/analog/commit/ccfeca523e605a23d4c1c15d2f131583859d926f))
- **vite-plugin-nitro:** bump esbuild dependency to 0.25.0 ([#1641](https://github.com/analogjs/analog/issues/1641)) ([72dff37](https://github.com/analogjs/analog/commit/72dff373df32989a5930a51e3278fbc99ad3e804))
- **vite-plugin-nitro:** handle Nitro Base URL for API routes in development ([#1653](https://github.com/analogjs/analog/issues/1653)) ([5eeff15](https://github.com/analogjs/analog/commit/5eeff15be49b1cfddbd4d6f0938183ba9ef9e01f))

# [2.0.0-alpha.5](https://github.com/analogjs/analog/compare/v2.0.0-alpha.4...v2.0.0-alpha.5) (2025-02-26)

### Bug Fixes

- **router:** properly parse json response in the FormAction ([#1605](https://github.com/analogjs/analog/issues/1605)) ([6a8fc20](https://github.com/analogjs/analog/commit/6a8fc20037d28720b9aa809ef1670f2f6b19ee6b))
- **vite-plugin-angular:** add detection for Vitest CLI in watch mode ([#1602](https://github.com/analogjs/analog/issues/1602)) ([9cae439](https://github.com/analogjs/analog/commit/9cae43967c62dad40cba9500dc78071a5601b33b))
- **vite-plugin-angular:** add exception for agx to resourceNameToFileName ([#1595](https://github.com/analogjs/analog/issues/1595)) ([718a0dc](https://github.com/analogjs/analog/commit/718a0dcd52ce50a51dec9458385a0fa070b8be07))
- **vite-plugin-angular:** cache MarkedSetupService creation ([#1584](https://github.com/analogjs/analog/issues/1584)) ([9b8c90d](https://github.com/analogjs/analog/commit/9b8c90d1451844867ba3b7d79b0aaa11b5428527))
- **vite-plugin-angular:** cache resource reads for agx files ([#1587](https://github.com/analogjs/analog/issues/1587)) ([3eb5fa9](https://github.com/analogjs/analog/commit/3eb5fa95fb85a577dc7eca325b775599e413ee9e))
- **vite-plugin-angular:** check for style extension in resourceNameToFileName ([#1596](https://github.com/analogjs/analog/issues/1596)) ([4ff66a4](https://github.com/analogjs/analog/commit/4ff66a4ddcfe29534d1c680230f7ddfd6b5bb0f2))
- **vite-plugin-angular:** remove check for Vitest command in watch mode ([#1606](https://github.com/analogjs/analog/issues/1606)) ([744ed1f](https://github.com/analogjs/analog/commit/744ed1fcf8f2f3228177698fc81fc64d1648110e))
- **vite-plugin-angular:** support double quotes in analog import attributes ([#1590](https://github.com/analogjs/analog/issues/1590)) ([0b4e245](https://github.com/analogjs/analog/commit/0b4e245a37774c5bcc448029cfb3fd558636d96f))
- **vitest-angular:** expand semver range of @angular-devkit/architect ([#1611](https://github.com/analogjs/analog/issues/1611)) ([272eabc](https://github.com/analogjs/analog/commit/272eabc529e6f1000dcad9c9185a36a150ca586e))

### Features

- **vite-plugin-nitro:** add support for API routes without middleware/proxy ([#1621](https://github.com/analogjs/analog/issues/1621)) ([a57ef2a](https://github.com/analogjs/analog/commit/a57ef2ad9869cf2686e6f9bddc8386f02540a53d))
- **vite-plugin-nitro:** add support for hybrid server side rendering at runtime ([#1623](https://github.com/analogjs/analog/issues/1623)) ([fa81e94](https://github.com/analogjs/analog/commit/fa81e948095462012aba8b96f45c80d1ece2fc04))
- **vite-plugin-nitro:** implement support for Vite Environment API ([#1618](https://github.com/analogjs/analog/issues/1618)) ([74a5f52](https://github.com/analogjs/analog/commit/74a5f52b6491d6995ee7b698da04d64f2bd0ec10))
- **vitest-angular:** add support for snapshot updates in test builder ([#1626](https://github.com/analogjs/analog/issues/1626)) ([4581f8b](https://github.com/analogjs/analog/commit/4581f8b69e3226512c098b93aff3df84e2b39a68))

# [2.0.0-alpha.4](https://github.com/analogjs/analog/compare/v2.0.0-alpha.3...v2.0.0-alpha.4) (2025-01-27)

### Bug Fixes

- **create-analog:** add overrides for Vite 6/Vitest 3 to templates ([#1575](https://github.com/analogjs/analog/issues/1575)) ([24de7c1](https://github.com/analogjs/analog/commit/24de7c14febff35309000f944bc0e09921fff045))
- **create-analog:** set root in angular.json for templates ([#1578](https://github.com/analogjs/analog/issues/1578)) ([f8de730](https://github.com/analogjs/analog/commit/f8de730f859424368e54643d470cacbfb940bb12))
- **nx-plugin:** add SuperJSON transformer to the tRPC template ([#1560](https://github.com/analogjs/analog/issues/1560)) ([a6c08d4](https://github.com/analogjs/analog/commit/a6c08d4d3a3bb17cff10eac56a7b3451177a6e23))
- **nx-plugin:** bump @analogjs/trpc package for preset ([#1569](https://github.com/analogjs/analog/issues/1569)) ([fc575f8](https://github.com/analogjs/analog/commit/fc575f8d02935f6a51ee064cfa4da711a7762c74))
- **nx-plugin:** ensure correct installation of Angular/Vite packages ([#1566](https://github.com/analogjs/analog/issues/1566)) ([48ca6f7](https://github.com/analogjs/analog/commit/48ca6f77f3d5904bb350f90138b38d60613d00bb))
- **platform:** add @tanstack/angular-query-experimental to the internal SSR deps list ([#1558](https://github.com/analogjs/analog/issues/1558)) ([c382e88](https://github.com/analogjs/analog/commit/c382e88c857d6fdef41f0b98c6a2ba5a58dde495))
- **trpc:** separate client/server imports ([#1567](https://github.com/analogjs/analog/issues/1567)) ([dd0d63b](https://github.com/analogjs/analog/commit/dd0d63b3b30fa21649928c1d70ecfd1f9c7ed5f6))
- **vite-plugin-angular:** disable type checking diagnostics in vite plugin by default ([#1552](https://github.com/analogjs/analog/issues/1552)) ([2945ea8](https://github.com/analogjs/analog/commit/2945ea82d7a3a8f1f07d23bfb61a48f95a698d27))
- **vite-plugin-angular:** fix component HMR with angular 19.1.2 ([#1563](https://github.com/analogjs/analog/issues/1563)) ([ee58f28](https://github.com/analogjs/analog/commit/ee58f28b33aa652b29480eeb887acaa183ed21b5))
- **vite-plugin-angular:** fix SSG and HMR of external component stylesheets ([#1548](https://github.com/analogjs/analog/issues/1548)) ([e6de3d7](https://github.com/analogjs/analog/commit/e6de3d71acb292b9abb6e5939fea9902a2a41d38))
- **vite-plugin-angular:** only store valid HMR updates and clear updates on a full page reload ([#1550](https://github.com/analogjs/analog/issues/1550)) ([aaa7d1a](https://github.com/analogjs/analog/commit/aaa7d1ae259a9842e366c0db2b52d2f2c752e027))
- **vite-plugin-angular:** unwrap typechecking diagnostic messages ([#1576](https://github.com/analogjs/analog/issues/1576)) ([6b9e71f](https://github.com/analogjs/analog/commit/6b9e71fda3289ca3c98de640f17eabce880ed83e))
- **vite-plugin-angular:** use whole angular version for pending tasks replacement ([#1555](https://github.com/analogjs/analog/issues/1555)) ([5f8bedb](https://github.com/analogjs/analog/commit/5f8bedbcd990c5146c904e1d1757a477f8b55878))

### Features

- add support for Vite 6 and Vitest 3 ([#1573](https://github.com/analogjs/analog/issues/1573)) ([0df2c77](https://github.com/analogjs/analog/commit/0df2c77d9f48bbbdaf154f1602d8d5cde9b5d218))

# [2.0.0-alpha.3](https://github.com/analogjs/analog/compare/v2.0.0-alpha.2...v2.0.0-alpha.3) (2025-01-07)

### Bug Fixes

- analyze files for HMR updates ([a1fad0a](https://github.com/analogjs/analog/commit/a1fad0a96ffa4960ecd0beb907164e2538999daa))
- **vite-plugin-angular:** correctly implement HMR of component styles ([#1542](https://github.com/analogjs/analog/issues/1542)) ([5ec113f](https://github.com/analogjs/analog/commit/5ec113f3d789336ca0753c78c3a83b29263710df))
- **vite-plugin-angular:** fix HMR of component styles w/tsconfig flag ([#1539](https://github.com/analogjs/analog/issues/1539)) ([6b9c75c](https://github.com/analogjs/analog/commit/6b9c75cf29cd3539b5b4d93606ba43ef41c351f1))
- **vite-plugin-angular:** fix HMR of component styles w/tsconfig flag ([#1539](https://github.com/analogjs/analog/issues/1539)) ([ee67cc6](https://github.com/analogjs/analog/commit/ee67cc62d3bce1b0190e28d3b542a520137798c7))
- **vite-plugin-angular:** invalidation fixes for HMR/live reload ([#1526](https://github.com/analogjs/analog/issues/1526)) ([7b783d9](https://github.com/analogjs/analog/commit/7b783d9d114f5050a14786254aab6d3f198cc893))
- **vite-plugin-angular:** skip rebuilds before invalidation during testing ([#1536](https://github.com/analogjs/analog/issues/1536)) ([4610be7](https://github.com/analogjs/analog/commit/4610be7378392662bec3a56f63290cc15ce721cc))
- **vite-plugin-angular:** use ssr.noExternal for matching libraries during testing ([#1545](https://github.com/analogjs/analog/issues/1545)) ([3f365e9](https://github.com/analogjs/analog/commit/3f365e9b9bdcb45573977270c8c4136b0a592e10))
- **vite-plugin-nitro:** normalize outputPaths for app hosting ([09b1fa5](https://github.com/analogjs/analog/commit/09b1fa57a5dd038d5631febe5091311c0d9e1050))

### Features

- **vite-plugin-angular:** fix .ts typechecking and add disableTypeChecking option ([#1538](https://github.com/analogjs/analog/issues/1538)) ([56b0ffe](https://github.com/analogjs/analog/commit/56b0ffe42db52d76fc12ee22f895917f2be3b4a5))
- **vite-plugin-angular:** introduce support for Angular v19 HMR/live reload ([#1523](https://github.com/analogjs/analog/issues/1523)) ([0602a8f](https://github.com/analogjs/analog/commit/0602a8f79ae3c16897c966f3defe7ac3309c32a6))
- **vite-plugin-nitro:** add support for Firebase App Hosting deployment ([#1529](https://github.com/analogjs/analog/issues/1529)) ([3657bf1](https://github.com/analogjs/analog/commit/3657bf17c1f2c3ee03bd008de008b6fdf80b2795))
- **vitest-angular:** add UI and coverage options to test builder ([#1521](https://github.com/analogjs/analog/issues/1521)) ([026b3dc](https://github.com/analogjs/analog/commit/026b3dce2f5cfe07da65922496b4c366642b3788))

### Performance Improvements

- **platform:** exclude TypeScript files from Vite esbuild plugin ([#1543](https://github.com/analogjs/analog/issues/1543)) ([de85100](https://github.com/analogjs/analog/commit/de851003761a77e6f536a0c8a43351f5f21274de))

### Reverts

- Revert "fix(vite-plugin-angular): fix HMR of component styles" ([#1544](https://github.com/analogjs/analog/issues/1544)) ([eff770c](https://github.com/analogjs/analog/commit/eff770c7e40ce3eb6fe3fe523596c672f1f4fb8c))

# [2.0.0-alpha.2](https://github.com/analogjs/analog/compare/v2.0.0-alpha.1...v2.0.0-alpha.2) (2024-12-23)

### Bug Fixes

- **vitest-angular:** reuse vitest server in watch mode for build-test ([#1519](https://github.com/analogjs/analog/issues/1519)) ([724d1f1](https://github.com/analogjs/analog/commit/724d1f13caa55c6fc315321ef75d29eff9b96e41))

### Features

- **router:** introduce support for Analog Server Components ([#1518](https://github.com/analogjs/analog/issues/1518)) ([44289b0](https://github.com/analogjs/analog/commit/44289b0008a9a62288d22866ec089f48fa502d80))
- **vite-plugin-angular:** introduce support for Angular v19 HMR/live reload ([3820dc4](https://github.com/analogjs/analog/commit/3820dc4e000c216216d881e7ee4e3fad4fb13d3c))

# [2.0.0-alpha.1](https://github.com/analogjs/analog/compare/v1.10.3...v2.0.0-alpha.1) (2024-12-17)

### Features

- upgrade to Vite 6.x ([5ce9829](https://github.com/analogjs/analog/commit/5ce9829a87b586a178a29d041f2a9221661f72f8))

### BREAKING CHANGES

- The base version of Vite is updated.

BEFORE:

Vite 5.x is the base version.

AFTER:

Vite 6.x is the base version.

# [1.11.0-beta.1](https://github.com/analogjs/analog/compare/v1.10.3...v1.11.0-beta.1) (2024-12-20)

### Bug Fixes

- **vitest-angular:** reuse vitest server in watch mode for build-test ([#1519](https://github.com/analogjs/analog/issues/1519)) ([724d1f1](https://github.com/analogjs/analog/commit/724d1f13caa55c6fc315321ef75d29eff9b96e41))

### Features

- **router:** introduce support for Analog Server Components ([#1518](https://github.com/analogjs/analog/issues/1518)) ([44289b0](https://github.com/analogjs/analog/commit/44289b0008a9a62288d22866ec089f48fa502d80))

## [1.10.3](https://github.com/analogjs/analog/compare/v1.10.2...v1.10.3) (2024-12-17)

### Bug Fixes

- **platform:** add front-matter for default optimization ([#1510](https://github.com/analogjs/analog/issues/1510)) ([faab0d5](https://github.com/analogjs/analog/commit/faab0d5d9c23ac571cc1be77efdbaf99b8db0a3c))
- **vitest-angular:** set watch mode flag when passed from CLI args ([#1508](https://github.com/analogjs/analog/issues/1508)) ([f4fbe77](https://github.com/analogjs/analog/commit/f4fbe77b7c819bdb601cd4cfa2c041038f85ace5))
- **vitest-angular:** use vite overrides to pass test watch mode ([#1509](https://github.com/analogjs/analog/issues/1509)) ([438571f](https://github.com/analogjs/analog/commit/438571fc847ed9cf1594e7efac9c510b812c1cd0))

## [1.10.3-beta.3](https://github.com/analogjs/analog/compare/v1.10.3-beta.2...v1.10.3-beta.3) (2024-12-17)

### Bug Fixes

- **platform:** add front-matter for default optimization ([#1510](https://github.com/analogjs/analog/issues/1510)) ([faab0d5](https://github.com/analogjs/analog/commit/faab0d5d9c23ac571cc1be77efdbaf99b8db0a3c))

## [1.10.3-beta.2](https://github.com/analogjs/analog/compare/v1.10.3-beta.1...v1.10.3-beta.2) (2024-12-17)

### Bug Fixes

- **vitest-angular:** use vite overrides to pass test watch mode ([#1509](https://github.com/analogjs/analog/issues/1509)) ([438571f](https://github.com/analogjs/analog/commit/438571fc847ed9cf1594e7efac9c510b812c1cd0))

## [1.10.3-beta.1](https://github.com/analogjs/analog/compare/v1.10.2...v1.10.3-beta.1) (2024-12-17)

### Bug Fixes

- **vitest-angular:** set watch mode flag when passed from CLI args ([#1508](https://github.com/analogjs/analog/issues/1508)) ([f4fbe77](https://github.com/analogjs/analog/commit/f4fbe77b7c819bdb601cd4cfa2c041038f85ace5))

## [1.10.2](https://github.com/analogjs/analog/compare/v1.10.1...v1.10.2) (2024-12-16)

### Bug Fixes

- **create-analog:** remove override for @nx/angular package ([#1487](https://github.com/analogjs/analog/issues/1487)) ([cb3d70b](https://github.com/analogjs/analog/commit/cb3d70bc1a5a2451c29f43e04d98e29826a07f40))
- **create-analog:** set root property to empty on angular.json ([#1481](https://github.com/analogjs/analog/issues/1481)) ([d9cdbe2](https://github.com/analogjs/analog/commit/d9cdbe20b82145bc24662ae1bdbd5d86b4f202e2))
- exclude astro-app from builds ([ebabc90](https://github.com/analogjs/analog/commit/ebabc90b486169796d45f71e1c80d59a1d3fe584))
- **nx-plugin:** update Nx preset to 20.x and Angular 19.x ([#1484](https://github.com/analogjs/analog/issues/1484)) ([7d8ee23](https://github.com/analogjs/analog/commit/7d8ee23498e483a5026a00c819ee05de8e62bc23))
- **vite-plugin-angular:** fix Angular v18/v19 support for ɵPendingTasks ([#1497](https://github.com/analogjs/analog/issues/1497)) ([3215ab4](https://github.com/analogjs/analog/commit/3215ab4e0dfb67d694d660ce21087d182bcb8be5))
- **vite-plugin-angular:** only apply sourcemap transform to TS files during testing ([#1500](https://github.com/analogjs/analog/issues/1500)) ([0b56d46](https://github.com/analogjs/analog/commit/0b56d463ac75f3d917919e2f658f171a68b5cd26))
- **vite-plugin-angular:** process call expr and property access expr property ([#1498](https://github.com/analogjs/analog/issues/1498)) ([cf7db8f](https://github.com/analogjs/analog/commit/cf7db8f05902fa138c8f1e0042c01430e5ef7ab9))
- **vite-plugin-angular:** process destructured objects ([#1499](https://github.com/analogjs/analog/issues/1499)) ([cba76da](https://github.com/analogjs/analog/commit/cba76da9156f2d1c8b4d50d104e057ff5da78c9d))
- **vite-plugin-angular:** properly transform files during testing with watch mode ([#1503](https://github.com/analogjs/analog/issues/1503)) ([6d9179f](https://github.com/analogjs/analog/commit/6d9179f5e624d9ff65c8f1069424b07903cd9865))
- **vite-plugin-angular:** resolve JIT external template/style files ([#1493](https://github.com/analogjs/analog/issues/1493)) ([54e9488](https://github.com/analogjs/analog/commit/54e9488f222f56fd055d8b837459eb668c94d0a3))
- **vite-plugin-angular:** return undefined when not resolving id ([#1495](https://github.com/analogjs/analog/issues/1495)) ([ac6a854](https://github.com/analogjs/analog/commit/ac6a854bcc921d9e4c77383f99bfd63186dce582))
- **vite-plugin-angular:** skip re-transform in JIT mode ([#1489](https://github.com/analogjs/analog/issues/1489)) ([30533c6](https://github.com/analogjs/analog/commit/30533c6f0deaa3457847a65b170d3938c15ee087))

## [1.10.2-beta.12](https://github.com/analogjs/analog/compare/v1.10.2-beta.11...v1.10.2-beta.12) (2024-12-16)

### Bug Fixes

- **vite-plugin-angular:** properly transform files during testing with watch mode ([#1503](https://github.com/analogjs/analog/issues/1503)) ([6d9179f](https://github.com/analogjs/analog/commit/6d9179f5e624d9ff65c8f1069424b07903cd9865))

## [1.10.2-beta.11](https://github.com/analogjs/analog/compare/v1.10.2-beta.10...v1.10.2-beta.11) (2024-12-15)

### Bug Fixes

- **vite-plugin-angular:** only apply sourcemap transform to TS files during testing ([#1500](https://github.com/analogjs/analog/issues/1500)) ([0b56d46](https://github.com/analogjs/analog/commit/0b56d463ac75f3d917919e2f658f171a68b5cd26))

## [1.10.2-beta.10](https://github.com/analogjs/analog/compare/v1.10.2-beta.9...v1.10.2-beta.10) (2024-12-14)

### Bug Fixes

- **vite-plugin-angular:** process destructured objects ([#1499](https://github.com/analogjs/analog/issues/1499)) ([cba76da](https://github.com/analogjs/analog/commit/cba76da9156f2d1c8b4d50d104e057ff5da78c9d))

## [1.10.2-beta.9](https://github.com/analogjs/analog/compare/v1.10.2-beta.8...v1.10.2-beta.9) (2024-12-14)

### Bug Fixes

- **vite-plugin-angular:** process call expr and property access expr property ([#1498](https://github.com/analogjs/analog/issues/1498)) ([cf7db8f](https://github.com/analogjs/analog/commit/cf7db8f05902fa138c8f1e0042c01430e5ef7ab9))

## [1.10.2-beta.8](https://github.com/analogjs/analog/compare/v1.10.2-beta.7...v1.10.2-beta.8) (2024-12-13)

### Bug Fixes

- **vite-plugin-angular:** fix Angular v18/v19 support for ɵPendingTasks ([#1497](https://github.com/analogjs/analog/issues/1497)) ([3215ab4](https://github.com/analogjs/analog/commit/3215ab4e0dfb67d694d660ce21087d182bcb8be5))

## [1.10.2-beta.7](https://github.com/analogjs/analog/compare/v1.10.2-beta.6...v1.10.2-beta.7) (2024-12-12)

### Bug Fixes

- **vite-plugin-angular:** return undefined when not resolving id ([#1495](https://github.com/analogjs/analog/issues/1495)) ([ac6a854](https://github.com/analogjs/analog/commit/ac6a854bcc921d9e4c77383f99bfd63186dce582))

## [1.10.2-beta.6](https://github.com/analogjs/analog/compare/v1.10.2-beta.5...v1.10.2-beta.6) (2024-12-11)

### Bug Fixes

- exclude astro-app from builds ([ebabc90](https://github.com/analogjs/analog/commit/ebabc90b486169796d45f71e1c80d59a1d3fe584))

## [1.10.2-beta.5](https://github.com/analogjs/analog/compare/v1.10.2-beta.4...v1.10.2-beta.5) (2024-12-11)

### Bug Fixes

- **vite-plugin-angular:** resolve JIT external template/style files ([#1493](https://github.com/analogjs/analog/issues/1493)) ([54e9488](https://github.com/analogjs/analog/commit/54e9488f222f56fd055d8b837459eb668c94d0a3))

## [1.10.2-beta.4](https://github.com/analogjs/analog/compare/v1.10.2-beta.3...v1.10.2-beta.4) (2024-12-10)

### Bug Fixes

- **vite-plugin-angular:** skip re-transform in JIT mode ([#1489](https://github.com/analogjs/analog/issues/1489)) ([30533c6](https://github.com/analogjs/analog/commit/30533c6f0deaa3457847a65b170d3938c15ee087))

## [1.10.2-beta.3](https://github.com/analogjs/analog/compare/v1.10.2-beta.2...v1.10.2-beta.3) (2024-12-10)

### Bug Fixes

- **create-analog:** remove override for @nx/angular package ([#1487](https://github.com/analogjs/analog/issues/1487)) ([cb3d70b](https://github.com/analogjs/analog/commit/cb3d70bc1a5a2451c29f43e04d98e29826a07f40))

## [1.10.2-beta.2](https://github.com/analogjs/analog/compare/v1.10.2-beta.1...v1.10.2-beta.2) (2024-12-08)

### Bug Fixes

- **nx-plugin:** update Nx preset to 20.x and Angular 19.x ([#1484](https://github.com/analogjs/analog/issues/1484)) ([7d8ee23](https://github.com/analogjs/analog/commit/7d8ee23498e483a5026a00c819ee05de8e62bc23))

## [1.10.2-beta.1](https://github.com/analogjs/analog/compare/v1.10.1...v1.10.2-beta.1) (2024-12-07)

### Bug Fixes

- **create-analog:** set root property to empty on angular.json ([#1481](https://github.com/analogjs/analog/issues/1481)) ([d9cdbe2](https://github.com/analogjs/analog/commit/d9cdbe20b82145bc24662ae1bdbd5d86b4f202e2))

## [1.10.1](https://github.com/analogjs/analog/compare/v1.10.0...v1.10.1) (2024-12-04)

### Bug Fixes

- **create-analog:** add npm overrides for @nx/angular ([#1468](https://github.com/analogjs/analog/issues/1468)) ([8f537aa](https://github.com/analogjs/analog/commit/8f537aac68ebd860e6ebcd585311a1890ad3c149))
- **vite-plugin-angular:** add inline deps for angular testing library ([#1467](https://github.com/analogjs/analog/issues/1467)) ([915a57a](https://github.com/analogjs/analog/commit/915a57a506cfaf879cda9ea6b4e181af66af7f85))
- **vite-plugin-angular:** remove default additional angular packages for testing ([#1469](https://github.com/analogjs/analog/issues/1469)) ([e331eb9](https://github.com/analogjs/analog/commit/e331eb98f6cf894462d7753f3de59441219d228c))
- **vitest-angular:** fix path to schema.json for test builder ([#1466](https://github.com/analogjs/analog/issues/1466)) ([35d9adb](https://github.com/analogjs/analog/commit/35d9adb1fb7565e49b4b45b25d33f128bb3632f5))

## [1.10.1-beta.4](https://github.com/analogjs/analog/compare/v1.10.1-beta.3...v1.10.1-beta.4) (2024-12-04)

### Bug Fixes

- **vite-plugin-angular:** remove default additional angular packages for testing ([#1469](https://github.com/analogjs/analog/issues/1469)) ([e331eb9](https://github.com/analogjs/analog/commit/e331eb98f6cf894462d7753f3de59441219d228c))

## [1.10.1-beta.3](https://github.com/analogjs/analog/compare/v1.10.1-beta.2...v1.10.1-beta.3) (2024-12-04)

### Bug Fixes

- **vite-plugin-angular:** add inline deps for angular testing library ([#1467](https://github.com/analogjs/analog/issues/1467)) ([915a57a](https://github.com/analogjs/analog/commit/915a57a506cfaf879cda9ea6b4e181af66af7f85))

## [1.10.1-beta.2](https://github.com/analogjs/analog/compare/v1.10.1-beta.1...v1.10.1-beta.2) (2024-12-04)

### Bug Fixes

- **create-analog:** add npm overrides for @nx/angular ([#1468](https://github.com/analogjs/analog/issues/1468)) ([8f537aa](https://github.com/analogjs/analog/commit/8f537aac68ebd860e6ebcd585311a1890ad3c149))

## [1.10.1-beta.1](https://github.com/analogjs/analog/compare/v1.10.0...v1.10.1-beta.1) (2024-12-04)

### Bug Fixes

- **vitest-angular:** fix path to schema.json for test builder ([#1466](https://github.com/analogjs/analog/issues/1466)) ([35d9adb](https://github.com/analogjs/analog/commit/35d9adb1fb7565e49b4b45b25d33f128bb3632f5))

# [1.10.0](https://github.com/analogjs/analog/compare/v1.9.4...v1.10.0) (2024-12-03)

### Bug Fixes

- **platform:** exclude Nx Module Federation package from optimization ([#1460](https://github.com/analogjs/analog/issues/1460)) ([b767a79](https://github.com/analogjs/analog/commit/b767a79efac843f9d657933eccf8cc63a82fe775))
- **router:** make withExtraRoutes function public ([#1446](https://github.com/analogjs/analog/issues/1446)) ([2008bd8](https://github.com/analogjs/analog/commit/2008bd8059be1f5d1e177078591a17e37f681b33))
- **router:** support transfer state/prerendering for static assets ([#1453](https://github.com/analogjs/analog/issues/1453)) ([3ad2dec](https://github.com/analogjs/analog/commit/3ad2dec2267d8c644737e2ea11580cbcd21dcab9))

### Features

- **create-analog:** update template for latest to Angular v19 ([#1447](https://github.com/analogjs/analog/issues/1447)) ([72b8dc7](https://github.com/analogjs/analog/commit/72b8dc79b2cd28ad66c3a297d1725a4e51974693))
- **nx-plugin:** add template for Angular v19 ([#1451](https://github.com/analogjs/analog/issues/1451)) ([cdff236](https://github.com/analogjs/analog/commit/cdff23662c9b88b342b00c34faa74d285a7be200))
- **router:** add support for visualizing routes for debugging ([#1464](https://github.com/analogjs/analog/issues/1464)) ([e204a71](https://github.com/analogjs/analog/commit/e204a7153e47a311b1a0c8abbb4ec21bd21ebbba))
- **router:** expose form action directive to support server forms ([#1462](https://github.com/analogjs/analog/issues/1462)) ([db4829f](https://github.com/analogjs/analog/commit/db4829f38e71b26493594e18724f8844a74cff23))
- **vite-plugin-nitro:** update Nitro to 2.10.x and add default compatibility date ([#1450](https://github.com/analogjs/analog/issues/1450)) ([5e75b50](https://github.com/analogjs/analog/commit/5e75b507e51364ef1d3619eb5ef74db955bca3ed))
- **vitest-angular:** introduce application bundle-based Vitest builder ([#1443](https://github.com/analogjs/analog/issues/1443)) ([0bbefa0](https://github.com/analogjs/analog/commit/0bbefa0a06c558c37bef30335233f5805a681acd))

### Performance Improvements

- **vite-plugin-angular:** speed up tests by reusing compiler ([#1444](https://github.com/analogjs/analog/issues/1444)) ([a7f4587](https://github.com/analogjs/analog/commit/a7f4587ef2047ce7c623046b650037a77465f9e2))

# [1.10.0-beta.9](https://github.com/analogjs/analog/compare/v1.10.0-beta.8...v1.10.0-beta.9) (2024-12-03)

### Features

- **router:** add support for visualizing routes for debugging ([#1464](https://github.com/analogjs/analog/issues/1464)) ([e204a71](https://github.com/analogjs/analog/commit/e204a7153e47a311b1a0c8abbb4ec21bd21ebbba))

# [1.10.0-beta.8](https://github.com/analogjs/analog/compare/v1.10.0-beta.7...v1.10.0-beta.8) (2024-12-02)

### Features

- **router:** expose form action directive to support server forms ([#1462](https://github.com/analogjs/analog/issues/1462)) ([db4829f](https://github.com/analogjs/analog/commit/db4829f38e71b26493594e18724f8844a74cff23))

# [1.10.0-beta.7](https://github.com/analogjs/analog/compare/v1.10.0-beta.6...v1.10.0-beta.7) (2024-12-02)

### Features

- **vitest-angular:** introduce application bundle-based Vitest builder ([#1443](https://github.com/analogjs/analog/issues/1443)) ([0bbefa0](https://github.com/analogjs/analog/commit/0bbefa0a06c558c37bef30335233f5805a681acd))

# [1.10.0-beta.6](https://github.com/analogjs/analog/compare/v1.10.0-beta.5...v1.10.0-beta.6) (2024-11-26)

### Bug Fixes

- **platform:** exclude Nx Module Federation package from optimization ([#1460](https://github.com/analogjs/analog/issues/1460)) ([b767a79](https://github.com/analogjs/analog/commit/b767a79efac843f9d657933eccf8cc63a82fe775))

# [1.10.0-beta.5](https://github.com/analogjs/analog/compare/v1.10.0-beta.4...v1.10.0-beta.5) (2024-11-21)

### Bug Fixes

- **router:** support transfer state/prerendering for static assets ([#1453](https://github.com/analogjs/analog/issues/1453)) ([3ad2dec](https://github.com/analogjs/analog/commit/3ad2dec2267d8c644737e2ea11580cbcd21dcab9))

# [1.10.0-beta.4](https://github.com/analogjs/analog/compare/v1.10.0-beta.3...v1.10.0-beta.4) (2024-11-20)

### Features

- **nx-plugin:** add template for Angular v19 ([#1451](https://github.com/analogjs/analog/issues/1451)) ([cdff236](https://github.com/analogjs/analog/commit/cdff23662c9b88b342b00c34faa74d285a7be200))

# [1.10.0-beta.3](https://github.com/analogjs/analog/compare/v1.10.0-beta.2...v1.10.0-beta.3) (2024-11-19)

### Features

- **vite-plugin-nitro:** update Nitro to 2.10.x and add default compatibility date ([#1450](https://github.com/analogjs/analog/issues/1450)) ([5e75b50](https://github.com/analogjs/analog/commit/5e75b507e51364ef1d3619eb5ef74db955bca3ed))

# [1.10.0-beta.2](https://github.com/analogjs/analog/compare/v1.10.0-beta.1...v1.10.0-beta.2) (2024-11-19)

### Bug Fixes

- **router:** make withExtraRoutes function public ([#1446](https://github.com/analogjs/analog/issues/1446)) ([2008bd8](https://github.com/analogjs/analog/commit/2008bd8059be1f5d1e177078591a17e37f681b33))

# [1.10.0-beta.1](https://github.com/analogjs/analog/compare/v1.9.5-beta.1...v1.10.0-beta.1) (2024-11-19)

### Features

- **create-analog:** update template for latest to Angular v19 ([#1447](https://github.com/analogjs/analog/issues/1447)) ([72b8dc7](https://github.com/analogjs/analog/commit/72b8dc79b2cd28ad66c3a297d1725a4e51974693))

## [1.9.5-beta.1](https://github.com/analogjs/analog/compare/v1.9.4...v1.9.5-beta.1) (2024-11-19)

### Performance Improvements

- **vite-plugin-angular:** speed up tests by reusing compiler ([#1444](https://github.com/analogjs/analog/issues/1444)) ([a7f4587](https://github.com/analogjs/analog/commit/a7f4587ef2047ce7c623046b650037a77465f9e2))

## [1.9.4](https://github.com/analogjs/analog/compare/v1.9.3...v1.9.4) (2024-11-18)

### Bug Fixes

- **vite-plugin-angular:** improve support for Angular Material and testing using harnesses ([#1442](https://github.com/analogjs/analog/issues/1442)) ([8338d42](https://github.com/analogjs/analog/commit/8338d4209f1cd72899669e0fa14e46d40ad4be7f))

## [1.9.4-beta.1](https://github.com/analogjs/analog/compare/v1.9.3...v1.9.4-beta.1) (2024-11-14)

### Bug Fixes

- **vite-plugin-angular:** improve support for Angular Material and testing using harnesses ([#1442](https://github.com/analogjs/analog/issues/1442)) ([8338d42](https://github.com/analogjs/analog/commit/8338d4209f1cd72899669e0fa14e46d40ad4be7f))

## [1.9.3](https://github.com/analogjs/analog/compare/v1.9.2...v1.9.3) (2024-11-12)

### Bug Fixes

- **vitest-angular:** set correct type in package.json based on output format ([#1438](https://github.com/analogjs/analog/issues/1438)) ([1f078ff](https://github.com/analogjs/analog/commit/1f078ffb57b559540e43ef5e46e2bff70b652fce))

## [1.9.3-beta.1](https://github.com/analogjs/analog/compare/v1.9.2...v1.9.3-beta.1) (2024-11-08)

### Bug Fixes

- **vitest-angular:** set correct type in package.json based on output format ([#1438](https://github.com/analogjs/analog/issues/1438)) ([1f078ff](https://github.com/analogjs/analog/commit/1f078ffb57b559540e43ef5e46e2bff70b652fce))

## [1.9.2](https://github.com/analogjs/analog/compare/v1.9.1...v1.9.2) (2024-11-05)

### Bug Fixes

- add support for Angular v19-rc.0 ([#1431](https://github.com/analogjs/analog/issues/1431)) ([68a7b1d](https://github.com/analogjs/analog/commit/68a7b1d04f9194d03b1040f8d121495e23f92b49))
- **platform:** exclude Nx package from Vite optimizations ([#1434](https://github.com/analogjs/analog/issues/1434)) ([c27a59e](https://github.com/analogjs/analog/commit/c27a59e91927fd12a270896e429fb1c4dc7c842a))
- **vite-plugin-angular:** add define option for ngServerMode ([#1427](https://github.com/analogjs/analog/issues/1427)) ([b3a460f](https://github.com/analogjs/analog/commit/b3a460fe98efdc6a41fa7e8200a7bb5d6d27b54b))
- **vite-plugin-angular:** add NODE_ENV check as fallback for production ([#1432](https://github.com/analogjs/analog/issues/1432)) ([763c797](https://github.com/analogjs/analog/commit/763c797c06a961132d10e9e7a8b56307b4860033))

## [1.9.2-beta.4](https://github.com/analogjs/analog/compare/v1.9.2-beta.3...v1.9.2-beta.4) (2024-11-05)

### Bug Fixes

- **platform:** exclude Nx package from Vite optimizations ([#1434](https://github.com/analogjs/analog/issues/1434)) ([c27a59e](https://github.com/analogjs/analog/commit/c27a59e91927fd12a270896e429fb1c4dc7c842a))

## [1.9.2-beta.3](https://github.com/analogjs/analog/compare/v1.9.2-beta.2...v1.9.2-beta.3) (2024-11-04)

### Bug Fixes

- add support for Angular v19-rc.0 ([#1431](https://github.com/analogjs/analog/issues/1431)) ([68a7b1d](https://github.com/analogjs/analog/commit/68a7b1d04f9194d03b1040f8d121495e23f92b49))

## [1.9.2-beta.2](https://github.com/analogjs/analog/compare/v1.9.2-beta.1...v1.9.2-beta.2) (2024-11-04)

### Bug Fixes

- **vite-plugin-angular:** add NODE_ENV check as fallback for production ([#1432](https://github.com/analogjs/analog/issues/1432)) ([763c797](https://github.com/analogjs/analog/commit/763c797c06a961132d10e9e7a8b56307b4860033))

## [1.9.2-beta.1](https://github.com/analogjs/analog/compare/v1.9.1...v1.9.2-beta.1) (2024-10-30)

### Bug Fixes

- **vite-plugin-angular:** add define option for ngServerMode ([#1427](https://github.com/analogjs/analog/issues/1427)) ([b3a460f](https://github.com/analogjs/analog/commit/b3a460fe98efdc6a41fa7e8200a7bb5d6d27b54b))

## [1.9.1](https://github.com/analogjs/analog/compare/v1.9.0...v1.9.1) (2024-10-28)

### Bug Fixes

- add Nx 20.x to package.json dev dependencies ([#1411](https://github.com/analogjs/analog/issues/1411)) ([cae8861](https://github.com/analogjs/analog/commit/cae8861d51defdc601c8456ab4a1d03617a52ca9))
- **content:** fix install dependencies, remove marked mangle warnings ([#1413](https://github.com/analogjs/analog/issues/1413)) ([bc3b6df](https://github.com/analogjs/analog/commit/bc3b6dfd916203f31dd5c6daf7b92ba606b93977))
- **router:** inject HttpClient only when page endpoint is configured ([#1412](https://github.com/analogjs/analog/issues/1412)) ([c037b01](https://github.com/analogjs/analog/commit/c037b01549f4ee52dce761e9ef01064964816c04))
- **router:** serialize transfer state cache key for internal API requests ([#1415](https://github.com/analogjs/analog/issues/1415)) ([855a314](https://github.com/analogjs/analog/commit/855a3144875d6cbbbcd40f92fa34fc9caf4cbcec))
- **vite-plugin-angular:** force rebuild and analysis on filesystem changes ([#1416](https://github.com/analogjs/analog/issues/1416)) ([94e7da1](https://github.com/analogjs/analog/commit/94e7da13127ba761c274b321e9e85792d36c0180))
- **vite-plugin-angular:** infer production build from config mode instead of NODE_ENV ([#1423](https://github.com/analogjs/analog/issues/1423)) ([98e4bab](https://github.com/analogjs/analog/commit/98e4babd1d5005cc7172260075d4b3a28de1bab6))
- **vite-plugin-angular:** set ngDevMode in during build optimization ([#1417](https://github.com/analogjs/analog/issues/1417)) ([8e1a3b4](https://github.com/analogjs/analog/commit/8e1a3b487087e17d5194cc228133692a17eab216))
- **vite-plugin-nitro:** enable websocket support & add docs ([#1419](https://github.com/analogjs/analog/issues/1419)) ([9ac357f](https://github.com/analogjs/analog/commit/9ac357f7714b02f2cfac0c66a61efd6d54fbb99e))

## [1.9.1-beta.7](https://github.com/analogjs/analog/compare/v1.9.1-beta.6...v1.9.1-beta.7) (2024-10-27)

### Bug Fixes

- **vite-plugin-angular:** infer production build from config mode instead of NODE_ENV ([#1423](https://github.com/analogjs/analog/issues/1423)) ([98e4bab](https://github.com/analogjs/analog/commit/98e4babd1d5005cc7172260075d4b3a28de1bab6))

## [1.9.1-beta.6](https://github.com/analogjs/analog/compare/v1.9.1-beta.5...v1.9.1-beta.6) (2024-10-25)

### Bug Fixes

- **vite-plugin-nitro:** enable websocket support & add docs ([#1419](https://github.com/analogjs/analog/issues/1419)) ([9ac357f](https://github.com/analogjs/analog/commit/9ac357f7714b02f2cfac0c66a61efd6d54fbb99e))

## [1.9.1-beta.5](https://github.com/analogjs/analog/compare/v1.9.1-beta.4...v1.9.1-beta.5) (2024-10-24)

### Bug Fixes

- **vite-plugin-angular:** set ngDevMode in during build optimization ([#1417](https://github.com/analogjs/analog/issues/1417)) ([8e1a3b4](https://github.com/analogjs/analog/commit/8e1a3b487087e17d5194cc228133692a17eab216))

## [1.9.1-beta.4](https://github.com/analogjs/analog/compare/v1.9.1-beta.3...v1.9.1-beta.4) (2024-10-24)

### Bug Fixes

- **vite-plugin-angular:** force rebuild and analysis on filesystem changes ([#1416](https://github.com/analogjs/analog/issues/1416)) ([94e7da1](https://github.com/analogjs/analog/commit/94e7da13127ba761c274b321e9e85792d36c0180))

## [1.9.1-beta.3](https://github.com/analogjs/analog/compare/v1.9.1-beta.2...v1.9.1-beta.3) (2024-10-22)

### Bug Fixes

- **router:** serialize transfer state cache key for internal API requests ([#1415](https://github.com/analogjs/analog/issues/1415)) ([855a314](https://github.com/analogjs/analog/commit/855a3144875d6cbbbcd40f92fa34fc9caf4cbcec))

## [1.9.1-beta.2](https://github.com/analogjs/analog/compare/v1.9.1-beta.1...v1.9.1-beta.2) (2024-10-18)

### Bug Fixes

- **content:** fix install dependencies, remove marked mangle warnings ([#1413](https://github.com/analogjs/analog/issues/1413)) ([bc3b6df](https://github.com/analogjs/analog/commit/bc3b6dfd916203f31dd5c6daf7b92ba606b93977))
- **router:** inject HttpClient only when page endpoint is configured ([#1412](https://github.com/analogjs/analog/issues/1412)) ([c037b01](https://github.com/analogjs/analog/commit/c037b01549f4ee52dce761e9ef01064964816c04))

## [1.9.1-beta.1](https://github.com/analogjs/analog/compare/v1.9.0...v1.9.1-beta.1) (2024-10-18)

### Bug Fixes

- add Nx 20.x to package.json dev dependencies ([#1411](https://github.com/analogjs/analog/issues/1411)) ([cae8861](https://github.com/analogjs/analog/commit/cae8861d51defdc601c8456ab4a1d03617a52ca9))

# [1.9.0](https://github.com/analogjs/analog/compare/v1.8.2...v1.9.0) (2024-10-14)

### Bug Fixes

- **create-analog:** add Analog SFCs to Tailwind config ([#1388](https://github.com/analogjs/analog/issues/1388)) ([c051f05](https://github.com/analogjs/analog/commit/c051f056974b2336e209ea6941c42822c808ab81))
- **create-analog:** add minimal template to semver during release ([0e030cc](https://github.com/analogjs/analog/commit/0e030cca96f60b42d0c6feaf5c997cc54ce0a5da))
- **nx-plugin:** added missing import for 'join' in tailwind template ([#1405](https://github.com/analogjs/analog/issues/1405)) ([02d7898](https://github.com/analogjs/analog/commit/02d7898fba018c0f92016199900f33dd48141e0d))
- **platform:** add better cache invalidation for file changes ([#1394](https://github.com/analogjs/analog/issues/1394)) ([c38900d](https://github.com/analogjs/analog/commit/c38900da1b8ffa89e5e5e826840095755e820791))
- **platform:** load content highlighter on first content request ([#1402](https://github.com/analogjs/analog/issues/1402)) ([ead2aba](https://github.com/analogjs/analog/commit/ead2ababbd31c55af5713f584aa9201b146c91e9))
- **router:** expose inject function for page endpoint URL ([#1397](https://github.com/analogjs/analog/issues/1397)) ([42486cc](https://github.com/analogjs/analog/commit/42486ccd5c520bd5258b9d93c372566424001d02))
- **router:** retrieve initial server page load from transfer state ([#1396](https://github.com/analogjs/analog/issues/1396)) ([f9f1d9b](https://github.com/analogjs/analog/commit/f9f1d9b28e6b156ff91e657fa916dabe6bdcf4d9))
- **vite-plugin-angular:** support outputFromObservable ([#1392](https://github.com/analogjs/analog/issues/1392)) ([8c255ec](https://github.com/analogjs/analog/commit/8c255ece5594e1f7a16b8a15cfa4619bf55770e8))
- **vite-plugin-angular:** use esbuild to postprocess sourcemaps during testing ([#1399](https://github.com/analogjs/analog/issues/1399)) ([bdf8cee](https://github.com/analogjs/analog/commit/bdf8cee28b201871886ead48127600fd00f4af37))
- **vite-plugin-nitro:** add option use proxy for API requests instead of custom middleware ([#1378](https://github.com/analogjs/analog/issues/1378)) ([f72087f](https://github.com/analogjs/analog/commit/f72087f43bd09fb51407f3e699d7265d05b96e44))
- **vite-plugin-nitro:** inline and apply api prefix to endpoints ([#1401](https://github.com/analogjs/analog/issues/1401)) ([94bfc2e](https://github.com/analogjs/analog/commit/94bfc2e00c3ee1bb9076a9718b2d16496a1ef142))
- **vite-plugin-nitro:** use ssrBuildDir if provided for SSR entry point ([#1407](https://github.com/analogjs/analog/issues/1407)) ([132f70d](https://github.com/analogjs/analog/commit/132f70d600d4925598da3b96440d23a942f91f1d))

### Features

- **create-analog:** optionally generate new projects with Analog SFCs ([#1375](https://github.com/analogjs/analog/issues/1375)) ([9b46f08](https://github.com/analogjs/analog/commit/9b46f081d1fd20e2c4e99ca6eee0e09237568704))
- **create-analog:** set project title based on project name; sort deps ([#1374](https://github.com/analogjs/analog/issues/1374)) ([775eeab](https://github.com/analogjs/analog/commit/775eeab1ce3812e43070e7b18fa22adfa8e02ff3))
- **create-analog:** update app generators and templates to use TypeScript for Tailwind config ([#1387](https://github.com/analogjs/analog/issues/1387)) ([586adae](https://github.com/analogjs/analog/commit/586adae9b4ef0770dcb5d14344cd5943645b38a9))
- **router:** introduce server support for form actions ([#1346](https://github.com/analogjs/analog/issues/1346)) ([1d15109](https://github.com/analogjs/analog/commit/1d15109b40935319d7fdf32af751acb1f6effaf7))

# [1.9.0-beta.16](https://github.com/analogjs/analog/compare/v1.9.0-beta.15...v1.9.0-beta.16) (2024-10-14)

### Bug Fixes

- **vite-plugin-nitro:** use ssrBuildDir if provided for SSR entry point ([#1407](https://github.com/analogjs/analog/issues/1407)) ([132f70d](https://github.com/analogjs/analog/commit/132f70d600d4925598da3b96440d23a942f91f1d))

# [1.9.0-beta.15](https://github.com/analogjs/analog/compare/v1.9.0-beta.14...v1.9.0-beta.15) (2024-10-13)

### Bug Fixes

- **nx-plugin:** added missing import for 'join' in tailwind template ([#1405](https://github.com/analogjs/analog/issues/1405)) ([02d7898](https://github.com/analogjs/analog/commit/02d7898fba018c0f92016199900f33dd48141e0d))

# [1.9.0-beta.14](https://github.com/analogjs/analog/compare/v1.9.0-beta.13...v1.9.0-beta.14) (2024-10-13)

### Bug Fixes

- **platform:** load content highlighter on first content request ([#1402](https://github.com/analogjs/analog/issues/1402)) ([ead2aba](https://github.com/analogjs/analog/commit/ead2ababbd31c55af5713f584aa9201b146c91e9))

# [1.9.0-beta.13](https://github.com/analogjs/analog/compare/v1.9.0-beta.12...v1.9.0-beta.13) (2024-10-13)

### Bug Fixes

- **vite-plugin-nitro:** inline and apply api prefix to endpoints ([#1401](https://github.com/analogjs/analog/issues/1401)) ([94bfc2e](https://github.com/analogjs/analog/commit/94bfc2e00c3ee1bb9076a9718b2d16496a1ef142))

# [1.9.0-beta.12](https://github.com/analogjs/analog/compare/v1.9.0-beta.11...v1.9.0-beta.12) (2024-10-12)

### Bug Fixes

- **vite-plugin-angular:** use esbuild to postprocess sourcemaps during testing ([#1399](https://github.com/analogjs/analog/issues/1399)) ([bdf8cee](https://github.com/analogjs/analog/commit/bdf8cee28b201871886ead48127600fd00f4af37))

# [1.9.0-beta.11](https://github.com/analogjs/analog/compare/v1.9.0-beta.10...v1.9.0-beta.11) (2024-10-11)

### Bug Fixes

- **router:** expose inject function for page endpoint URL ([#1397](https://github.com/analogjs/analog/issues/1397)) ([42486cc](https://github.com/analogjs/analog/commit/42486ccd5c520bd5258b9d93c372566424001d02))

# [1.9.0-beta.10](https://github.com/analogjs/analog/compare/v1.9.0-beta.9...v1.9.0-beta.10) (2024-10-10)

### Bug Fixes

- **create-analog:** add minimal template to semver during release ([0e030cc](https://github.com/analogjs/analog/commit/0e030cca96f60b42d0c6feaf5c997cc54ce0a5da))

# [1.9.0-beta.9](https://github.com/analogjs/analog/compare/v1.9.0-beta.8...v1.9.0-beta.9) (2024-10-10)

### Bug Fixes

- **router:** retrieve initial server page load from transfer state ([#1396](https://github.com/analogjs/analog/issues/1396)) ([f9f1d9b](https://github.com/analogjs/analog/commit/f9f1d9b28e6b156ff91e657fa916dabe6bdcf4d9))

# [1.9.0-beta.8](https://github.com/analogjs/analog/compare/v1.9.0-beta.7...v1.9.0-beta.8) (2024-10-10)

### Bug Fixes

- **platform:** add better cache invalidation for file changes ([#1394](https://github.com/analogjs/analog/issues/1394)) ([c38900d](https://github.com/analogjs/analog/commit/c38900da1b8ffa89e5e5e826840095755e820791))

# [1.9.0-beta.7](https://github.com/analogjs/analog/compare/v1.9.0-beta.6...v1.9.0-beta.7) (2024-10-08)

### Bug Fixes

- **vite-plugin-angular:** support outputFromObservable ([#1392](https://github.com/analogjs/analog/issues/1392)) ([8c255ec](https://github.com/analogjs/analog/commit/8c255ece5594e1f7a16b8a15cfa4619bf55770e8))

# [1.9.0-beta.6](https://github.com/analogjs/analog/compare/v1.9.0-beta.5...v1.9.0-beta.6) (2024-10-07)

### Features

- **create-analog:** update app generators and templates to use TypeScript for Tailwind config ([#1387](https://github.com/analogjs/analog/issues/1387)) ([586adae](https://github.com/analogjs/analog/commit/586adae9b4ef0770dcb5d14344cd5943645b38a9))

# [1.9.0-beta.5](https://github.com/analogjs/analog/compare/v1.9.0-beta.4...v1.9.0-beta.5) (2024-10-06)

### Bug Fixes

- **create-analog:** add Analog SFCs to Tailwind config ([#1388](https://github.com/analogjs/analog/issues/1388)) ([c051f05](https://github.com/analogjs/analog/commit/c051f056974b2336e209ea6941c42822c808ab81))

# [1.9.0-beta.4](https://github.com/analogjs/analog/compare/v1.9.0-beta.3...v1.9.0-beta.4) (2024-10-03)

### Features

- **router:** introduce server support for form actions ([#1346](https://github.com/analogjs/analog/issues/1346)) ([1d15109](https://github.com/analogjs/analog/commit/1d15109b40935319d7fdf32af751acb1f6effaf7))

# [1.9.0-beta.3](https://github.com/analogjs/analog/compare/v1.9.0-beta.2...v1.9.0-beta.3) (2024-10-02)

### Bug Fixes

- **vite-plugin-nitro:** add option use proxy for API requests instead of custom middleware ([#1378](https://github.com/analogjs/analog/issues/1378)) ([f72087f](https://github.com/analogjs/analog/commit/f72087f43bd09fb51407f3e699d7265d05b96e44))

# [1.9.0-beta.2](https://github.com/analogjs/analog/compare/v1.9.0-beta.1...v1.9.0-beta.2) (2024-10-01)

### Features

- **create-analog:** optionally generate new projects with Analog SFCs ([#1375](https://github.com/analogjs/analog/issues/1375)) ([9b46f08](https://github.com/analogjs/analog/commit/9b46f081d1fd20e2c4e99ca6eee0e09237568704))

# [1.9.0-beta.1](https://github.com/analogjs/analog/compare/v1.8.2...v1.9.0-beta.1) (2024-09-30)

### Features

- **create-analog:** set project title based on project name; sort deps ([#1374](https://github.com/analogjs/analog/issues/1374)) ([775eeab](https://github.com/analogjs/analog/commit/775eeab1ce3812e43070e7b18fa22adfa8e02ff3))

## [1.8.2](https://github.com/analogjs/analog/compare/v1.8.1...v1.8.2) (2024-09-30)

### Bug Fixes

- **create-analog:** read the doc color scheme in light mode ([#1361](https://github.com/analogjs/analog/issues/1361)) ([90d9b7b](https://github.com/analogjs/analog/commit/90d9b7b5d4767dd8399fa8ee33c91f9a4671f409))
- **vite-plugin-nitro:** inline std-env package for Windows build ([#1362](https://github.com/analogjs/analog/issues/1362)) ([a6a93c0](https://github.com/analogjs/analog/commit/a6a93c00d067b8cfa245c6d20685aff46723119a))

## [1.8.2-beta.2](https://github.com/analogjs/analog/compare/v1.8.2-beta.1...v1.8.2-beta.2) (2024-09-23)

### Bug Fixes

- **vite-plugin-nitro:** inline std-env package for Windows build ([#1362](https://github.com/analogjs/analog/issues/1362)) ([a6a93c0](https://github.com/analogjs/analog/commit/a6a93c00d067b8cfa245c6d20685aff46723119a))

## [1.8.2-beta.1](https://github.com/analogjs/analog/compare/v1.8.1...v1.8.2-beta.1) (2024-09-23)

### Bug Fixes

- **create-analog:** read the doc color scheme in light mode ([#1361](https://github.com/analogjs/analog/issues/1361)) ([90d9b7b](https://github.com/analogjs/analog/commit/90d9b7b5d4767dd8399fa8ee33c91f9a4671f409))

## [1.8.1](https://github.com/analogjs/analog/compare/v1.8.0...v1.8.1) (2024-09-19)

### Bug Fixes

- **nx-plugin:** add marked-mangle to installed dependencies on new app/migration ([#1354](https://github.com/analogjs/analog/issues/1354)) ([e845850](https://github.com/analogjs/analog/commit/e8458507933eeb3763b85e348a35553c4469029c))
- **platform:** add support for [@ng-web-apis](https://github.com/ng-web-apis) and [@taiga-ui](https://github.com/taiga-ui) deps w/SSR ([#1357](https://github.com/analogjs/analog/issues/1357)) ([7f7d192](https://github.com/analogjs/analog/commit/7f7d1926859c053a215459f0b22d1fcfcb1f6942))
- **router:** generate rawPath for ag page routes correctly ([7081bb6](https://github.com/analogjs/analog/commit/7081bb6850032e371cd7838f38bce4ad49e0c01f))
- **vite-plugin-angular:** add better support for angular/cdk in vitest browser testing ([#1353](https://github.com/analogjs/analog/issues/1353)) ([157d9e2](https://github.com/analogjs/analog/commit/157d9e272ddce9673bbd3dafb26519c50a7d13f4))
- **vite-plugin-angular:** add check for ag files in fileExists function ([2f5400d](https://github.com/analogjs/analog/commit/2f5400d2b18efb424034ed7afca010a95bb377d6))
- **vite-plugin-angular:** allow supplying and exporting vfile data for agx files ([#1344](https://github.com/analogjs/analog/issues/1344)) ([6d555aa](https://github.com/analogjs/analog/commit/6d555aa980f1b61e9514d80c6f1102609c687294))
- **vite-plugin-angular:** use defaultMarkdownTemplateTransform if none supplied ([#1356](https://github.com/analogjs/analog/issues/1356)) ([ff9a0ee](https://github.com/analogjs/analog/commit/ff9a0eee7f0caa3505bfe0d60b7bcd1f53ff66bd))
- **vitest-angular:** setup separate import for configuring snapshots ([#1340](https://github.com/analogjs/analog/issues/1340)) ([fa50a4d](https://github.com/analogjs/analog/commit/fa50a4d78b00e7415b83ab5ece018b75ddaadc7e))

## [1.8.1-beta.7](https://github.com/analogjs/analog/compare/v1.8.1-beta.6...v1.8.1-beta.7) (2024-09-19)

### Bug Fixes

- **platform:** add support for [@ng-web-apis](https://github.com/ng-web-apis) and [@taiga-ui](https://github.com/taiga-ui) deps w/SSR ([#1357](https://github.com/analogjs/analog/issues/1357)) ([7f7d192](https://github.com/analogjs/analog/commit/7f7d1926859c053a215459f0b22d1fcfcb1f6942))

## [1.8.1-beta.6](https://github.com/analogjs/analog/compare/v1.8.1-beta.5...v1.8.1-beta.6) (2024-09-19)

### Bug Fixes

- **vite-plugin-angular:** use defaultMarkdownTemplateTransform if none supplied ([#1356](https://github.com/analogjs/analog/issues/1356)) ([ff9a0ee](https://github.com/analogjs/analog/commit/ff9a0eee7f0caa3505bfe0d60b7bcd1f53ff66bd))

## [1.8.1-beta.5](https://github.com/analogjs/analog/compare/v1.8.1-beta.4...v1.8.1-beta.5) (2024-09-19)

### Bug Fixes

- **vite-plugin-angular:** allow supplying and exporting vfile data for agx files ([#1344](https://github.com/analogjs/analog/issues/1344)) ([6d555aa](https://github.com/analogjs/analog/commit/6d555aa980f1b61e9514d80c6f1102609c687294))

## [1.8.1-beta.4](https://github.com/analogjs/analog/compare/v1.8.1-beta.3...v1.8.1-beta.4) (2024-09-18)

### Bug Fixes

- **nx-plugin:** add marked-mangle to installed dependencies on new app/migration ([#1354](https://github.com/analogjs/analog/issues/1354)) ([e845850](https://github.com/analogjs/analog/commit/e8458507933eeb3763b85e348a35553c4469029c))

## [1.8.1-beta.3](https://github.com/analogjs/analog/compare/v1.8.1-beta.2...v1.8.1-beta.3) (2024-09-18)

### Bug Fixes

- **vite-plugin-angular:** add better support for angular/cdk in vitest browser testing ([#1353](https://github.com/analogjs/analog/issues/1353)) ([157d9e2](https://github.com/analogjs/analog/commit/157d9e272ddce9673bbd3dafb26519c50a7d13f4))

## [1.8.1-beta.2](https://github.com/analogjs/analog/compare/v1.8.1-beta.1...v1.8.1-beta.2) (2024-09-10)

### Bug Fixes

- **vitest-angular:** setup separate import for configuring snapshots ([#1340](https://github.com/analogjs/analog/issues/1340)) ([fa50a4d](https://github.com/analogjs/analog/commit/fa50a4d78b00e7415b83ab5ece018b75ddaadc7e))

## [1.8.1-beta.1](https://github.com/analogjs/analog/compare/v1.8.0...v1.8.1-beta.1) (2024-09-10)

### Bug Fixes

- **router:** generate rawPath for ag page routes correctly ([7081bb6](https://github.com/analogjs/analog/commit/7081bb6850032e371cd7838f38bce4ad49e0c01f))
- **vite-plugin-angular:** add check for ag files in fileExists function ([2f5400d](https://github.com/analogjs/analog/commit/2f5400d2b18efb424034ed7afca010a95bb377d6))

# [1.8.0](https://github.com/analogjs/analog/compare/v1.7.3...v1.8.0) (2024-09-09)

### Bug Fixes

- **nx-plugin:** typo that causes Nx graph to crash ([#1330](https://github.com/analogjs/analog/issues/1330)) ([102cf83](https://github.com/analogjs/analog/commit/102cf83e93a9b21a8468c9b035ee5043b2293bb1))
- **router:** add responseType in requestContextInterceptor for HttpClient ([#1326](https://github.com/analogjs/analog/issues/1326)) ([88c077f](https://github.com/analogjs/analog/commit/88c077faf62ecc9e17c96fc17e63d348d55f4e73))
- **vite-plugin-angular:** add detection for storybook target in Nx workspace ([f9014d4](https://github.com/analogjs/analog/commit/f9014d407a2f3f733f0baa1abcc883ab2fd6eec7))
- **vite-plugin-angular:** correctly capture diagnostics from errors and warnings ([#1325](https://github.com/analogjs/analog/issues/1325)) ([5086d95](https://github.com/analogjs/analog/commit/5086d95970db4c95d0ec62dc48053c0da747aa00))
- **vite-plugin-angular:** fix optimization bug with bundles w/o side effects ([#1332](https://github.com/analogjs/analog/issues/1332)) ([df48c49](https://github.com/analogjs/analog/commit/df48c49bd45f74969e410b4e415daf323e0af496))
- **vite-plugin-angular:** mark @angular/compiler with sideEffects during jit build ([#1337](https://github.com/analogjs/analog/issues/1337)) ([4912562](https://github.com/analogjs/analog/commit/49125629f922136a25a9d74e545ddba37ea92d66))
- **vite-plugin-angular:** remove deprecated parameter from marked ([#1327](https://github.com/analogjs/analog/issues/1327)) ([fe2ba78](https://github.com/analogjs/analog/commit/fe2ba782f1ff9afef0b87c9290190b271c9770fb))
- **vite-plugin-nitro:** prevent handling further middleware on return ([#1313](https://github.com/analogjs/analog/issues/1313)) ([f8ee855](https://github.com/analogjs/analog/commit/f8ee8557cb4c955b5ede964e4d0ebf59ec20f326))
- **vitest-angular:** pass custom config file path to runner ([#1334](https://github.com/analogjs/analog/issues/1334)) ([a1661e3](https://github.com/analogjs/analog/commit/a1661e37b3b1a7b10f241dd519b9edf072b7dc4b))

### Features

- **content:** add og sub-package for generating Open Graph images ([#1316](https://github.com/analogjs/analog/issues/1316)) ([1df068d](https://github.com/analogjs/analog/commit/1df068de048f3c9955cda51c9890dd3d1644f685))
- **vite-plugin-angular:** add internal plugin to detect Storybook environment ([#1314](https://github.com/analogjs/analog/issues/1314)) ([4045922](https://github.com/analogjs/analog/commit/40459220b73c72d851d79bde34ea2039a61cb793))
- **vite-plugin-angular:** add support for .ag extension ([#1307](https://github.com/analogjs/analog/issues/1307)) ([4754793](https://github.com/analogjs/analog/commit/475479318cea36b4cd16950ff47a30780950fb5b))
- **vite-plugin-angular:** include frontmatter in markdown transform content ([#1323](https://github.com/analogjs/analog/issues/1323)) ([283950d](https://github.com/analogjs/analog/commit/283950d31f0a12808d6f58598b734ced8e1887d7))

# [1.8.0-beta.10](https://github.com/analogjs/analog/compare/v1.8.0-beta.9...v1.8.0-beta.10) (2024-09-09)

### Bug Fixes

- **vite-plugin-angular:** mark @angular/compiler with sideEffects during jit build ([#1337](https://github.com/analogjs/analog/issues/1337)) ([4912562](https://github.com/analogjs/analog/commit/49125629f922136a25a9d74e545ddba37ea92d66))

# [1.8.0-beta.9](https://github.com/analogjs/analog/compare/v1.8.0-beta.8...v1.8.0-beta.9) (2024-09-09)

### Bug Fixes

- **vitest-angular:** pass custom config file path to runner ([#1334](https://github.com/analogjs/analog/issues/1334)) ([a1661e3](https://github.com/analogjs/analog/commit/a1661e37b3b1a7b10f241dd519b9edf072b7dc4b))

# [1.8.0-beta.8](https://github.com/analogjs/analog/compare/v1.8.0-beta.7...v1.8.0-beta.8) (2024-09-09)

### Bug Fixes

- **vite-plugin-angular:** fix optimization bug with bundles w/o side effects ([#1332](https://github.com/analogjs/analog/issues/1332)) ([df48c49](https://github.com/analogjs/analog/commit/df48c49bd45f74969e410b4e415daf323e0af496))

# [1.8.0-beta.7](https://github.com/analogjs/analog/compare/v1.8.0-beta.6...v1.8.0-beta.7) (2024-09-09)

### Bug Fixes

- **nx-plugin:** typo that causes Nx graph to crash ([#1330](https://github.com/analogjs/analog/issues/1330)) ([102cf83](https://github.com/analogjs/analog/commit/102cf83e93a9b21a8468c9b035ee5043b2293bb1))

# [1.8.0-beta.6](https://github.com/analogjs/analog/compare/v1.8.0-beta.5...v1.8.0-beta.6) (2024-09-06)

### Bug Fixes

- **vite-plugin-angular:** remove deprecated parameter from marked ([#1327](https://github.com/analogjs/analog/issues/1327)) ([fe2ba78](https://github.com/analogjs/analog/commit/fe2ba782f1ff9afef0b87c9290190b271c9770fb))

# [1.8.0-beta.5](https://github.com/analogjs/analog/compare/v1.8.0-beta.4...v1.8.0-beta.5) (2024-09-06)

### Bug Fixes

- **vite-plugin-angular:** correctly capture diagnostics from errors and warnings ([#1325](https://github.com/analogjs/analog/issues/1325)) ([5086d95](https://github.com/analogjs/analog/commit/5086d95970db4c95d0ec62dc48053c0da747aa00))

# [1.8.0-beta.4](https://github.com/analogjs/analog/compare/v1.8.0-beta.3...v1.8.0-beta.4) (2024-09-06)

### Bug Fixes

- **router:** add responseType in requestContextInterceptor for HttpClient ([#1326](https://github.com/analogjs/analog/issues/1326)) ([88c077f](https://github.com/analogjs/analog/commit/88c077faf62ecc9e17c96fc17e63d348d55f4e73))

# [1.8.0-beta.3](https://github.com/analogjs/analog/compare/v1.8.0-beta.2...v1.8.0-beta.3) (2024-09-05)

### Features

- **vite-plugin-angular:** include frontmatter in markdown transform content ([#1323](https://github.com/analogjs/analog/issues/1323)) ([283950d](https://github.com/analogjs/analog/commit/283950d31f0a12808d6f58598b734ced8e1887d7))

# [1.8.0-beta.2](https://github.com/analogjs/analog/compare/v1.8.0-beta.1...v1.8.0-beta.2) (2024-09-02)

### Bug Fixes

- **vite-plugin-angular:** add detection for storybook target in Nx workspace ([f9014d4](https://github.com/analogjs/analog/commit/f9014d407a2f3f733f0baa1abcc883ab2fd6eec7))

# [1.8.0-beta.1](https://github.com/analogjs/analog/compare/v1.7.4-beta.1...v1.8.0-beta.1) (2024-08-31)

### Features

- **content:** add og sub-package for generating Open Graph images ([#1316](https://github.com/analogjs/analog/issues/1316)) ([1df068d](https://github.com/analogjs/analog/commit/1df068de048f3c9955cda51c9890dd3d1644f685))
- **vite-plugin-angular:** add internal plugin to detect Storybook environment ([#1314](https://github.com/analogjs/analog/issues/1314)) ([4045922](https://github.com/analogjs/analog/commit/40459220b73c72d851d79bde34ea2039a61cb793))
- **vite-plugin-angular:** add support for .ag extension ([#1307](https://github.com/analogjs/analog/issues/1307)) ([4754793](https://github.com/analogjs/analog/commit/475479318cea36b4cd16950ff47a30780950fb5b))

## [1.7.4-beta.1](https://github.com/analogjs/analog/compare/v1.7.3...v1.7.4-beta.1) (2024-08-31)

### Bug Fixes

- **vite-plugin-nitro:** prevent handling further middleware on return ([#1313](https://github.com/analogjs/analog/issues/1313)) ([f8ee855](https://github.com/analogjs/analog/commit/f8ee8557cb4c955b5ede964e4d0ebf59ec20f326))

## [1.7.3](https://github.com/analogjs/analog/compare/v1.7.2...v1.7.3) (2024-08-30)

### Bug Fixes

- **content:** initial support for running with Zoneless change detection ([#1284](https://github.com/analogjs/analog/issues/1284)) ([d5404c9](https://github.com/analogjs/analog/commit/d5404c9e26c12c0b32c42af436f9366e74f209a6))
- **create-analog:** add minimal template option ([#1293](https://github.com/analogjs/analog/issues/1293)) ([2af66fc](https://github.com/analogjs/analog/commit/2af66fc93c6ac400665ce852aff2954975ef5114))
- **nx-plugin:** remove fileReplacements from vite build schema ([#1306](https://github.com/analogjs/analog/issues/1306)) ([6d9c7c8](https://github.com/analogjs/analog/commit/6d9c7c855db149bb6ee5200a744b1d5fc3ebbbfc))
- **platform:** prevent rxfire package from being externalized during SSR ([#1298](https://github.com/analogjs/analog/issues/1298)) ([89f63a4](https://github.com/analogjs/analog/commit/89f63a4465f8f0a20e971ad6805fa740e29b12ed))
- **trpc:** support running with Zoneless change detection ([#1301](https://github.com/analogjs/analog/issues/1301)) ([fc7d50a](https://github.com/analogjs/analog/commit/fc7d50ac50b37a63476421c2b909f04fb3102840))
- update templates to use vitest-angular import for testing ([#1292](https://github.com/analogjs/analog/issues/1292)) ([0587112](https://github.com/analogjs/analog/commit/05871121cebfe84306fb14b79e47a025d64c3dc3))
- **vite-plugin-angular:** remove @ngtools/webpack and make @angular-devkit/build-angular optional ([#1304](https://github.com/analogjs/analog/issues/1304)) ([7b4a947](https://github.com/analogjs/analog/commit/7b4a9470687f6163445d358114104258a3300f46))
- **vite-plugin-angular:** use JavaScript transformer from Angular Devkit for build optimizations ([#1302](https://github.com/analogjs/analog/issues/1302)) ([46da68a](https://github.com/analogjs/analog/commit/46da68a2b431dc63501d216eaedffd44e822e203))

## [1.7.3-beta.8](https://github.com/analogjs/analog/compare/v1.7.3-beta.7...v1.7.3-beta.8) (2024-08-29)

### Bug Fixes

- **nx-plugin:** remove fileReplacements from vite build schema ([#1306](https://github.com/analogjs/analog/issues/1306)) ([6d9c7c8](https://github.com/analogjs/analog/commit/6d9c7c855db149bb6ee5200a744b1d5fc3ebbbfc))

## [1.7.3-beta.7](https://github.com/analogjs/analog/compare/v1.7.3-beta.6...v1.7.3-beta.7) (2024-08-29)

### Bug Fixes

- **vite-plugin-angular:** remove @ngtools/webpack and make @angular-devkit/build-angular optional ([#1304](https://github.com/analogjs/analog/issues/1304)) ([7b4a947](https://github.com/analogjs/analog/commit/7b4a9470687f6163445d358114104258a3300f46))

## [1.7.3-beta.6](https://github.com/analogjs/analog/compare/v1.7.3-beta.5...v1.7.3-beta.6) (2024-08-29)

### Bug Fixes

- **trpc:** support running with Zoneless change detection ([#1301](https://github.com/analogjs/analog/issues/1301)) ([fc7d50a](https://github.com/analogjs/analog/commit/fc7d50ac50b37a63476421c2b909f04fb3102840))

## [1.7.3-beta.5](https://github.com/analogjs/analog/compare/v1.7.3-beta.4...v1.7.3-beta.5) (2024-08-28)

### Bug Fixes

- **vite-plugin-angular:** use JavaScript transformer from Angular Devkit for build optimizations ([#1302](https://github.com/analogjs/analog/issues/1302)) ([46da68a](https://github.com/analogjs/analog/commit/46da68a2b431dc63501d216eaedffd44e822e203))

## [1.7.3-beta.4](https://github.com/analogjs/analog/compare/v1.7.3-beta.3...v1.7.3-beta.4) (2024-08-27)

### Bug Fixes

- **platform:** prevent rxfire package from being externalized during SSR ([#1298](https://github.com/analogjs/analog/issues/1298)) ([89f63a4](https://github.com/analogjs/analog/commit/89f63a4465f8f0a20e971ad6805fa740e29b12ed))

## [1.7.3-beta.3](https://github.com/analogjs/analog/compare/v1.7.3-beta.2...v1.7.3-beta.3) (2024-08-25)

### Bug Fixes

- **create-analog:** add minimal template option ([#1293](https://github.com/analogjs/analog/issues/1293)) ([2af66fc](https://github.com/analogjs/analog/commit/2af66fc93c6ac400665ce852aff2954975ef5114))

## [1.7.3-beta.2](https://github.com/analogjs/analog/compare/v1.7.3-beta.1...v1.7.3-beta.2) (2024-08-25)

### Bug Fixes

- update templates to use vitest-angular import for testing ([#1292](https://github.com/analogjs/analog/issues/1292)) ([0587112](https://github.com/analogjs/analog/commit/05871121cebfe84306fb14b79e47a025d64c3dc3))

## [1.7.3-beta.1](https://github.com/analogjs/analog/compare/v1.7.2...v1.7.3-beta.1) (2024-08-24)

### Bug Fixes

- **content:** initial support for running with Zoneless change detection ([#1284](https://github.com/analogjs/analog/issues/1284)) ([d5404c9](https://github.com/analogjs/analog/commit/d5404c9e26c12c0b32c42af436f9366e74f209a6))

## [1.7.2](https://github.com/analogjs/analog/compare/v1.7.1...v1.7.2) (2024-08-21)

### Bug Fixes

- **nx-plugin:** add server context to Nx generator template ([#1270](https://github.com/analogjs/analog/issues/1270)) ([4009439](https://github.com/analogjs/analog/commit/400943952129f380479c5441bab3356069f12043))
- **platform:** add support for event replay with SSR ([#1277](https://github.com/analogjs/analog/issues/1277)) ([11631a2](https://github.com/analogjs/analog/commit/11631a2a7a40a2f61f9095b26ba0d75af16688b6))
- **platform:** use workspace root when discovering packages for SSR transform ([#1280](https://github.com/analogjs/analog/issues/1280)) ([fa82328](https://github.com/analogjs/analog/commit/fa82328a22ab07e1fc393b1a4e844257e5f014a2))
- **router:** handle cookie header internally for server data loading ([#1276](https://github.com/analogjs/analog/issues/1276)) ([838646c](https://github.com/analogjs/analog/commit/838646c6d21cf31bb7b6d47b2c0b8bee8f4f3859))
- update cookie interceptor in example app ([#1274](https://github.com/analogjs/analog/issues/1274)) ([1c209bd](https://github.com/analogjs/analog/commit/1c209bd17b481f2fd193a5f8aead52f352e1fa6e))
- **vite-plugin-angular:** use resolved config for CSS preprocessor ([#1271](https://github.com/analogjs/analog/issues/1271)) ([c70fdb1](https://github.com/analogjs/analog/commit/c70fdb1416ccd980377eb99b34d36033ba6b5758))
- **vite-plugin-nitro:** support server middleware in development ([#1269](https://github.com/analogjs/analog/issues/1269)) ([454889e](https://github.com/analogjs/analog/commit/454889e6ea3cbc681b34ab369faf164990be0701))

## [1.7.2-beta.6](https://github.com/analogjs/analog/compare/v1.7.2-beta.5...v1.7.2-beta.6) (2024-08-19)

### Bug Fixes

- **platform:** use workspace root when discovering packages for SSR transform ([#1280](https://github.com/analogjs/analog/issues/1280)) ([fa82328](https://github.com/analogjs/analog/commit/fa82328a22ab07e1fc393b1a4e844257e5f014a2))

## [1.7.2-beta.5](https://github.com/analogjs/analog/compare/v1.7.2-beta.4...v1.7.2-beta.5) (2024-08-14)

### Bug Fixes

- **platform:** add support for event replay with SSR ([#1277](https://github.com/analogjs/analog/issues/1277)) ([11631a2](https://github.com/analogjs/analog/commit/11631a2a7a40a2f61f9095b26ba0d75af16688b6))

## [1.7.2-beta.4](https://github.com/analogjs/analog/compare/v1.7.2-beta.3...v1.7.2-beta.4) (2024-08-14)

### Bug Fixes

- **router:** handle cookie header internally for server data loading ([#1276](https://github.com/analogjs/analog/issues/1276)) ([838646c](https://github.com/analogjs/analog/commit/838646c6d21cf31bb7b6d47b2c0b8bee8f4f3859))

## [1.7.2-beta.3](https://github.com/analogjs/analog/compare/v1.7.2-beta.2...v1.7.2-beta.3) (2024-08-13)

### Bug Fixes

- update cookie interceptor in example app ([#1274](https://github.com/analogjs/analog/issues/1274)) ([1c209bd](https://github.com/analogjs/analog/commit/1c209bd17b481f2fd193a5f8aead52f352e1fa6e))

## [1.7.2-beta.2](https://github.com/analogjs/analog/compare/v1.7.2-beta.1...v1.7.2-beta.2) (2024-08-12)

### Bug Fixes

- **vite-plugin-angular:** use resolved config for CSS preprocessor ([#1271](https://github.com/analogjs/analog/issues/1271)) ([c70fdb1](https://github.com/analogjs/analog/commit/c70fdb1416ccd980377eb99b34d36033ba6b5758))

## [1.7.2-beta.1](https://github.com/analogjs/analog/compare/v1.7.1...v1.7.2-beta.1) (2024-08-12)

### Bug Fixes

- **nx-plugin:** add server context to Nx generator template ([#1270](https://github.com/analogjs/analog/issues/1270)) ([4009439](https://github.com/analogjs/analog/commit/400943952129f380479c5441bab3356069f12043))
- **vite-plugin-nitro:** support server middleware in development ([#1269](https://github.com/analogjs/analog/issues/1269)) ([454889e](https://github.com/analogjs/analog/commit/454889e6ea3cbc681b34ab369faf164990be0701))

## [1.7.1](https://github.com/analogjs/analog/compare/v1.7.0...v1.7.1) (2024-08-09)

### Bug Fixes

- **platform:** more normalization fixes ([#1259](https://github.com/analogjs/analog/issues/1259)) ([3c909a8](https://github.com/analogjs/analog/commit/3c909a862984f0aafdd9ab2ab73fb178f5ce428a))
- **platform:** normalize root for finding page routes on Windows ([#1255](https://github.com/analogjs/analog/issues/1255)) ([1e7ff22](https://github.com/analogjs/analog/commit/1e7ff2240de86238d307c86b1f58b85513b80bc1))
- **router:** support additional dir paths windows ([#1260](https://github.com/analogjs/analog/issues/1260)) ([dd0696e](https://github.com/analogjs/analog/commit/dd0696eab1ad1fc23cd783c6fe2a6d583cb3240f))
- **vite-plugin-angular:** include analog page files in additional compilation includes ([#1264](https://github.com/analogjs/analog/issues/1264)) ([bde2104](https://github.com/analogjs/analog/commit/bde2104cae5bff8d8d3233d0f19063ce01ecbadd))
- **vitest-angular:** add vitest@2 to peerDependencies ([#1252](https://github.com/analogjs/analog/issues/1252)) ([4964be5](https://github.com/analogjs/analog/commit/4964be5ea944b51c9cd962ce161b67069a22fe8a))

## [1.7.1-beta.5](https://github.com/analogjs/analog/compare/v1.7.1-beta.4...v1.7.1-beta.5) (2024-08-09)

### Bug Fixes

- **vite-plugin-angular:** include analog page files in additional compilation includes ([#1264](https://github.com/analogjs/analog/issues/1264)) ([bde2104](https://github.com/analogjs/analog/commit/bde2104cae5bff8d8d3233d0f19063ce01ecbadd))

## [1.7.1-beta.4](https://github.com/analogjs/analog/compare/v1.7.1-beta.3...v1.7.1-beta.4) (2024-08-08)

### Bug Fixes

- **router:** support additional dir paths windows ([#1260](https://github.com/analogjs/analog/issues/1260)) ([dd0696e](https://github.com/analogjs/analog/commit/dd0696eab1ad1fc23cd783c6fe2a6d583cb3240f))

## [1.7.1-beta.3](https://github.com/analogjs/analog/compare/v1.7.1-beta.2...v1.7.1-beta.3) (2024-08-08)

### Bug Fixes

- **platform:** more normalization fixes ([#1259](https://github.com/analogjs/analog/issues/1259)) ([3c909a8](https://github.com/analogjs/analog/commit/3c909a862984f0aafdd9ab2ab73fb178f5ce428a))

## [1.7.1-beta.2](https://github.com/analogjs/analog/compare/v1.7.1-beta.1...v1.7.1-beta.2) (2024-08-07)

### Bug Fixes

- **platform:** normalize root for finding page routes on Windows ([#1255](https://github.com/analogjs/analog/issues/1255)) ([1e7ff22](https://github.com/analogjs/analog/commit/1e7ff2240de86238d307c86b1f58b85513b80bc1))

## [1.7.1-beta.1](https://github.com/analogjs/analog/compare/v1.7.0...v1.7.1-beta.1) (2024-08-05)

### Bug Fixes

- **vitest-angular:** add vitest@2 to peerDependencies ([#1252](https://github.com/analogjs/analog/issues/1252)) ([4964be5](https://github.com/analogjs/analog/commit/4964be5ea944b51c9cd962ce161b67069a22fe8a))

# [1.7.0](https://github.com/analogjs/analog/compare/v1.6.4...v1.7.0) (2024-08-05)

### Bug Fixes

- **create-analog:** add proper component naming ([#1237](https://github.com/analogjs/analog/issues/1237)) ([24518fc](https://github.com/analogjs/analog/commit/24518fcb146111c09e3c9caa32e3a2833ab768bd))
- **platform:** add workaround for redefined global in zone.js 0.14.5+ ([#1245](https://github.com/analogjs/analog/issues/1245)) ([9ff8a4d](https://github.com/analogjs/analog/commit/9ff8a4dec8c0da3f4bd6fffa10f182dc2781fea9))
- **platform:** adjust transform filters for routes ([#1231](https://github.com/analogjs/analog/issues/1231)) ([8b488ff](https://github.com/analogjs/analog/commit/8b488ffd0b97c2db0e6cd067b2dbeefbbfcee523))
- **router:** correctly discover page endpoints from additional sources ([#1238](https://github.com/analogjs/analog/issues/1238)) ([ef2cc86](https://github.com/analogjs/analog/commit/ef2cc866f255226bcd65bad1d1de08737531ccc5))
- update peer dependencies for router and vitest-angular packages ([#1242](https://github.com/analogjs/analog/issues/1242)) ([5fa4205](https://github.com/analogjs/analog/commit/5fa4205189738d44ad13b1d4f015268688f1edbe))
- **vite-plugin-angular:** add additionalContentDirs to analog globs ([#1246](https://github.com/analogjs/analog/issues/1246)) ([b0abaa2](https://github.com/analogjs/analog/commit/b0abaa223f0606ae631a53d2676b831ceed21cd3))
- **vite-plugin-angular:** use Vite preprocessCSS function for JIT CSS transform ([#1243](https://github.com/analogjs/analog/issues/1243)) ([f84bbf0](https://github.com/analogjs/analog/commit/f84bbf0a550104c65cf364e1dd887e89c9ccb30a))

### Features

- add support for configuring additional page/content route sources ([#1228](https://github.com/analogjs/analog/issues/1228)) ([869cfb5](https://github.com/analogjs/analog/commit/869cfb588bf9c6077590f35a2506865720327133))
- **platform:** add support for auto-discovery of SSR and optimization dependencies ([#1226](https://github.com/analogjs/analog/issues/1226)) ([40d03e6](https://github.com/analogjs/analog/commit/40d03e6e0884a7f08bea244607b719516a044493))
- **router:** provide server context awareness to routing and HttpClient requests ([#1223](https://github.com/analogjs/analog/issues/1223)) ([b1cdd08](https://github.com/analogjs/analog/commit/b1cdd08fdf329f22ac3228fd6ef667c4d8b7fedf))

# [1.7.0-beta.10](https://github.com/analogjs/analog/compare/v1.7.0-beta.9...v1.7.0-beta.10) (2024-08-03)

### Bug Fixes

- **vite-plugin-angular:** add additionalContentDirs to analog globs ([#1246](https://github.com/analogjs/analog/issues/1246)) ([b0abaa2](https://github.com/analogjs/analog/commit/b0abaa223f0606ae631a53d2676b831ceed21cd3))

# [1.7.0-beta.9](https://github.com/analogjs/analog/compare/v1.7.0-beta.8...v1.7.0-beta.9) (2024-08-02)

### Bug Fixes

- **platform:** add workaround for redefined global in zone.js 0.14.5+ ([#1245](https://github.com/analogjs/analog/issues/1245)) ([9ff8a4d](https://github.com/analogjs/analog/commit/9ff8a4dec8c0da3f4bd6fffa10f182dc2781fea9))

# [1.7.0-beta.8](https://github.com/analogjs/analog/compare/v1.7.0-beta.7...v1.7.0-beta.8) (2024-08-02)

### Bug Fixes

- **vite-plugin-angular:** use Vite preprocessCSS function for JIT CSS transform ([#1243](https://github.com/analogjs/analog/issues/1243)) ([f84bbf0](https://github.com/analogjs/analog/commit/f84bbf0a550104c65cf364e1dd887e89c9ccb30a))

# [1.7.0-beta.7](https://github.com/analogjs/analog/compare/v1.7.0-beta.6...v1.7.0-beta.7) (2024-08-01)

### Bug Fixes

- update peer dependencies for router and vitest-angular packages ([#1242](https://github.com/analogjs/analog/issues/1242)) ([5fa4205](https://github.com/analogjs/analog/commit/5fa4205189738d44ad13b1d4f015268688f1edbe))

# [1.7.0-beta.6](https://github.com/analogjs/analog/compare/v1.7.0-beta.5...v1.7.0-beta.6) (2024-07-30)

### Bug Fixes

- **router:** correctly discover page endpoints from additional sources ([#1238](https://github.com/analogjs/analog/issues/1238)) ([ef2cc86](https://github.com/analogjs/analog/commit/ef2cc866f255226bcd65bad1d1de08737531ccc5))

# [1.7.0-beta.5](https://github.com/analogjs/analog/compare/v1.7.0-beta.4...v1.7.0-beta.5) (2024-07-30)

### Bug Fixes

- **create-analog:** add proper component naming ([#1237](https://github.com/analogjs/analog/issues/1237)) ([24518fc](https://github.com/analogjs/analog/commit/24518fcb146111c09e3c9caa32e3a2833ab768bd))

# [1.7.0-beta.4](https://github.com/analogjs/analog/compare/v1.7.0-beta.3...v1.7.0-beta.4) (2024-07-26)

### Bug Fixes

- **platform:** adjust transform filters for routes ([#1231](https://github.com/analogjs/analog/issues/1231)) ([8b488ff](https://github.com/analogjs/analog/commit/8b488ffd0b97c2db0e6cd067b2dbeefbbfcee523))

# [1.7.0-beta.3](https://github.com/analogjs/analog/compare/v1.7.0-beta.2...v1.7.0-beta.3) (2024-07-26)

### Features

- **router:** provide server context awareness to routing and HttpClient requests ([#1223](https://github.com/analogjs/analog/issues/1223)) ([b1cdd08](https://github.com/analogjs/analog/commit/b1cdd08fdf329f22ac3228fd6ef667c4d8b7fedf))

# [1.7.0-beta.2](https://github.com/analogjs/analog/compare/v1.7.0-beta.1...v1.7.0-beta.2) (2024-07-26)

### Features

- add support for configuring additional page/content route sources ([#1228](https://github.com/analogjs/analog/issues/1228)) ([869cfb5](https://github.com/analogjs/analog/commit/869cfb588bf9c6077590f35a2506865720327133))

# [1.7.0-beta.1](https://github.com/analogjs/analog/compare/v1.6.4...v1.7.0-beta.1) (2024-07-26)

### Features

- **platform:** add support for auto-discovery of SSR and optimization dependencies ([#1226](https://github.com/analogjs/analog/issues/1226)) ([40d03e6](https://github.com/analogjs/analog/commit/40d03e6e0884a7f08bea244607b719516a044493))

## [1.6.4](https://github.com/analogjs/analog/compare/v1.6.3...v1.6.4) (2024-07-25)

### Bug Fixes

- **astro-angular:** add better support for Astro environment detection ([#1229](https://github.com/analogjs/analog/issues/1229)) ([01d59dc](https://github.com/analogjs/analog/commit/01d59dc35c2dd0a35531efd5f665287d98f1636e))

## [1.6.4-beta.1](https://github.com/analogjs/analog/compare/v1.6.3...v1.6.4-beta.1) (2024-07-24)

### Bug Fixes

- **astro-angular:** add better support for Astro environment detection ([#1229](https://github.com/analogjs/analog/issues/1229)) ([01d59dc](https://github.com/analogjs/analog/commit/01d59dc35c2dd0a35531efd5f665287d98f1636e))

## [1.6.3](https://github.com/analogjs/analog/compare/v1.6.2...v1.6.3) (2024-07-23)

### Bug Fixes

- **astro-angular:** pass Astro/Starlight defaults for esbuild ([#1219](https://github.com/analogjs/analog/issues/1219)) ([b29fc65](https://github.com/analogjs/analog/commit/b29fc659b2f2c5ae9859616cd4829129059980d6))
- **create-analog:** typo on prism highlighter ([#1218](https://github.com/analogjs/analog/issues/1218)) ([eb8e753](https://github.com/analogjs/analog/commit/eb8e7531e3d9be95fe2e0490dd89cb7e7cf572a6))

## [1.6.3-beta.2](https://github.com/analogjs/analog/compare/v1.6.3-beta.1...v1.6.3-beta.2) (2024-07-19)

### Bug Fixes

- **astro-angular:** pass Astro/Starlight defaults for esbuild ([#1219](https://github.com/analogjs/analog/issues/1219)) ([b29fc65](https://github.com/analogjs/analog/commit/b29fc659b2f2c5ae9859616cd4829129059980d6))

## [1.6.3-beta.1](https://github.com/analogjs/analog/compare/v1.6.2...v1.6.3-beta.1) (2024-07-19)

### Bug Fixes

- **create-analog:** typo on prism highlighter ([#1218](https://github.com/analogjs/analog/issues/1218)) ([eb8e753](https://github.com/analogjs/analog/commit/eb8e7531e3d9be95fe2e0490dd89cb7e7cf572a6))

## [1.6.2](https://github.com/analogjs/analog/compare/v1.6.1...v1.6.2) (2024-07-18)

### Bug Fixes

- **content:** export prism highlighter for custom client rendering ([#1209](https://github.com/analogjs/analog/issues/1209)) ([768ac1a](https://github.com/analogjs/analog/commit/768ac1af43d8b89e861267aeeb68cf6b0a81eb19))
- **create-analog:** update templates to use Vite 5.x ([#1215](https://github.com/analogjs/analog/issues/1215)) ([5069e34](https://github.com/analogjs/analog/commit/5069e348e23b286e69d9d4ab228b3de78ef4fd21))
- **router:** skip default export warning for redirect page routes ([#1210](https://github.com/analogjs/analog/issues/1210)) ([a4aa195](https://github.com/analogjs/analog/commit/a4aa1956b5c805ba7b450a5b87902b54a8895634))
- **vite-plugin-angular:** use Vite preprocessCSS function for component decorator styles ([#1214](https://github.com/analogjs/analog/issues/1214)) ([76d024b](https://github.com/analogjs/analog/commit/76d024b1bd22c6edecac17f8682ef7f235b719c5))

## [1.6.2-beta.4](https://github.com/analogjs/analog/compare/v1.6.2-beta.3...v1.6.2-beta.4) (2024-07-18)

### Bug Fixes

- **create-analog:** update templates to use Vite 5.x ([#1215](https://github.com/analogjs/analog/issues/1215)) ([5069e34](https://github.com/analogjs/analog/commit/5069e348e23b286e69d9d4ab228b3de78ef4fd21))

## [1.6.2-beta.3](https://github.com/analogjs/analog/compare/v1.6.2-beta.2...v1.6.2-beta.3) (2024-07-18)

### Bug Fixes

- **vite-plugin-angular:** use Vite preprocessCSS function for component decorator styles ([#1214](https://github.com/analogjs/analog/issues/1214)) ([76d024b](https://github.com/analogjs/analog/commit/76d024b1bd22c6edecac17f8682ef7f235b719c5))

## [1.6.2-beta.2](https://github.com/analogjs/analog/compare/v1.6.2-beta.1...v1.6.2-beta.2) (2024-07-17)

### Bug Fixes

- **router:** skip default export warning for redirect page routes ([#1210](https://github.com/analogjs/analog/issues/1210)) ([a4aa195](https://github.com/analogjs/analog/commit/a4aa1956b5c805ba7b450a5b87902b54a8895634))

## [1.6.2-beta.1](https://github.com/analogjs/analog/compare/v1.6.1...v1.6.2-beta.1) (2024-07-17)

### Bug Fixes

- **content:** export prism highlighter for custom client rendering ([#1209](https://github.com/analogjs/analog/issues/1209)) ([768ac1a](https://github.com/analogjs/analog/commit/768ac1af43d8b89e861267aeeb68cf6b0a81eb19))

## [1.6.1](https://github.com/analogjs/analog/compare/v1.6.0...v1.6.1) (2024-07-06)

### Bug Fixes

- **content:** filter out string content when using agx files ([#1200](https://github.com/analogjs/analog/issues/1200)) ([c6b94ea](https://github.com/analogjs/analog/commit/c6b94eaba5a5019ce665428b0f07bed29a752dbf))
- **nx-plugin:** add vitest types in tsconfig.spec.json ([#1197](https://github.com/analogjs/analog/issues/1197)) ([acaf6dc](https://github.com/analogjs/analog/commit/acaf6dca35d84ff2777589ef2b6245054c5b4aba))
- **router:** add error message when default export is missing from component ([#1194](https://github.com/analogjs/analog/issues/1194)) ([4d33677](https://github.com/analogjs/analog/commit/4d336777d3b81191181d2964cbd247c9d3a1ba8f))
- **vite-plugin-angular:** prevent context loss for "each" describe bl… ([#1195](https://github.com/analogjs/analog/issues/1195)) ([595a6b3](https://github.com/analogjs/analog/commit/595a6b3120735be4ed55286b2a8849f059abd32a))
- **vite-plugin-nitro:** make sitemap available for SSR build ([#1201](https://github.com/analogjs/analog/issues/1201)) ([90cc7bd](https://github.com/analogjs/analog/commit/90cc7bdc9919822c15a26a7513123f1790b226eb))

## [1.6.1-beta.4](https://github.com/analogjs/analog/compare/v1.6.1-beta.3...v1.6.1-beta.4) (2024-07-03)

### Bug Fixes

- **vite-plugin-nitro:** make sitemap available for SSR build ([#1201](https://github.com/analogjs/analog/issues/1201)) ([90cc7bd](https://github.com/analogjs/analog/commit/90cc7bdc9919822c15a26a7513123f1790b226eb))

## [1.6.1-beta.3](https://github.com/analogjs/analog/compare/v1.6.1-beta.2...v1.6.1-beta.3) (2024-07-03)

### Bug Fixes

- **content:** filter out string content when using agx files ([#1200](https://github.com/analogjs/analog/issues/1200)) ([c6b94ea](https://github.com/analogjs/analog/commit/c6b94eaba5a5019ce665428b0f07bed29a752dbf))

## [1.6.1-beta.2](https://github.com/analogjs/analog/compare/v1.6.1-beta.1...v1.6.1-beta.2) (2024-07-02)

### Bug Fixes

- **nx-plugin:** add vitest types in tsconfig.spec.json ([#1197](https://github.com/analogjs/analog/issues/1197)) ([acaf6dc](https://github.com/analogjs/analog/commit/acaf6dca35d84ff2777589ef2b6245054c5b4aba))
- **vite-plugin-angular:** prevent context loss for "each" describe bl… ([#1195](https://github.com/analogjs/analog/issues/1195)) ([595a6b3](https://github.com/analogjs/analog/commit/595a6b3120735be4ed55286b2a8849f059abd32a))

## [1.6.1-beta.1](https://github.com/analogjs/analog/compare/v1.6.0...v1.6.1-beta.1) (2024-07-02)

### Bug Fixes

- **router:** add error message when default export is missing from component ([#1194](https://github.com/analogjs/analog/issues/1194)) ([4d33677](https://github.com/analogjs/analog/commit/4d336777d3b81191181d2964cbd247c9d3a1ba8f))

# [1.6.0](https://github.com/analogjs/analog/compare/v1.5.0...v1.6.0) (2024-07-01)

### Bug Fixes

- **content:** import prismjs on client for prism highlighter ([#1178](https://github.com/analogjs/analog/issues/1178)) ([334c189](https://github.com/analogjs/analog/commit/334c1891efa20d77fad5394adc121a7bf14d2b21))
- **create-analog:** add vitest-angular to package.json deps ([#1187](https://github.com/analogjs/analog/issues/1187)) ([65869c6](https://github.com/analogjs/analog/commit/65869c6bb216e103d6651f9aa5ffd30b6cb46664))
- **create-analog:** correctly set package versions for yarn and pin Vite ([#1159](https://github.com/analogjs/analog/issues/1159)) ([847963c](https://github.com/analogjs/analog/commit/847963c25cd61c83cd1f8555fd4b996104850952))
- disable esbuild if not configured to enable correct sourcemaps ([#1177](https://github.com/analogjs/analog/issues/1177)) ([c51e472](https://github.com/analogjs/analog/commit/c51e472e9cd8f185531d2fc0691fce76abdb2204))
- **nx-plugin:** set nx variable for init file template ([#1186](https://github.com/analogjs/analog/issues/1186)) ([e13643c](https://github.com/analogjs/analog/commit/e13643c40346fd104e648f4481441b5b7a09ad02))
- **platform:** lazy load highlighters ([#1176](https://github.com/analogjs/analog/issues/1176)) ([707c532](https://github.com/analogjs/analog/commit/707c5326ca32d27cab6da731e214ac18e125dd67))
- **vite-plugin-angular:** prevent context loss for "each" tests ([#1190](https://github.com/analogjs/analog/issues/1190)) ([13df344](https://github.com/analogjs/analog/commit/13df34478496e5225f41e6071f0a9c9e23a9190a))
- **vite-plugin-angular:** prevent context loss for "each" tests ([#1190](https://github.com/analogjs/analog/issues/1190)) ([610f406](https://github.com/analogjs/analog/commit/610f40621efe91d544edb34c717296c3cf872081))

### Features

- **content:** introduce build-time rendering/highlighting for markdown ([#1174](https://github.com/analogjs/analog/issues/1174)) ([9ccf6b2](https://github.com/analogjs/analog/commit/9ccf6b296b3d54a3069eb87b84bdbd80377ff7b4))
- **platform:** add support for configuring marked, and Prism ([#1185](https://github.com/analogjs/analog/issues/1185)) ([79e6242](https://github.com/analogjs/analog/commit/79e6242a72e5fabbfe177de14fee5ddb888e92a2))
- setup Vitest with standalone vitest-angular package ([#1184](https://github.com/analogjs/analog/issues/1184)) ([f6c2d00](https://github.com/analogjs/analog/commit/f6c2d0086b5b03f1dc4514242f51f0cac17d2cfe))

# [1.6.0-beta.9](https://github.com/analogjs/analog/compare/v1.6.0-beta.8...v1.6.0-beta.9) (2024-07-01)

### Bug Fixes

- **vite-plugin-angular:** prevent context loss for "each" tests ([#1190](https://github.com/analogjs/analog/issues/1190)) ([13df344](https://github.com/analogjs/analog/commit/13df34478496e5225f41e6071f0a9c9e23a9190a))

# [1.6.0-beta.8](https://github.com/analogjs/analog/compare/v1.6.0-beta.7...v1.6.0-beta.8) (2024-07-01)

### Bug Fixes

- **create-analog:** add vitest-angular to package.json deps ([#1187](https://github.com/analogjs/analog/issues/1187)) ([65869c6](https://github.com/analogjs/analog/commit/65869c6bb216e103d6651f9aa5ffd30b6cb46664))

# [1.6.0-beta.7](https://github.com/analogjs/analog/compare/v1.6.0-beta.6...v1.6.0-beta.7) (2024-07-01)

### Bug Fixes

- **nx-plugin:** set nx variable for init file template ([#1186](https://github.com/analogjs/analog/issues/1186)) ([e13643c](https://github.com/analogjs/analog/commit/e13643c40346fd104e648f4481441b5b7a09ad02))

# [1.6.0-beta.6](https://github.com/analogjs/analog/compare/v1.6.0-beta.5...v1.6.0-beta.6) (2024-07-01)

### Features

- **platform:** add support for configuring marked, and Prism ([#1185](https://github.com/analogjs/analog/issues/1185)) ([79e6242](https://github.com/analogjs/analog/commit/79e6242a72e5fabbfe177de14fee5ddb888e92a2))

# [1.6.0-beta.5](https://github.com/analogjs/analog/compare/v1.6.0-beta.4...v1.6.0-beta.5) (2024-06-30)

### Features

- setup Vitest with standalone vitest-angular package ([#1184](https://github.com/analogjs/analog/issues/1184)) ([f6c2d00](https://github.com/analogjs/analog/commit/f6c2d0086b5b03f1dc4514242f51f0cac17d2cfe))

# [1.6.0-beta.4](https://github.com/analogjs/analog/compare/v1.6.0-beta.3...v1.6.0-beta.4) (2024-06-22)

### Bug Fixes

- **content:** import prismjs on client for prism highlighter ([#1178](https://github.com/analogjs/analog/issues/1178)) ([334c189](https://github.com/analogjs/analog/commit/334c1891efa20d77fad5394adc121a7bf14d2b21))

# [1.6.0-beta.3](https://github.com/analogjs/analog/compare/v1.6.0-beta.2...v1.6.0-beta.3) (2024-06-22)

### Bug Fixes

- disable esbuild if not configured to enable correct sourcemaps ([#1177](https://github.com/analogjs/analog/issues/1177)) ([c51e472](https://github.com/analogjs/analog/commit/c51e472e9cd8f185531d2fc0691fce76abdb2204))

# [1.6.0-beta.2](https://github.com/analogjs/analog/compare/v1.6.0-beta.1...v1.6.0-beta.2) (2024-06-22)

### Bug Fixes

- **platform:** lazy load highlighters ([#1176](https://github.com/analogjs/analog/issues/1176)) ([707c532](https://github.com/analogjs/analog/commit/707c5326ca32d27cab6da731e214ac18e125dd67))

# [1.6.0-beta.1](https://github.com/analogjs/analog/compare/v1.5.1-beta.1...v1.6.0-beta.1) (2024-06-21)

### Features

- **content:** introduce build-time rendering/highlighting for markdown ([#1174](https://github.com/analogjs/analog/issues/1174)) ([9ccf6b2](https://github.com/analogjs/analog/commit/9ccf6b296b3d54a3069eb87b84bdbd80377ff7b4))

## [1.5.1-beta.1](https://github.com/analogjs/analog/compare/v1.5.0...v1.5.1-beta.1) (2024-06-13)

### Bug Fixes

- **create-analog:** correctly set package versions for yarn and pin Vite ([#1159](https://github.com/analogjs/analog/issues/1159)) ([847963c](https://github.com/analogjs/analog/commit/847963c25cd61c83cd1f8555fd4b996104850952))

# [1.5.0](https://github.com/analogjs/analog/compare/v1.4.0...v1.5.0) (2024-06-12)

### Bug Fixes

- **content:** add migration for marked-mangle dependency ([#1151](https://github.com/analogjs/analog/issues/1151)) ([d8522ff](https://github.com/analogjs/analog/commit/d8522ffc4c24b0e729abad8be3dee51feba4cb1a))
- **content:** adjust peer dependencies meta for different highlighters ([#1124](https://github.com/analogjs/analog/issues/1124)) ([5708d7d](https://github.com/analogjs/analog/commit/5708d7d0e91151b45bf8277dd471688468cf77f5))
- **content:** adjust project config ([#1122](https://github.com/analogjs/analog/issues/1122)) ([2570d65](https://github.com/analogjs/analog/commit/2570d654db3a1326780a555a82258c5b6635ca9f))
- **content:** delete npmignore from ng-packagr after build ([616eedd](https://github.com/analogjs/analog/commit/616eedd046ea371abdfbc2e47ce7924c3527c096))
- **create-analog:** add dependencies based on template and package manager ([#1128](https://github.com/analogjs/analog/issues/1128)) ([0381aa4](https://github.com/analogjs/analog/commit/0381aa4158957afe2aa49ef246d7021b10931fb3))
- **create-analog:** add legacy dependencies to older templates ([#1153](https://github.com/analogjs/analog/issues/1153)) ([71ba755](https://github.com/analogjs/analog/commit/71ba7556dd05323c81ce6f0e5a9321e71e776078))
- **create-analog:** modify app config after the file is added ([#1126](https://github.com/analogjs/analog/issues/1126)) ([d91f01e](https://github.com/analogjs/analog/commit/d91f01efed061555759302661751aa8b58c99fe6))
- **nx-plugin:** update rxjs dependency ([#1142](https://github.com/analogjs/analog/issues/1142)) ([c697365](https://github.com/analogjs/analog/commit/c69736576a6884d16bcf4aec409d3d4c35ec2fd7))
- **platform:** add Firebase packages to known SSR transform list ([#1154](https://github.com/analogjs/analog/issues/1154)) ([79c4575](https://github.com/analogjs/analog/commit/79c457576e44a315899c061b3370f6bc68e29ae4))

### Features

- **content:** custom syntax highlighter and add shiki as one ([#1121](https://github.com/analogjs/analog/issues/1121)) ([f22d899](https://github.com/analogjs/analog/commit/f22d8994d26c59e7f0e9d8d092d9f752bf11d6a5))
- **create-analog:** add syntax highlighter option for blog template ([#1125](https://github.com/analogjs/analog/issues/1125)) ([4cb0bc2](https://github.com/analogjs/analog/commit/4cb0bc20af5550df344ebb6f39113fcede295ce1))
- **router:** add support for @angular/fire guards ([#1131](https://github.com/analogjs/analog/issues/1131)) ([84646d8](https://github.com/analogjs/analog/commit/84646d8491e3e6d4e205e7af4a81b97be552d5e8))
- **router:** add utility function to read server side resolver from another resolver ([#1144](https://github.com/analogjs/analog/issues/1144)) ([db7aace](https://github.com/analogjs/analog/commit/db7aace77198a73057595e60fe0b459015b75d6b))
- **vite-plugin-nitro:** handle web Response object in dev server plugin ([#1141](https://github.com/analogjs/analog/issues/1141)) ([a8b0f32](https://github.com/analogjs/analog/commit/a8b0f3218c4c0d4d302b8144f6bea33446c65d24))

# [1.5.0-beta.14](https://github.com/analogjs/analog/compare/v1.5.0-beta.13...v1.5.0-beta.14) (2024-06-12)

### Bug Fixes

- **platform:** add Firebase packages to known SSR transform list ([#1154](https://github.com/analogjs/analog/issues/1154)) ([79c4575](https://github.com/analogjs/analog/commit/79c457576e44a315899c061b3370f6bc68e29ae4))

# [1.5.0-beta.13](https://github.com/analogjs/analog/compare/v1.5.0-beta.12...v1.5.0-beta.13) (2024-06-11)

### Bug Fixes

- **create-analog:** add legacy dependencies to older templates ([#1153](https://github.com/analogjs/analog/issues/1153)) ([71ba755](https://github.com/analogjs/analog/commit/71ba7556dd05323c81ce6f0e5a9321e71e776078))

# [1.5.0-beta.12](https://github.com/analogjs/analog/compare/v1.5.0-beta.11...v1.5.0-beta.12) (2024-06-11)

### Features

- **router:** add utility function to read server side resolver from another resolver ([#1144](https://github.com/analogjs/analog/issues/1144)) ([db7aace](https://github.com/analogjs/analog/commit/db7aace77198a73057595e60fe0b459015b75d6b))

# [1.5.0-beta.11](https://github.com/analogjs/analog/compare/v1.5.0-beta.10...v1.5.0-beta.11) (2024-06-11)

### Bug Fixes

- **content:** add migration for marked-mangle dependency ([#1151](https://github.com/analogjs/analog/issues/1151)) ([d8522ff](https://github.com/analogjs/analog/commit/d8522ffc4c24b0e729abad8be3dee51feba4cb1a))

# [1.5.0-beta.10](https://github.com/analogjs/analog/compare/v1.5.0-beta.9...v1.5.0-beta.10) (2024-06-04)

### Bug Fixes

- **nx-plugin:** update rxjs dependency ([#1142](https://github.com/analogjs/analog/issues/1142)) ([c697365](https://github.com/analogjs/analog/commit/c69736576a6884d16bcf4aec409d3d4c35ec2fd7))

# [1.5.0-beta.9](https://github.com/analogjs/analog/compare/v1.5.0-beta.8...v1.5.0-beta.9) (2024-06-03)

### Features

- **vite-plugin-nitro:** handle web Response object in dev server plugin ([#1141](https://github.com/analogjs/analog/issues/1141)) ([a8b0f32](https://github.com/analogjs/analog/commit/a8b0f3218c4c0d4d302b8144f6bea33446c65d24))

# [1.5.0-beta.8](https://github.com/analogjs/analog/compare/v1.5.0-beta.7...v1.5.0-beta.8) (2024-05-30)

### Features

- **router:** add support for @angular/fire guards ([#1131](https://github.com/analogjs/analog/issues/1131)) ([84646d8](https://github.com/analogjs/analog/commit/84646d8491e3e6d4e205e7af4a81b97be552d5e8))

# [1.5.0-beta.7](https://github.com/analogjs/analog/compare/v1.5.0-beta.6...v1.5.0-beta.7) (2024-05-30)

### Bug Fixes

- **create-analog:** add dependencies based on template and package manager ([#1128](https://github.com/analogjs/analog/issues/1128)) ([0381aa4](https://github.com/analogjs/analog/commit/0381aa4158957afe2aa49ef246d7021b10931fb3))

# [1.5.0-beta.6](https://github.com/analogjs/analog/compare/v1.5.0-beta.5...v1.5.0-beta.6) (2024-05-29)

### Bug Fixes

- **create-analog:** modify app config after the file is added ([#1126](https://github.com/analogjs/analog/issues/1126)) ([d91f01e](https://github.com/analogjs/analog/commit/d91f01efed061555759302661751aa8b58c99fe6))

# [1.5.0-beta.5](https://github.com/analogjs/analog/compare/v1.5.0-beta.4...v1.5.0-beta.5) (2024-05-29)

### Features

- **create-analog:** add syntax highlighter option for blog template ([#1125](https://github.com/analogjs/analog/issues/1125)) ([4cb0bc2](https://github.com/analogjs/analog/commit/4cb0bc20af5550df344ebb6f39113fcede295ce1))

# [1.5.0-beta.4](https://github.com/analogjs/analog/compare/v1.5.0-beta.3...v1.5.0-beta.4) (2024-05-29)

### Bug Fixes

- **content:** adjust peer dependencies meta for different highlighters ([#1124](https://github.com/analogjs/analog/issues/1124)) ([5708d7d](https://github.com/analogjs/analog/commit/5708d7d0e91151b45bf8277dd471688468cf77f5))

# [1.5.0-beta.3](https://github.com/analogjs/analog/compare/v1.5.0-beta.2...v1.5.0-beta.3) (2024-05-29)

### Bug Fixes

- **content:** delete npmignore from ng-packagr after build ([616eedd](https://github.com/analogjs/analog/commit/616eedd046ea371abdfbc2e47ce7924c3527c096))

# [1.5.0-beta.2](https://github.com/analogjs/analog/compare/v1.5.0-beta.1...v1.5.0-beta.2) (2024-05-29)

### Bug Fixes

- **content:** adjust project config ([#1122](https://github.com/analogjs/analog/issues/1122)) ([2570d65](https://github.com/analogjs/analog/commit/2570d654db3a1326780a555a82258c5b6635ca9f))

# [1.5.0-beta.1](https://github.com/analogjs/analog/compare/v1.4.0...v1.5.0-beta.1) (2024-05-28)

### Features

- **content:** custom syntax highlighter and add shiki as one ([#1121](https://github.com/analogjs/analog/issues/1121)) ([f22d899](https://github.com/analogjs/analog/commit/f22d8994d26c59e7f0e9d8d092d9f752bf11d6a5))

# [1.4.0](https://github.com/analogjs/analog/compare/v1.3.1...v1.4.0) (2024-05-27)

### Bug Fixes

- adjust peer dependency ranges ([1bc4e59](https://github.com/analogjs/analog/commit/1bc4e59e3cc850a4cf6bf8956ebd38ff70265e4b))
- **content:** getContentFile stream should be finished ([#1110](https://github.com/analogjs/analog/issues/1110)) ([e0ce74f](https://github.com/analogjs/analog/commit/e0ce74fd0513122ba416ac4be74bd4e55d3d572d))
- **create-analog:** add fixes for v18 template ([#1095](https://github.com/analogjs/analog/issues/1095)) ([759a341](https://github.com/analogjs/analog/commit/759a341d84e3d0c2cf4b9f4c6d27e6a4ea91445b))
- **nx-plugin:** update typescript dependency ([#1109](https://github.com/analogjs/analog/issues/1109)) ([4b9a51e](https://github.com/analogjs/analog/commit/4b9a51e8eaf450e5c91020bb93b37c104a54bf68))
- **platform:** add Nx deps as peerDependencies ([#1117](https://github.com/analogjs/analog/issues/1117)) ([b255370](https://github.com/analogjs/analog/commit/b255370182e8ff8bc1792113c8583a824c42ad8b))
- **vite-plugin-angular:** add @analogjs/router to vitest inline deps ([#1098](https://github.com/analogjs/analog/issues/1098)) ([69f4efa](https://github.com/analogjs/analog/commit/69f4efa0f6785d51518d1c087c515f9220a69ca6))
- **vitest-angular:** rename testing setup file and add to build ([#1106](https://github.com/analogjs/analog/issues/1106)) ([9ef4f3b](https://github.com/analogjs/analog/commit/9ef4f3b5bb224b600e6ddc8cc7ef689f676cff12))
- **vitest-angular:** update peerDependencies for @angular-devkit/architect version pattern range ([#1113](https://github.com/analogjs/analog/issues/1113)) ([1765d48](https://github.com/analogjs/analog/commit/1765d481bceb7815665bd4461109607d52551100))

### Features

- **create-analog:** simplify prompts add template for upcoming Angular v18 release ([#1094](https://github.com/analogjs/analog/issues/1094)) ([29c42a1](https://github.com/analogjs/analog/commit/29c42a133a0602667b3282620ef7ad1365262476))
- introduce vitest-angular package ([#1105](https://github.com/analogjs/analog/issues/1105)) ([4d73542](https://github.com/analogjs/analog/commit/4d735423a7cffb523fca2d5866c08cb4d1594bdb))
- update deps and apps to Angular v18 release ([#1101](https://github.com/analogjs/analog/issues/1101)) ([ef9bbee](https://github.com/analogjs/analog/commit/ef9bbeee6aeb73edcb66d94569fffd5443273ca5))

# [1.4.0-beta.11](https://github.com/analogjs/analog/compare/v1.4.0-beta.10...v1.4.0-beta.11) (2024-05-27)

### Bug Fixes

- **platform:** add Nx deps as peerDependencies ([#1117](https://github.com/analogjs/analog/issues/1117)) ([b255370](https://github.com/analogjs/analog/commit/b255370182e8ff8bc1792113c8583a824c42ad8b))

# [1.4.0-beta.10](https://github.com/analogjs/analog/compare/v1.4.0-beta.9...v1.4.0-beta.10) (2024-05-27)

### Bug Fixes

- **vitest-angular:** update peerDependencies for @angular-devkit/architect version pattern range ([#1113](https://github.com/analogjs/analog/issues/1113)) ([1765d48](https://github.com/analogjs/analog/commit/1765d481bceb7815665bd4461109607d52551100))

# [1.4.0-beta.9](https://github.com/analogjs/analog/compare/v1.4.0-beta.8...v1.4.0-beta.9) (2024-05-26)

### Bug Fixes

- **content:** getContentFile stream should be finished ([#1110](https://github.com/analogjs/analog/issues/1110)) ([e0ce74f](https://github.com/analogjs/analog/commit/e0ce74fd0513122ba416ac4be74bd4e55d3d572d))

# [1.4.0-beta.8](https://github.com/analogjs/analog/compare/v1.4.0-beta.7...v1.4.0-beta.8) (2024-05-26)

### Bug Fixes

- **nx-plugin:** update typescript dependency ([#1109](https://github.com/analogjs/analog/issues/1109)) ([4b9a51e](https://github.com/analogjs/analog/commit/4b9a51e8eaf450e5c91020bb93b37c104a54bf68))

# [1.4.0-beta.7](https://github.com/analogjs/analog/compare/v1.4.0-beta.6...v1.4.0-beta.7) (2024-05-24)

### Bug Fixes

- **vitest-angular:** rename testing setup file and add to build ([#1106](https://github.com/analogjs/analog/issues/1106)) ([9ef4f3b](https://github.com/analogjs/analog/commit/9ef4f3b5bb224b600e6ddc8cc7ef689f676cff12))

# [1.4.0-beta.6](https://github.com/analogjs/analog/compare/v1.4.0-beta.5...v1.4.0-beta.6) (2024-05-24)

### Features

- introduce vitest-angular package ([#1105](https://github.com/analogjs/analog/issues/1105)) ([4d73542](https://github.com/analogjs/analog/commit/4d735423a7cffb523fca2d5866c08cb4d1594bdb))

# [1.4.0-beta.5](https://github.com/analogjs/analog/compare/v1.4.0-beta.4...v1.4.0-beta.5) (2024-05-23)

### Bug Fixes

- adjust peer dependency ranges ([1bc4e59](https://github.com/analogjs/analog/commit/1bc4e59e3cc850a4cf6bf8956ebd38ff70265e4b))

# [1.4.0-beta.4](https://github.com/analogjs/analog/compare/v1.4.0-beta.3...v1.4.0-beta.4) (2024-05-23)

### Features

- update deps and apps to Angular v18 release ([#1101](https://github.com/analogjs/analog/issues/1101)) ([ef9bbee](https://github.com/analogjs/analog/commit/ef9bbeee6aeb73edcb66d94569fffd5443273ca5))

# [1.4.0-beta.3](https://github.com/analogjs/analog/compare/v1.4.0-beta.2...v1.4.0-beta.3) (2024-05-21)

### Bug Fixes

- **vite-plugin-angular:** add @analogjs/router to vitest inline deps ([#1098](https://github.com/analogjs/analog/issues/1098)) ([69f4efa](https://github.com/analogjs/analog/commit/69f4efa0f6785d51518d1c087c515f9220a69ca6))

# [1.4.0-beta.2](https://github.com/analogjs/analog/compare/v1.4.0-beta.1...v1.4.0-beta.2) (2024-05-17)

### Bug Fixes

- **create-analog:** add fixes for v18 template ([#1095](https://github.com/analogjs/analog/issues/1095)) ([759a341](https://github.com/analogjs/analog/commit/759a341d84e3d0c2cf4b9f4c6d27e6a4ea91445b))

# [1.4.0-beta.1](https://github.com/analogjs/analog/compare/v1.3.1...v1.4.0-beta.1) (2024-05-17)

### Features

- **create-analog:** simplify prompts add template for upcoming Angular v18 release ([#1094](https://github.com/analogjs/analog/issues/1094)) ([29c42a1](https://github.com/analogjs/analog/commit/29c42a133a0602667b3282620ef7ad1365262476))

## [1.3.1](https://github.com/analogjs/analog/compare/v1.3.1-beta.9...v1.3.1) (2024-05-14)

## [1.3.1-beta.9](https://github.com/analogjs/analog/compare/v1.3.1-beta.8...v1.3.1-beta.9) (2024-05-14)

### Bug Fixes

- adjust peer deps to support Nx 19 and Angular v18.0.0 RCs ([1f75ac3](https://github.com/analogjs/analog/commit/1f75ac3ad181306ea3a89619d0dbbf7367a55523))

## [1.3.1-beta.8](https://github.com/analogjs/analog/compare/v1.3.1-beta.7...v1.3.1-beta.8) (2024-05-13)

### Bug Fixes

- **nx-plugin:** adjust templates/docs for adding Analog to existing Angular projects ([#1090](https://github.com/analogjs/analog/issues/1090)) ([474081a](https://github.com/analogjs/analog/commit/474081a9e1f0cfa3a94e44a87463e765e4a2efc1))

## [1.3.1-beta.7](https://github.com/analogjs/analog/compare/v1.3.1-beta.6...v1.3.1-beta.7) (2024-05-13)

### Bug Fixes

- **vite-plugin-nitro:** correctly merge Nitro config customizations ([#1089](https://github.com/analogjs/analog/issues/1089)) ([a604ec6](https://github.com/analogjs/analog/commit/a604ec6d1e17dfc7e43928f1f3bc4d347d232f61))

## [1.3.1-beta.6](https://github.com/analogjs/analog/compare/v1.3.1-beta.5...v1.3.1-beta.6) (2024-05-13)

### Bug Fixes

- **platform:** add support in @analogjs/platform for older Angular versions ([#1088](https://github.com/analogjs/analog/issues/1088)) ([f9dc0ff](https://github.com/analogjs/analog/commit/f9dc0ff6443844a16d48aeabc94abcb05747921c))

## [1.3.1-beta.5](https://github.com/analogjs/analog/compare/v1.3.1-beta.4...v1.3.1-beta.5) (2024-05-07)

### Bug Fixes

- **vite-plugin-angular:** allow passing options to analogSFC esbuild plugin ([#1085](https://github.com/analogjs/analog/issues/1085)) ([5177d91](https://github.com/analogjs/analog/commit/5177d91be8188e81346c4a8215ef81485c43165a))

## [1.3.1-beta.4](https://github.com/analogjs/analog/compare/v1.3.1-beta.3...v1.3.1-beta.4) (2024-05-03)

### Bug Fixes

- **vite-plugin-angular:** honour user's test.pool choice ([#1080](https://github.com/analogjs/analog/issues/1080)) ([b3d27eb](https://github.com/analogjs/analog/commit/b3d27ebe67909b3151fd657b25cf4c52396f7051))

## [1.3.1-beta.3](https://github.com/analogjs/analog/compare/v1.3.1-beta.2...v1.3.1-beta.3) (2024-05-03)

### Bug Fixes

- **nx-plugin:** remove $schema from vitest executor ([#1079](https://github.com/analogjs/analog/issues/1079)) ([6122672](https://github.com/analogjs/analog/commit/6122672c826f9507a3f8a00a650686a526189339))

## [1.3.1-beta.2](https://github.com/analogjs/analog/compare/v1.3.1-beta.1...v1.3.1-beta.2) (2024-05-03)

### Bug Fixes

- **vite-plugin-angular:** add detection of StackBlitz environment for testing ([#1078](https://github.com/analogjs/analog/issues/1078)) ([978ea6c](https://github.com/analogjs/analog/commit/978ea6c44e0f04bedfa586c41f32a07db1a966fb))

## [1.3.1-beta.1](https://github.com/analogjs/analog/compare/v1.3.0...v1.3.1-beta.1) (2024-05-03)

### Bug Fixes

- **vite-plugin-angular:** use conditional imports across Angular Devkit versions ([#1077](https://github.com/analogjs/analog/issues/1077)) ([9df13e3](https://github.com/analogjs/analog/commit/9df13e3f1071ba9c1571b3edac73388bea80fabc))

# [1.3.0](https://github.com/analogjs/analog/compare/v1.3.0-beta.5...v1.3.0) (2024-04-30)

# [1.3.0-beta.5](https://github.com/analogjs/analog/compare/v1.3.0-beta.4...v1.3.0-beta.5) (2024-04-29)

### Bug Fixes

- add TanStack packages for SSR transform ([#998](https://github.com/analogjs/analog/issues/998)) ([43d8bbf](https://github.com/analogjs/analog/commit/43d8bbf75e6f00705533199720f13bbab17c4762))
- **nx-plugin:** add support for nx tsconfig paths for vitest setup ([#1057](https://github.com/analogjs/analog/issues/1057)) ([967594b](https://github.com/analogjs/analog/commit/967594bb15ac8c0209e5a84e1ba4e40fbed7efb5))
- remove commonjsOptions from Nx setup ([#1052](https://github.com/analogjs/analog/issues/1052)) ([2dcf391](https://github.com/analogjs/analog/commit/2dcf3910936844d8909855894b0755f77afbcb33))

# [1.3.0-beta.4](https://github.com/analogjs/analog/compare/v1.3.0-beta.3...v1.3.0-beta.4) (2024-04-29)

### Bug Fixes

- **create-analog:** update support for Angular v16 projects ([#1062](https://github.com/analogjs/analog/issues/1062)) ([b16ec6f](https://github.com/analogjs/analog/commit/b16ec6f4c98171474347fecdaf7caf1a78a666ee))

# [1.3.0-beta.3](https://github.com/analogjs/analog/compare/v1.3.0-beta.2...v1.3.0-beta.3) (2024-04-26)

### Bug Fixes

- **vite-plugin-angular:** add @ngtools/webpack to peer deps of Angular Vite plugin ([#1053](https://github.com/analogjs/analog/issues/1053)) ([c6490e2](https://github.com/analogjs/analog/commit/c6490e22bc13aa447ea11c95649f4b2b29f8eaf7))

# [1.3.0-beta.2](https://github.com/analogjs/analog/compare/v1.3.0-beta.1...v1.3.0-beta.2) (2024-04-25)

### Bug Fixes

- **nx-plugin:** add support for nx tsconfig paths for vitest setup ([#1057](https://github.com/analogjs/analog/issues/1057)) ([efe3712](https://github.com/analogjs/analog/commit/efe371228d0ff24cc7a93c0493d0c400a1914aeb))
- remove commonjsOptions from Nx setup ([#1052](https://github.com/analogjs/analog/issues/1052)) ([a2892d7](https://github.com/analogjs/analog/commit/a2892d72b52ee32a52b3a7ade3414bcdc6830e3e))

# [1.3.0-beta.1](https://github.com/analogjs/analog/compare/v1.2.3-beta.2...v1.3.0-beta.1) (2024-04-25)

### Features

- **nx-plugin:** add init schematic/generator for migrating an Angular SPA to Analog ([#1049](https://github.com/analogjs/analog/issues/1049)) ([ca2b3df](https://github.com/analogjs/analog/commit/ca2b3df56dde0b8fd196a1554f71866704337fa1))

## [1.2.3-beta.2](https://github.com/analogjs/analog/compare/v1.2.3-beta.1...v1.2.3-beta.2) (2024-04-24)

### Bug Fixes

- **create-analog:** add dev dependency when using yarn ([#1048](https://github.com/analogjs/analog/issues/1048)) ([770dcdf](https://github.com/analogjs/analog/commit/770dcdf42cc03dedb214fcf382d77636eb8812fb))

## [1.2.3-beta.1](https://github.com/analogjs/analog/compare/v1.2.2...v1.2.3-beta.1) (2024-04-24)

### Bug Fixes

- **vite-plugin-angular:** add support for more test filtering functions ([#1050](https://github.com/analogjs/analog/issues/1050)) ([97823ba](https://github.com/analogjs/analog/commit/97823ba905c517eadde3903ee68e4f750390de31))

## [1.2.2](https://github.com/analogjs/analog/compare/v1.2.1...v1.2.2) (2024-04-18)

## [1.2.1](https://github.com/analogjs/analog/compare/v1.2.1-beta.4...v1.2.1) (2024-04-18)

## [1.2.1-beta.4](https://github.com/analogjs/analog/compare/v1.2.1-beta.3...v1.2.1-beta.4) (2024-04-18)

### Bug Fixes

- **content:** use PendingTasks to ensure content has been rendered before SSR serialization ([#1044](https://github.com/analogjs/analog/issues/1044)) ([2f5abbd](https://github.com/analogjs/analog/commit/2f5abbd88597ec3d4d0602087764e1b73fabb4c7))

## [1.2.1-beta.3](https://github.com/analogjs/analog/compare/v1.2.1-beta.2...v1.2.1-beta.3) (2024-04-17)

### Bug Fixes

- **vite-plugin-nitro:** inline renderer and template on Windows for prerendering ([#1041](https://github.com/analogjs/analog/issues/1041)) ([ac81da1](https://github.com/analogjs/analog/commit/ac81da1ad78f7413b70ec71a472d804f514e3d8a))

## [1.2.1-beta.2](https://github.com/analogjs/analog/compare/v1.2.1-beta.1...v1.2.1-beta.2) (2024-04-16)

### Bug Fixes

- **nx-plugin:** add support for app generator in Angular CLI workspaces ([#1035](https://github.com/analogjs/analog/issues/1035)) ([2b6e0a0](https://github.com/analogjs/analog/commit/2b6e0a0fb48138feb3d0d63b6e87bee5289b2071))

## [1.2.1-beta.1](https://github.com/analogjs/analog/compare/v1.2.0...v1.2.1-beta.1) (2024-04-15)

### Bug Fixes

- **vite-plugin-angular:** support backticks with templateUrl and styleUrls ([#1030](https://github.com/analogjs/analog/issues/1030)) ([2980d44](https://github.com/analogjs/analog/commit/2980d440aa8eece0cdaed6dc4e3773c1d8e6ed0c))

# [1.2.0](https://github.com/analogjs/analog/compare/v1.2.0-beta.5...v1.2.0) (2024-04-11)

# [1.2.0-beta.5](https://github.com/analogjs/analog/compare/v1.2.0-beta.4...v1.2.0-beta.5) (2024-04-11)

### Bug Fixes

- **platform:** add ngxtension to common packages for SSR ([#1028](https://github.com/analogjs/analog/issues/1028)) ([6f75c1c](https://github.com/analogjs/analog/commit/6f75c1c6162305ca309d69565716dc9f037bd164))

# [1.2.0-beta.4](https://github.com/analogjs/analog/compare/v1.2.0-beta.3...v1.2.0-beta.4) (2024-04-11)

### Features

- **vite-plugin-angular:** allows host bindings on `<template>` ([#1024](https://github.com/analogjs/analog/issues/1024)) ([e3455b2](https://github.com/analogjs/analog/commit/e3455b2453b2c2627fb9b150aa02f4283e46ff79))

# [1.2.0-beta.3](https://github.com/analogjs/analog/compare/v1.2.0-beta.2...v1.2.0-beta.3) (2024-04-11)

### Features

- **vite-plugin-nitro:** add internal deployment support for cloudflare ([#1020](https://github.com/analogjs/analog/issues/1020)) ([56ee19d](https://github.com/analogjs/analog/commit/56ee19d19ba4e89a8990d93a7d17985f916bf1b8))

# [1.2.0-beta.2](https://github.com/analogjs/analog/compare/v1.2.0-beta.1...v1.2.0-beta.2) (2024-04-08)

### Bug Fixes

- update package dependencies when versioning ([7848ec8](https://github.com/analogjs/analog/commit/7848ec8953c913738ed625a0a0f91c2ca42688f3))

# [1.2.0-beta.1](https://github.com/analogjs/analog/compare/v1.1.2...v1.2.0-beta.1) (2024-04-08)

### Bug Fixes

- **vite-plugin-nitro:** produce consistent builds for CSR mode ([#1011](https://github.com/analogjs/analog/issues/1011)) ([d97dceb](https://github.com/analogjs/analog/commit/d97dcebac240bf60a7c626ac03cdb10fc3279a57))

### Features

- **content:** add agx support for injectContent ([#1012](https://github.com/analogjs/analog/issues/1012)) ([62f0f86](https://github.com/analogjs/analog/commit/62f0f86e5dde3878bb4b9826fe69bd7c6971ca14))

## [1.1.2](https://github.com/analogjs/analog/compare/v1.1.1...v1.1.2) (2024-04-04)

### Bug Fixes

- **router:** support server-side-data-fetching when using a custom basehref ([#997](https://github.com/analogjs/analog/issues/997)) ([433c50e](https://github.com/analogjs/analog/commit/433c50e8a018ee832872a1c7caca014d0271d358))
- **vite-plugin-nitro:** retain event context when fetching API routes ([#1005](https://github.com/analogjs/analog/issues/1005)) ([68b01fe](https://github.com/analogjs/analog/commit/68b01fe26ad6d33c08c2542eeacca630e7a9bd56))

## [1.1.1](https://github.com/analogjs/analog/compare/v1.1.0...v1.1.1) (2024-04-04)

### Bug Fixes

- add TanStack packages for SSR transform ([#998](https://github.com/analogjs/analog/issues/998)) ([0c5d1f6](https://github.com/analogjs/analog/commit/0c5d1f63458e5376cefd8cfb62c2c302bbf80c22))
- **vite-plugin-angular:** add support for output and model Signal API to Analog SFC ([#1004](https://github.com/analogjs/analog/issues/1004)) ([e212676](https://github.com/analogjs/analog/commit/e212676bb938a53fc59e933f68781e8a45d28cd3))

# [1.1.0](https://github.com/analogjs/analog/compare/v1.0.2...v1.1.0) (2024-04-02)

### Bug Fixes

- **astro-angular:** enable angular-prod mode at the astro:config:done step ([#970](https://github.com/analogjs/analog/issues/970)) ([68a9cc8](https://github.com/analogjs/analog/commit/68a9cc80de3404508f9ab952dffc4f8ea699468b))
- **vite-plugin-angular:** add support for testing Analog SFCs ([#984](https://github.com/analogjs/analog/issues/984)) ([12c7f6b](https://github.com/analogjs/analog/commit/12c7f6bbddd86ef097a268e36921299b3e6b8f9c))
- **vite-plugin-angular:** bind css transform to correct plugin scope ([#979](https://github.com/analogjs/analog/issues/979)) ([acdf195](https://github.com/analogjs/analog/commit/acdf195ddd809517c4187f64a645fc6c1625fb97))

### Features

- add support for Nx w/Project Crystal setup ([#991](https://github.com/analogjs/analog/issues/991)) ([2d7a581](https://github.com/analogjs/analog/commit/2d7a581af87818767d11932b7b9c8e60c2e4b4aa))
- **vite-plugin-angular:** support components and control flow in markdown ([#976](https://github.com/analogjs/analog/issues/976)) ([fde8c2f](https://github.com/analogjs/analog/commit/fde8c2f6f732d9dc4bad94556aaf91c19f96b242))

## [1.0.2](https://github.com/analogjs/analog/compare/v1.0.1...v1.0.2) (2024-03-25)

### Bug Fixes

- **create-analog:** improve E2E testing for create-analog ([#955](https://github.com/analogjs/analog/issues/955)) ([72b039d](https://github.com/analogjs/analog/commit/72b039d2fc545f5181267de6296c23d3263ef185))
- **create-analog:** removing unused css ([#958](https://github.com/analogjs/analog/issues/958)) ([2f2bbbe](https://github.com/analogjs/analog/commit/2f2bbbeeceefb0f181c4298eea34d31a6c9f981b))
- **nx-plugin:** rename Vite config and correct Vitest version for Vitest schematic ([#965](https://github.com/analogjs/analog/issues/965)) ([dceb37e](https://github.com/analogjs/analog/commit/dceb37e37bb958c1d21a2797290b52a68f34993d))
- **vite-plugin-angular:** escape breaking characters for codespan ([#953](https://github.com/analogjs/analog/issues/953)) ([bd87e70](https://github.com/analogjs/analog/commit/bd87e708f3d298d2854ad86e69572f5e7c7200b6))
- **vite-plugin-angular:** plugin causing build failures in version migration ([#961](https://github.com/analogjs/analog/issues/961)) ([e020700](https://github.com/analogjs/analog/commit/e020700baf2cc3511e5b7721de1dc095760b9ea4))
- **vite-plugin-angular:** remove numbers from beginning of file name selector ([#952](https://github.com/analogjs/analog/issues/952)) ([528a5d8](https://github.com/analogjs/analog/commit/528a5d8963b1d2a14e5728fae87e2456fb85c5cc))
- **vite-plugin-nitro:** resolve internal runtime files on Windows and add Windows build workflow ([#949](https://github.com/analogjs/analog/issues/949)) ([cf5886a](https://github.com/analogjs/analog/commit/cf5886ad7634093817e18582d8a7dd2b6a5d37dc))

## [1.0.1](https://github.com/analogjs/analog/compare/v1.1.0-beta.1...v1.0.1) (2024-03-19)

### Bug Fixes

- **create-analog:** fixes postcss.config.cjs issue ([#943](https://github.com/analogjs/analog/issues/943)) ([07b2687](https://github.com/analogjs/analog/commit/07b26875823614a9b4a6e3676b9a76b105c8cdda)), closes [#941](https://github.com/analogjs/analog/issues/941)

# [1.1.0-beta.1](https://github.com/analogjs/analog/compare/v1.0.0...v1.1.0-beta.1) (2024-03-15)

# [1.0.0-rc.3](https://github.com/analogjs/analog/compare/1.0.0-rc.2...1.0.0-rc.3) (2024-03-14)

### Bug Fixes

- **nx-plugin:** rename template files and adjust versions ([#936](https://github.com/analogjs/analog/issues/936)) ([e0d4b6b](https://github.com/analogjs/analog/commit/e0d4b6b2cec348482b07f33b666451b724afbabf))

# [1.0.0-rc.2](https://github.com/analogjs/analog/compare/1.0.0-rc.1...1.0.0-rc.2) (2024-03-12)

### Bug Fixes

- **nx-plugin:** update package versions to 1.0 RC ([#933](https://github.com/analogjs/analog/issues/933)) ([d37a9c2](https://github.com/analogjs/analog/commit/d37a9c2c75d7739d56b4af6942f63c4ff77b8ade))

# [1.0.0-rc.1](https://github.com/analogjs/analog/compare/0.2.45...1.0.0-rc.1) (2024-03-08)

# [1.0.0-rc.0](https://github.com/analogjs/analog/compare/1.0.0-beta.5...1.0.0-rc.0) (2024-03-07)

# [1.0.0-beta.2](https://github.com/analogjs/analog/compare/0.2.29...1.0.0-beta.2) (2023-12-30)

# [1.0.0-beta.1](https://github.com/analogjs/analog/compare/1.0.0-beta.0...1.0.0-beta.1) (2023-12-12)

### Bug Fixes

- **create-analog:** set app root for Vite/ESM support ([32ab9ce](https://github.com/analogjs/analog/commit/32ab9cecc6dc0d28e166edbc9a27a9071ba22069))
- **vite-plugin-nitro:** use relative paths for root directory ([989fd6d](https://github.com/analogjs/analog/commit/989fd6d162d4d5a389ab543bead70e4a2188f931))

# [1.0.0-beta.0](https://github.com/analogjs/analog/compare/0.2.25...1.0.0-beta.0) (2023-12-12)

### Bug Fixes

- add release tag env variable ([379c546](https://github.com/analogjs/analog/commit/379c5466ba054fdf5fc6a9e579f3c17849004c88))
- only auto-publish [@analogjs](https://github.com/analogjs) packages ([98301dc](https://github.com/analogjs/analog/commit/98301dc08dac3f7cb46dfce3483679005ba0ed60))
- set beta tag on publish ([c1b8211](https://github.com/analogjs/analog/commit/c1b8211153d5259214a5a5f807fb892f82a28600))
- use semantic release to publish ([8410660](https://github.com/analogjs/analog/commit/841066058ad83f5ddd190221b3d832a8dddf5497))

### Features

- add npm publish job for packages ([2802c92](https://github.com/analogjs/analog/commit/2802c92cee93cfa7a076421c329383968b5f74a2))
- update app templates to 1.0.0-beta ([5a23eb0](https://github.com/analogjs/analog/commit/5a23eb08718329ef2ec90135af47beb4a2c96bb7))

# [1.0.0](https://github.com/analogjs/analog/compare/1.0.0...v1.0.0) (2024-03-14)

# [1.0.0-rc.3](https://github.com/analogjs/analog/compare/1.0.0-rc.2...1.0.0-rc.3) (2024-03-14)

### Bug Fixes

- **nx-plugin:** rename template files and adjust versions ([#936](https://github.com/analogjs/analog/issues/936)) ([e0d4b6b](https://github.com/analogjs/analog/commit/e0d4b6b2cec348482b07f33b666451b724afbabf))

# [1.0.0-rc.2](https://github.com/analogjs/analog/compare/1.0.0-rc.1...1.0.0-rc.2) (2024-03-12)

### Bug Fixes

- **nx-plugin:** update package versions to 1.0 RC ([#933](https://github.com/analogjs/analog/issues/933)) ([d37a9c2](https://github.com/analogjs/analog/commit/d37a9c2c75d7739d56b4af6942f63c4ff77b8ade))

# [1.0.0-rc.1](https://github.com/analogjs/analog/compare/0.2.45...1.0.0-rc.1) (2024-03-08)

# [1.0.0-rc.0](https://github.com/analogjs/analog/compare/1.0.0-beta.5...1.0.0-rc.0) (2024-03-07)

# [1.0.0-beta.2](https://github.com/analogjs/analog/compare/0.2.29...1.0.0-beta.2) (2023-12-30)

# [1.0.0-beta.1](https://github.com/analogjs/analog/compare/1.0.0-beta.0...1.0.0-beta.1) (2023-12-12)

### Bug Fixes

- **create-analog:** set app root for Vite/ESM support ([32ab9ce](https://github.com/analogjs/analog/commit/32ab9cecc6dc0d28e166edbc9a27a9071ba22069))
- **vite-plugin-nitro:** use relative paths for root directory ([989fd6d](https://github.com/analogjs/analog/commit/989fd6d162d4d5a389ab543bead70e4a2188f931))

# [1.0.0-beta.0](https://github.com/analogjs/analog/compare/0.2.25...1.0.0-beta.0) (2023-12-12)

### Bug Fixes

- add release tag env variable ([379c546](https://github.com/analogjs/analog/commit/379c5466ba054fdf5fc6a9e579f3c17849004c88))
- only auto-publish [@analogjs](https://github.com/analogjs) packages ([98301dc](https://github.com/analogjs/analog/commit/98301dc08dac3f7cb46dfce3483679005ba0ed60))
- set beta tag on publish ([c1b8211](https://github.com/analogjs/analog/commit/c1b8211153d5259214a5a5f807fb892f82a28600))
- use semantic release to publish ([8410660](https://github.com/analogjs/analog/commit/841066058ad83f5ddd190221b3d832a8dddf5497))

### Features

- add npm publish job for packages ([2802c92](https://github.com/analogjs/analog/commit/2802c92cee93cfa7a076421c329383968b5f74a2))
- update app templates to 1.0.0-beta ([5a23eb0](https://github.com/analogjs/analog/commit/5a23eb08718329ef2ec90135af47beb4a2c96bb7))

## [0.2.45](https://github.com/analogjs/analog/compare/1.0.0-rc.0...0.2.45) (2024-03-08)

### Features

- **create-analog:** add support for Vite 5.1 to template apps ([#925](https://github.com/analogjs/analog/issues/925)) ([8c6d45f](https://github.com/analogjs/analog/commit/8c6d45fbb181e8203fbf70207d5296788a881027))
- **vite-plugin-angular:** add pipeline to transform analog markdown template ([#875](https://github.com/analogjs/analog/issues/875)) ([789fa06](https://github.com/analogjs/analog/commit/789fa062d6a36bfbe0da6689da3509e78c41e658))

# [1.0.0-rc.0](https://github.com/analogjs/analog/compare/1.0.0-beta.5...1.0.0-rc.0) (2024-03-07)

# [1.0.0-beta.2](https://github.com/analogjs/analog/compare/0.2.29...1.0.0-beta.2) (2023-12-30)

# [1.0.0-beta.1](https://github.com/analogjs/analog/compare/1.0.0-beta.0...1.0.0-beta.1) (2023-12-12)

### Bug Fixes

- **create-analog:** set app root for Vite/ESM support ([32ab9ce](https://github.com/analogjs/analog/commit/32ab9cecc6dc0d28e166edbc9a27a9071ba22069))
- **vite-plugin-nitro:** use relative paths for root directory ([989fd6d](https://github.com/analogjs/analog/commit/989fd6d162d4d5a389ab543bead70e4a2188f931))

# [1.0.0-beta.0](https://github.com/analogjs/analog/compare/0.2.25...1.0.0-beta.0) (2023-12-12)

### Bug Fixes

- add release tag env variable ([379c546](https://github.com/analogjs/analog/commit/379c5466ba054fdf5fc6a9e579f3c17849004c88))
- only auto-publish [@analogjs](https://github.com/analogjs) packages ([98301dc](https://github.com/analogjs/analog/commit/98301dc08dac3f7cb46dfce3483679005ba0ed60))
- set beta tag on publish ([c1b8211](https://github.com/analogjs/analog/commit/c1b8211153d5259214a5a5f807fb892f82a28600))
- use semantic release to publish ([8410660](https://github.com/analogjs/analog/commit/841066058ad83f5ddd190221b3d832a8dddf5497))

### Features

- add npm publish job for packages ([2802c92](https://github.com/analogjs/analog/commit/2802c92cee93cfa7a076421c329383968b5f74a2))
- update app templates to 1.0.0-beta ([5a23eb0](https://github.com/analogjs/analog/commit/5a23eb08718329ef2ec90135af47beb4a2c96bb7))

## [0.2.44](https://github.com/analogjs/analog/compare/0.2.43...0.2.44) (2024-03-06)

### Bug Fixes

- **vite-plugin-angular:** remove numbers at beginning in toPropertyName ([#919](https://github.com/analogjs/analog/issues/919)) ([187d8b1](https://github.com/analogjs/analog/commit/187d8b140c0f009589530fb80a2f42f9e3d45aba))

### Features

- **router:** expose router internals for custom routers ([#921](https://github.com/analogjs/analog/issues/921)) ([6af5de1](https://github.com/analogjs/analog/commit/6af5de194dbcd91648bedf66617e4116626d1b28))

## [0.2.43](https://github.com/analogjs/analog/compare/0.2.42...0.2.43) (2024-03-05)

### Bug Fixes

- **vite-plugin-angular:** check for agx.d in fileExists ([#918](https://github.com/analogjs/analog/issues/918)) ([a1f0ae1](https://github.com/analogjs/analog/commit/a1f0ae1756dfd604b4619f84f2615ff68b93f6ad))

## [0.2.42](https://github.com/analogjs/analog/compare/0.2.41...0.2.42) (2024-03-05)

### Bug Fixes

- add file protocol to solve windows pre rendering issues ([#915](https://github.com/analogjs/analog/issues/915)) ([cd1123f](https://github.com/analogjs/analog/commit/cd1123f48814e20bcfab099213274b6882c29c62))

## [0.2.41](https://github.com/analogjs/analog/compare/0.2.40...0.2.41) (2024-02-29)

### Features

- **vite-plugin-angular:** allow analog imports with no name ([#912](https://github.com/analogjs/analog/issues/912)) ([4f2d60e](https://github.com/analogjs/analog/commit/4f2d60e0bc6995bbc57d554c51029ca0d525be18))
- **vite-plugin-angular:** expose esbuild entry point ([#910](https://github.com/analogjs/analog/issues/910)) ([f991473](https://github.com/analogjs/analog/commit/f9914730013c8ff02d85655d32b38938bb904175))

## [0.2.40](https://github.com/analogjs/analog/compare/0.2.39...0.2.40) (2024-02-27)

### Bug Fixes

- align vitest peer dependency ([#907](https://github.com/analogjs/analog/issues/907)) ([d36ea80](https://github.com/analogjs/analog/commit/d36ea808092048d4100995e80e6316d7800f97f1))
- **nx-plugin:** remove option from angular generator ([#908](https://github.com/analogjs/analog/issues/908)) ([73698f5](https://github.com/analogjs/analog/commit/73698f58aaf0b66e72dc7461ed116f13c54b1d0b))
- **vite-plugin-angular:** add reporting of compilation warnings and errors ([#902](https://github.com/analogjs/analog/issues/902)) ([49f8518](https://github.com/analogjs/analog/commit/49f8518a4a746789a4ef1a495ae46780900a872e))

### Features

- **vite-plugin-angular:** add support for import attributes ([#905](https://github.com/analogjs/analog/issues/905)) ([8f65c23](https://github.com/analogjs/analog/commit/8f65c23537c2ea8e23c30aa6b33670a5c0574ed0))

## [0.2.39](https://github.com/analogjs/analog/compare/0.2.38...0.2.39) (2024-02-21)

## [0.2.38](https://github.com/analogjs/analog/compare/0.2.37...0.2.38) (2024-02-16)

### Bug Fixes

- **vite-plugin-nitro:** fix prerender from content directory ([#895](https://github.com/analogjs/analog/issues/895)) ([4434069](https://github.com/analogjs/analog/commit/44340690e8be41bac379bff7a8364aeccc709094))

## [0.2.37](https://github.com/analogjs/analog/compare/0.2.36...0.2.37) (2024-02-14)

### Bug Fixes

- **nx-plugin:** update tailwind generator configuration for Nx 18 ([#891](https://github.com/analogjs/analog/issues/891)) ([bfb0423](https://github.com/analogjs/analog/commit/bfb0423ed4f4b6bf1e18d83fb6cd462131a0a97a))
- **vite-plugin-nitro:** forward HTTP headers to the API endpoint ([#893](https://github.com/analogjs/analog/issues/893)) ([c998e81](https://github.com/analogjs/analog/commit/c998e81a23bf25ccecdcaa6c1cbdeedc7c9304a1))

## [0.2.36](https://github.com/analogjs/analog/compare/0.2.35...0.2.36) (2024-02-12)

### Bug Fixes

- **nx-plugin:** pin to Vite 5.0.x on app generation ([7cebe8c](https://github.com/analogjs/analog/commit/7cebe8c76805686e5ced32fabca03ac8ce410d12))

## [0.2.35](https://github.com/analogjs/analog/compare/0.2.34...0.2.35) (2024-02-12)

### Bug Fixes

- **nx-plugin:** fix eslint and root tsconfig.base.json ([6cd5dd8](https://github.com/analogjs/analog/commit/6cd5dd883b6ade9862a63fc1706a3a2ee2157802))

## [0.2.34](https://github.com/analogjs/analog/compare/0.2.33...0.2.34) (2024-02-12)

### Bug Fixes

- **vite-plugin-angular:** extract `styleUrl`s using AST ([#889](https://github.com/analogjs/analog/issues/889)) ([a7d5ff0](https://github.com/analogjs/analog/commit/a7d5ff02a546703885a56f62d39602444307feab))

## [0.2.33](https://github.com/analogjs/analog/compare/0.2.32...0.2.33) (2024-02-10)

### Bug Fixes

- **create-analog:** update vite dependecy to 5.0.x ([#885](https://github.com/analogjs/analog/issues/885)) ([a7cdb6b](https://github.com/analogjs/analog/commit/a7cdb6b77b3e24f063cfae3944d04774b5aaf9ac))
- **vite-plugin-angular:** extract `templateUrl`s using AST ([#887](https://github.com/analogjs/analog/issues/887)) ([f91ab02](https://github.com/analogjs/analog/commit/f91ab025e7ef3eebf21b38a50673566f2463bb19))

### Features

- **vite-plugin-angular:** add include configuration for analog file globs ([#882](https://github.com/analogjs/analog/issues/882)) ([00baaf4](https://github.com/analogjs/analog/commit/00baaf4fb0162a2ec3161410665b21cfd421d864))

## [0.2.32](https://github.com/analogjs/analog/compare/1.0.0-beta.3...0.2.32) (2024-02-08)

### Bug Fixes

- **vite-plugin-angular:** import marked setup service dynamically ([#881](https://github.com/analogjs/analog/issues/881)) ([4d2ecbd](https://github.com/analogjs/analog/commit/4d2ecbd471f3974c79c1759817b317f0e48d7239))

### Features

- **nx-plugin:** add support for nx 18 ([#880](https://github.com/analogjs/analog/issues/880)) ([aa5c4fa](https://github.com/analogjs/analog/commit/aa5c4fa5b064a613b2cabfe3aed97509efbdd06f))

# [1.0.0-beta.2](https://github.com/analogjs/analog/compare/0.2.29...1.0.0-beta.2) (2023-12-30)

# [1.0.0-beta.1](https://github.com/analogjs/analog/compare/1.0.0-beta.0...1.0.0-beta.1) (2023-12-12)

### Bug Fixes

- **create-analog:** set app root for Vite/ESM support ([32ab9ce](https://github.com/analogjs/analog/commit/32ab9cecc6dc0d28e166edbc9a27a9071ba22069))
- **vite-plugin-nitro:** use relative paths for root directory ([989fd6d](https://github.com/analogjs/analog/commit/989fd6d162d4d5a389ab543bead70e4a2188f931))

# [1.0.0-beta.0](https://github.com/analogjs/analog/compare/0.2.25...1.0.0-beta.0) (2023-12-12)

### Bug Fixes

- add release tag env variable ([379c546](https://github.com/analogjs/analog/commit/379c5466ba054fdf5fc6a9e579f3c17849004c88))
- only auto-publish [@analogjs](https://github.com/analogjs) packages ([98301dc](https://github.com/analogjs/analog/commit/98301dc08dac3f7cb46dfce3483679005ba0ed60))
- set beta tag on publish ([c1b8211](https://github.com/analogjs/analog/commit/c1b8211153d5259214a5a5f807fb892f82a28600))
- use semantic release to publish ([8410660](https://github.com/analogjs/analog/commit/841066058ad83f5ddd190221b3d832a8dddf5497))

### Features

- add npm publish job for packages ([2802c92](https://github.com/analogjs/analog/commit/2802c92cee93cfa7a076421c329383968b5f74a2))
- update app templates to 1.0.0-beta ([5a23eb0](https://github.com/analogjs/analog/commit/5a23eb08718329ef2ec90135af47beb4a2c96bb7))

## [0.2.31](https://github.com/analogjs/analog/compare/0.2.31-beta.2...0.2.31) (2024-02-07)

### Features

- add initial support for agx content files ([#879](https://github.com/analogjs/analog/issues/879)) ([ad9ef43](https://github.com/analogjs/analog/commit/ad9ef4398ae4199c60ec20af016171539091698f))

## [0.2.31-beta.2](https://github.com/analogjs/analog/compare/0.2.31-beta.1...0.2.31-beta.2) (2024-02-01)

### Bug Fixes

- **vite-plugin-angular:** escape common characters in code snippets for analog template ([#873](https://github.com/analogjs/analog/issues/873)) ([66ae8f2](https://github.com/analogjs/analog/commit/66ae8f22197466b29f5b3a751eabd9df9b807b84))

## [0.2.31-beta.1](https://github.com/analogjs/analog/compare/0.2.31-beta.0...0.2.31-beta.1) (2024-01-31)

### Features

- **vite-plugin-angular:** add inline markdown support to analog template ([#872](https://github.com/analogjs/analog/issues/872)) ([94052e8](https://github.com/analogjs/analog/commit/94052e8a207d25320346caa4847479595078e0d1))

## [0.2.31-beta.0](https://github.com/analogjs/analog/compare/0.2.30...0.2.31-beta.0) (2024-01-27)

### Bug Fixes

- **astro-angular:** use first selector for component tag on server render ([#867](https://github.com/analogjs/analog/issues/867)) ([1351396](https://github.com/analogjs/analog/commit/135139663fd6d55307c927991b7dae93b1af591e))
- **vite-plugin-angular:** remove experimental support for .ng files ([#869](https://github.com/analogjs/analog/issues/869)) ([6f59c0c](https://github.com/analogjs/analog/commit/6f59c0c2103571f9ac39617baf4c79ccf628c3cd))

### Features

- **vite-plugin-angular:** enable `.analog` support ([#870](https://github.com/analogjs/analog/issues/870)) ([5e09ab5](https://github.com/analogjs/analog/commit/5e09ab5860ce6d13d62d3820874dcca65d4619e9))

## [0.2.30](https://github.com/analogjs/analog/compare/0.2.30-rc.1...0.2.30) (2024-01-23)

### Bug Fixes

- **nx-plugin:** change logic to join folder for page generation ([#863](https://github.com/analogjs/analog/issues/863)) ([062624f](https://github.com/analogjs/analog/commit/062624f9cd725f1d96a50a729af850d6647ff219))

### Features

- upgrade docusaurus to 3.1.0 ([#847](https://github.com/analogjs/analog/issues/847)) ([44a0280](https://github.com/analogjs/analog/commit/44a02805ac37a16b42b26f7d0798845b7feb771a))
- **vite-plugin-angular:** add ability to export from .ng files ([#856](https://github.com/analogjs/analog/issues/856)) ([633e659](https://github.com/analogjs/analog/commit/633e65941b908f70926a7ce509174c653fbcb9b8))
- **vite-plugin-nitro:** add content directories to route pre-rendering ([#833](https://github.com/analogjs/analog/issues/833)) ([3b99b87](https://github.com/analogjs/analog/commit/3b99b87354144c1d95f3ed30ff1c463980e09c3c))

## [0.2.30-rc.1](https://github.com/analogjs/analog/compare/0.2.30-rc.0...0.2.30-rc.1) (2024-01-15)

### Bug Fixes

- **vite-plugin-angular:** force jit flag in JavaScript transformer ([#854](https://github.com/analogjs/analog/issues/854)) ([bdfd229](https://github.com/analogjs/analog/commit/bdfd229a04814ed9c3caf0efa250893622d1ecc8))

## [0.2.30-rc.0](https://github.com/analogjs/analog/compare/0.2.30-beta.7...0.2.30-rc.0) (2024-01-13)

### Features

- **vite-plugin-angular:** queries work and outputs are now in metadata ([#852](https://github.com/analogjs/analog/issues/852)) ([d081c79](https://github.com/analogjs/analog/commit/d081c7927008ea18fef9fa83f8b3e6caaf52cc2c))

## [0.2.30-beta.7](https://github.com/analogjs/analog/compare/0.2.30-beta.6...0.2.30-beta.7) (2024-01-12)

### Bug Fixes

- **platform:** add SSR support for rxfire packages ([#851](https://github.com/analogjs/analog/issues/851)) ([7a96faa](https://github.com/analogjs/analog/commit/7a96faa2ad96255adf7414f4f3058d1abf637570))
- **vite-plugin-angular:** adjust compiled output to be more concise ([#845](https://github.com/analogjs/analog/issues/845)) ([7ac2d23](https://github.com/analogjs/analog/commit/7ac2d233ebbe739237323a26275c10a43d592c14))
- **vite-plugin-angular:** improve support for Angular snapshot detection ([#850](https://github.com/analogjs/analog/issues/850)) ([94a6ea7](https://github.com/analogjs/analog/commit/94a6ea7696ccc9916a4883746caf483c8888d38b))

### Features

- **vite-plugin-angular:** support inputs and outputs for .ng format ([#848](https://github.com/analogjs/analog/issues/848)) ([a6468db](https://github.com/analogjs/analog/commit/a6468db7c589a3380d58d653d6c8aa13e4d08061))

## [0.2.30-beta.6](https://github.com/analogjs/analog/compare/0.2.30-beta.5...0.2.30-beta.6) (2024-01-05)

### Features

- **router:** add filesystem-based routing support for .ng files ([#839](https://github.com/analogjs/analog/issues/839)) ([f0dadf0](https://github.com/analogjs/analog/commit/f0dadf0d0aadb8204a10cfa7b7e2b5250b8767bb))

## [0.2.30-beta.5](https://github.com/analogjs/analog/compare/0.2.30-beta.4...0.2.30-beta.5) (2024-01-05)

### Features

- **vite-plugin-angular:** expose compileNgFile as public API ([#837](https://github.com/analogjs/analog/issues/837)) ([3bf3384](https://github.com/analogjs/analog/commit/3bf338466afde3d2c36086a4389b4815e53dd95c))
- **vite-plugin-angular:** support let with getters ([#838](https://github.com/analogjs/analog/issues/838)) ([24d9a86](https://github.com/analogjs/analog/commit/24d9a86501b3bc62d6a1873c350f492842f45ccd))

## [0.2.30-beta.4](https://github.com/analogjs/analog/compare/0.2.30-beta.3...0.2.30-beta.4) (2024-01-03)

### Bug Fixes

- **vite-plugin-angular:** add support for destructuring in .ng files ([#834](https://github.com/analogjs/analog/issues/834)) ([8e7f18f](https://github.com/analogjs/analog/commit/8e7f18f7649f5a59cbb5904ddbb9a953de342600))

## [0.2.30-beta.3](https://github.com/analogjs/analog/compare/0.2.30-beta.2...0.2.30-beta.3) (2024-01-03)

### Bug Fixes

- **vite-plugin-angular:** remove Pipe support and add `exposes` ([#826](https://github.com/analogjs/analog/issues/826)) ([c750116](https://github.com/analogjs/analog/commit/c7501167764b1bad895b028822e5740d7b8ed5e3))

## [0.2.30-beta.2](https://github.com/analogjs/analog/compare/0.2.30-beta.1...0.2.30-beta.2) (2024-01-02)

## [0.2.30-beta.1](https://github.com/analogjs/analog/compare/0.2.30-beta.0...0.2.30-beta.1) (2024-01-02)

### Bug Fixes

- **vite-plugin-angular:** add ts-morph as devDependency ([2870b9c](https://github.com/analogjs/analog/commit/2870b9c49eaf85b1400d489cf6eb89dd2b1082cd))

## [0.2.30-beta.0](https://github.com/analogjs/analog/compare/1.0.0-beta.2...0.2.30-beta.0) (2024-01-02)

### Features

- **vite-plugin-angular:** introduce experimental support for .ng format ([#823](https://github.com/analogjs/analog/issues/823)) ([f12beeb](https://github.com/analogjs/analog/commit/f12beeb2ecc8ab8dc7377981555fa13e8c62f14b))

# [1.0.0-beta.2](https://github.com/analogjs/analog/compare/0.2.29...1.0.0-beta.2) (2023-12-30)

### Features

- **trpc:** allow install of superjson version 2.2.1 and newer ([#793](https://github.com/analogjs/analog/issues/793)) ([4dffaf3](https://github.com/analogjs/analog/commit/4dffaf37657c0d04eedd16ec3b7262b78ace52c6))

# [1.0.0-beta.1](https://github.com/analogjs/analog/compare/1.0.0-beta.0...1.0.0-beta.1) (2023-12-12)

### Bug Fixes

- **create-analog:** set app root for Vite/ESM support ([32ab9ce](https://github.com/analogjs/analog/commit/32ab9cecc6dc0d28e166edbc9a27a9071ba22069))
- **vite-plugin-nitro:** use relative paths for root directory ([989fd6d](https://github.com/analogjs/analog/commit/989fd6d162d4d5a389ab543bead70e4a2188f931))

# [1.0.0-beta.0](https://github.com/analogjs/analog/compare/0.2.25...1.0.0-beta.0) (2023-12-12)

### Bug Fixes

- add release tag env variable ([379c546](https://github.com/analogjs/analog/commit/379c5466ba054fdf5fc6a9e579f3c17849004c88))
- only auto-publish [@analogjs](https://github.com/analogjs) packages ([98301dc](https://github.com/analogjs/analog/commit/98301dc08dac3f7cb46dfce3483679005ba0ed60))
- set beta tag on publish ([c1b8211](https://github.com/analogjs/analog/commit/c1b8211153d5259214a5a5f807fb892f82a28600))
- use semantic release to publish ([8410660](https://github.com/analogjs/analog/commit/841066058ad83f5ddd190221b3d832a8dddf5497))

### Features

- add npm publish job for packages ([2802c92](https://github.com/analogjs/analog/commit/2802c92cee93cfa7a076421c329383968b5f74a2))
- update app templates to 1.0.0-beta ([5a23eb0](https://github.com/analogjs/analog/commit/5a23eb08718329ef2ec90135af47beb4a2c96bb7))

## [0.2.29](https://github.com/analogjs/analog/compare/0.2.28...0.2.29) (2023-12-19)

### Bug Fixes

- **nx-plugin:** fix server tests and tsConfigPaths not being recognized ([#804](https://github.com/analogjs/analog/issues/804)) ([eda802b](https://github.com/analogjs/analog/commit/eda802b319561329800539c6176725bc15549a86))
- **trpc:** remove imports to @trpc/client/src and @trpc/server/src ([#805](https://github.com/analogjs/analog/issues/805)) ([c432e95](https://github.com/analogjs/analog/commit/c432e959c67099d728da84da5ab3f5e98915eb8b))

### Features

- **vite-plugin-nitro:** provide support for Request and Response to server side renderer ([#806](https://github.com/analogjs/analog/issues/806)) ([33b0020](https://github.com/analogjs/analog/commit/33b00202ecc1a6eb88d1d0bbf66c0ee080f7ef74))

## [0.2.28](https://github.com/analogjs/analog/compare/0.2.27...0.2.28) (2023-12-15)

### Bug Fixes

- **vite-plugin-angular:** add sourcemap fix to optimizer plugin ([4144bab](https://github.com/analogjs/analog/commit/4144bab31a265f288cc50e9944e5d1fd0348510c))

## [0.2.27](https://github.com/analogjs/analog/compare/0.2.26...0.2.27) (2023-12-15)

### Bug Fixes

- **vite-plugin-angular:** improve compatibility with sourcemaps ([#803](https://github.com/analogjs/analog/issues/803)) ([ccc959b](https://github.com/analogjs/analog/commit/ccc959b8978525af3f0bc431924e1744d2c834e3))
- **vite-plugin-angular:** support Windows path for templateUrl and styleUrl ([#799](https://github.com/analogjs/analog/issues/799)) ([c083461](https://github.com/analogjs/analog/commit/c083461dc063e693f41eda42863638556b3c19ef))

## [0.2.26](https://github.com/analogjs/analog/compare/1.0.0-beta.1...0.2.26) (2023-12-13)

### Bug Fixes

- **create-analog:** update templates to align package versions ([0d3ed35](https://github.com/analogjs/analog/commit/0d3ed358926c26e360685c41a50f7255acc88f79))

### Performance Improvements

- **vite-plugin-angular:** only filter to Angular CDK packages for ESM transform ([#796](https://github.com/analogjs/analog/issues/796)) ([d5256a8](https://github.com/analogjs/analog/commit/d5256a83c0aac7009e13ad0b3801e50b26a960ed))

# [1.0.0-beta.1](https://github.com/analogjs/analog/compare/1.0.0-beta.0...1.0.0-beta.1) (2023-12-12)

### Bug Fixes

- **create-analog:** set app root for Vite/ESM support ([32ab9ce](https://github.com/analogjs/analog/commit/32ab9cecc6dc0d28e166edbc9a27a9071ba22069))
- **vite-plugin-nitro:** use relative paths for root directory ([989fd6d](https://github.com/analogjs/analog/commit/989fd6d162d4d5a389ab543bead70e4a2188f931))

# [1.0.0-beta.0](https://github.com/analogjs/analog/compare/0.2.25...1.0.0-beta.0) (2023-12-12)

### Bug Fixes

- add release tag env variable ([379c546](https://github.com/analogjs/analog/commit/379c5466ba054fdf5fc6a9e579f3c17849004c88))
- only auto-publish [@analogjs](https://github.com/analogjs) packages ([98301dc](https://github.com/analogjs/analog/commit/98301dc08dac3f7cb46dfce3483679005ba0ed60))
- set beta tag on publish ([c1b8211](https://github.com/analogjs/analog/commit/c1b8211153d5259214a5a5f807fb892f82a28600))
- use semantic release to publish ([8410660](https://github.com/analogjs/analog/commit/841066058ad83f5ddd190221b3d832a8dddf5497))

### Features

- add npm publish job for packages ([2802c92](https://github.com/analogjs/analog/commit/2802c92cee93cfa7a076421c329383968b5f74a2))
- update app templates to 1.0.0-beta ([5a23eb0](https://github.com/analogjs/analog/commit/5a23eb08718329ef2ec90135af47beb4a2c96bb7))

## [0.2.25](https://github.com/analogjs/analog/compare/0.2.24...0.2.25) (2023-12-12)

### Bug Fixes

- add default reporters to vitest configuration ([#791](https://github.com/analogjs/analog/issues/791)) ([bdc216c](https://github.com/analogjs/analog/commit/bdc216c51353d32304a59f83591aba63636949ab))

## [0.2.24](https://github.com/analogjs/analog/compare/0.2.23...0.2.24) (2023-12-08)

### Bug Fixes

- **create-analog:** add npmrc to renamed files, re-enable e2e tests ([#786](https://github.com/analogjs/analog/issues/786)) ([dc9c37f](https://github.com/analogjs/analog/commit/dc9c37ffb4a18bf22e0a3304fb8a94eefdb58f80))

### Features

- **nx-plugin:** add schematic to setup Vitest for existing Angular projects ([#787](https://github.com/analogjs/analog/issues/787)) ([5deadfc](https://github.com/analogjs/analog/commit/5deadfcf23d26d97bf6a4be94d8fedfe5b397e2a))

## [0.2.23](https://github.com/analogjs/analog/compare/0.2.22...0.2.23) (2023-12-07)

### Bug Fixes

- **nx-plugin:** remove extra class in Tailwind/trpc example ([#772](https://github.com/analogjs/analog/issues/772)) ([b5ee6d5](https://github.com/analogjs/analog/commit/b5ee6d56489e569e6a2720507fcf677cde6dce5a))

### Features

- **create-analog:** update Vitest to 1.0.x, update angular-v17 template app ([#782](https://github.com/analogjs/analog/issues/782)) ([c80d05f](https://github.com/analogjs/analog/commit/c80d05fed6f42b1fba1eb741f09f50abe1141889))
- **vite-plugin-angular:** add support for styleUrl in component decorator ([#784](https://github.com/analogjs/analog/issues/784)) ([4ae30a9](https://github.com/analogjs/analog/commit/4ae30a9fb96196dfb7b0999c8ac40524ead83fac))

## [0.2.22](https://github.com/analogjs/analog/compare/0.2.21...0.2.22) (2023-11-22)

### Bug Fixes

- **create-analog:** add blog files to cli template ([7b33473](https://github.com/analogjs/analog/commit/7b33473f4fec88c5979f441343d02b7bd12d9958))
- **platform:** add missing `index` option for the platform plugin ([#765](https://github.com/analogjs/analog/issues/765)) ([9bd6609](https://github.com/analogjs/analog/commit/9bd6609e29ae26c44e0d8f46828fdb9f43b3237a))
- **vite-plugin-angular:** add Vitest plugin to transform async/await in Angular packages ([#760](https://github.com/analogjs/analog/issues/760)) ([8024c49](https://github.com/analogjs/analog/commit/8024c49cdb22e6e9f261f509cec86201581b14b8))

### Features

- **vite-plugin-nitro:** add `workspaceRoot` option to override `process.cwd` ([#764](https://github.com/analogjs/analog/issues/764)) ([90cac1c](https://github.com/analogjs/analog/commit/90cac1c84cc39fb7f28821529b8133f63016d9cc))

## [0.2.21](https://github.com/analogjs/analog/compare/0.2.20...0.2.21) (2023-11-20)

### Bug Fixes

- **nx-plugin:** add angular-v17 template files ([#758](https://github.com/analogjs/analog/issues/758)) ([a0668d2](https://github.com/analogjs/analog/commit/a0668d29b4b2deb5c62851d0a79f4ab15ddece45))

### Features

- **create-analog:** add blog template to cli ([#761](https://github.com/analogjs/analog/issues/761)) ([f2c42df](https://github.com/analogjs/analog/commit/f2c42dff408e4ad5613dbc3ba49e40dfc79b5c71))
- upgrade to Vite 5 and update template apps to Vite 5 ([#759](https://github.com/analogjs/analog/issues/759)) ([fa982dd](https://github.com/analogjs/analog/commit/fa982dd6987e7677562dff5e5a101e7502eeedf7))

## [0.2.20](https://github.com/analogjs/analog/compare/0.2.19...0.2.20) (2023-11-15)

### Bug Fixes

- **nx-plugin:** add @angular/platform-server/init to main.server template files ([#747](https://github.com/analogjs/analog/issues/747)) ([f45a4df](https://github.com/analogjs/analog/commit/f45a4df3fa71cf1df9737a323b16762602e6ccdc))

## [0.2.19](https://github.com/analogjs/analog/compare/0.2.18...0.2.19) (2023-11-08)

### Bug Fixes

- **create-analog:** add v17 pre-release to package.json files ([ba354b9](https://github.com/analogjs/analog/commit/ba354b94f6d5dbe9a7e51c01467e7de08bf2ce18))
- **vite-plugin-nitro:** update plugin name, pass options to dev server ([#745](https://github.com/analogjs/analog/issues/745)) ([f45bb80](https://github.com/analogjs/analog/commit/f45bb8067a365695f516a1e09a0596aab2648de5))

### Features

- updated to new logo ([#744](https://github.com/analogjs/analog/issues/744)) ([45666bc](https://github.com/analogjs/analog/commit/45666bc9bc0d66dcc54e8ce5f6a78d439bb9051d))

## [0.2.18](https://github.com/analogjs/analog/compare/0.2.16...0.2.18) (2023-10-31)

### Bug Fixes

- **content:** add check for defined Prism ([#739](https://github.com/analogjs/analog/issues/739)) ([475e114](https://github.com/analogjs/analog/commit/475e114256c81ae6b190ec15d6a787d06cf5ac6f))

## [0.2.16](https://github.com/analogjs/analog/compare/0.2.15...0.2.16) (2023-10-30)

### Bug Fixes

- **create-analog:** pin @nx/vite version to 16.8.1 for Angular CLI v16 template ([#735](https://github.com/analogjs/analog/issues/735)) ([304926b](https://github.com/analogjs/analog/commit/304926bf63842c82ba50d251066a921503d9d3ff))
- **vite-plugin-nitro:** add zone.js import for cloudflare, config overrides ([#734](https://github.com/analogjs/analog/issues/734)) ([9e55b56](https://github.com/analogjs/analog/commit/9e55b56785ed8016072b9953cd2409a30e049704))

### Features

- **content:** add prism angular @-syntax support ([#733](https://github.com/analogjs/analog/issues/733)) ([0897970](https://github.com/analogjs/analog/commit/0897970b69a38282312fd124e207e12aff65d352))
- **create-analog:** add template for Angular v17 pre-release ([#736](https://github.com/analogjs/analog/issues/736)) ([3173f73](https://github.com/analogjs/analog/commit/3173f73eb6a636298fa803a97f14d0ba591bba96))

## [0.2.15](https://github.com/analogjs/analog/compare/0.2.14...0.2.15) (2023-10-24)

### Bug Fixes

- **vite-plugin-nitro:** add `Content-Type` header for responses ([#712](https://github.com/analogjs/analog/issues/712)). ([#717](https://github.com/analogjs/analog/issues/717)) ([3621b0b](https://github.com/analogjs/analog/commit/3621b0b3681cf0eebf96142c8535b3e7e60ca9af))

### Features

- **platform:** add Vite dev-server/build and Vitest executors ([#719](https://github.com/analogjs/analog/issues/719)) ([ff168ff](https://github.com/analogjs/analog/commit/ff168ff64c924316b4ddf451835338e5864317a6))

## [0.2.14](https://github.com/analogjs/analog/compare/0.2.13...0.2.14) (2023-10-23)

### Bug Fixes

- add conditional import for Angular v17 ([99f0aa3](https://github.com/analogjs/analog/commit/99f0aa332a0ced648e5d397f4db5bfde22bf636a))

## [0.2.13](https://github.com/analogjs/analog/compare/0.2.12...0.2.13) (2023-10-23)

### Bug Fixes

- **nx-plugin:** use nx namespace for any nx version above version 16 ([#709](https://github.com/analogjs/analog/issues/709)) ([2b3f287](https://github.com/analogjs/analog/commit/2b3f287991a5544765f0ca063d58df2cd7828ff6))
- **trpc:** adding host and port env variables to nitro dev process & … ([#695](https://github.com/analogjs/analog/issues/695)) ([bd013fe](https://github.com/analogjs/analog/commit/bd013feeb7edc73ef6b9dd2d7c61d863be35eecb))

### Features

- update build and add support for Nx 17 to app generator and preset ([#715](https://github.com/analogjs/analog/issues/715)) ([5af632b](https://github.com/analogjs/analog/commit/5af632b6ea4ca6c6163b57791f31a4200b7aeecf))
- upgrade packages to Angular v17 RC ([#704](https://github.com/analogjs/analog/issues/704)) ([5f6bbe6](https://github.com/analogjs/analog/commit/5f6bbe6870e5e6afa2522b11f798c5b6c7c0e0d3))

## [0.2.12](https://github.com/analogjs/analog/compare/0.2.11...0.2.12) (2023-10-10)

### Bug Fixes

- **astro-angular:** warn about shiki in mdx astro integration and override with prism ([#691](https://github.com/analogjs/analog/issues/691)) ([10ed7e5](https://github.com/analogjs/analog/commit/10ed7e5e45a3f30fdba16e546cabfee78356a9fc))
- **create-analog:** pin Nx packages to 16.8.1 ([#689](https://github.com/analogjs/analog/issues/689)) ([2a33363](https://github.com/analogjs/analog/commit/2a333630edfb6c702515b49799a5f04d08cd594b))

## [0.2.11](https://github.com/analogjs/analog/compare/0.2.10...0.2.11) (2023-10-02)

### Features

- **vite-plugin-angular:** add snapshot testing support for vitest ([#678](https://github.com/analogjs/analog/issues/678)) ([54166d7](https://github.com/analogjs/analog/commit/54166d7deec9df43245d9906a5430adcbd13fcb5))

## [0.2.10](https://github.com/analogjs/analog/compare/0.2.9...0.2.10) (2023-09-27)

### Bug Fixes

- **create-analog:** fix templates included with create-analog ([299d907](https://github.com/analogjs/analog/commit/299d907d566cdde357eefa8c44f596ac4fd64b66))
- **vite-plugin-nitro:** update import detection for zone.js in node ([#674](https://github.com/analogjs/analog/issues/674)) ([4ae6dd8](https://github.com/analogjs/analog/commit/4ae6dd8354997ff1bda036242dc4fce695a68470))

## [0.2.9](https://github.com/analogjs/analog/compare/0.2.8...0.2.9) (2023-09-25)

## [0.2.8](https://github.com/analogjs/analog/compare/0.2.7...0.2.8) (2023-09-25)

### Features

- **content:** `ContentRenderer` is able to return a TOC ([#659](https://github.com/analogjs/analog/issues/659)) ([55ee2e1](https://github.com/analogjs/analog/commit/55ee2e1e25c8ec1fa852f262a1281b8b01977c3e))

## [0.2.7](https://github.com/analogjs/analog/compare/0.2.6...0.2.7) (2023-09-21)

### Bug Fixes

- **vite-plugin-nitro:** enable prerendering of root index.html ([#663](https://github.com/analogjs/analog/issues/663)) ([c231f56](https://github.com/analogjs/analog/commit/c231f5696958c282f11b18c063bfe7d0d295da91))

## [0.2.6](https://github.com/analogjs/analog/compare/0.2.5...0.2.6) (2023-09-21)

## [0.2.5](https://github.com/analogjs/analog/compare/0.2.4...0.2.5) (2023-09-19)

### Bug Fixes

- **platform:** remove global define, update platform-server replacements ([#661](https://github.com/analogjs/analog/issues/661)) ([e9a14df](https://github.com/analogjs/analog/commit/e9a14dfeb3bc26419cc20924024638484e616631))

## [0.2.4](https://github.com/analogjs/analog/compare/0.2.3...0.2.4) (2023-09-19)

### Bug Fixes

- **astro-angular,vite-plugin-angular:** update zone.js deep imports for compatibility ([#651](https://github.com/analogjs/analog/issues/651)) ([704e2e9](https://github.com/analogjs/analog/commit/704e2e9217ebbfc8d922331be2f22dc38450982c))

### Features

- add support for non-node/Cloudflare builds ([#638](https://github.com/analogjs/analog/issues/638)) ([0ee7965](https://github.com/analogjs/analog/commit/0ee7965ee7409879b2031a57af7553af738db32c))

## [0.2.3](https://github.com/analogjs/analog/compare/0.2.2...0.2.3) (2023-09-14)

### Bug Fixes

- **trpc:** avoid hard coding of host/port by using $fetch/fetch when … ([#639](https://github.com/analogjs/analog/issues/639)) ([a30ac8a](https://github.com/analogjs/analog/commit/a30ac8a9cd44b11e538ddc3502c54c35563c462c))

### Features

- **astro-angular:** implement output forwarding on client-side hydrated components ([#641](https://github.com/analogjs/analog/issues/641)) ([3e836cb](https://github.com/analogjs/analog/commit/3e836cb429692f8cb59db4d7a3cac4e8b14c91d2))

## [0.2.2](https://github.com/analogjs/analog/compare/0.2.1...0.2.2) (2023-09-04)

### Features

- **content:** support prismjs diff highlight ([#624](https://github.com/analogjs/analog/issues/624)) ([f2c8805](https://github.com/analogjs/analog/commit/f2c8805075ccad221cc1f18dbbdd9cd98b4e053c))

## [0.2.1](https://github.com/analogjs/analog/compare/0.2.0...0.2.1) (2023-08-28)

### Bug Fixes

- **nx-plugin:** normalize outputs for standalone Nx projects ([#617](https://github.com/analogjs/analog/issues/617)) ([1c045fd](https://github.com/analogjs/analog/commit/1c045fd7f60ff52e6dfdb5a8014d89c6ccec01af))
- **vite-plugin-nitro:** add config root fallback paths and update renderer paths ([#618](https://github.com/analogjs/analog/issues/618)) ([d07a566](https://github.com/analogjs/analog/commit/d07a5662ec1969642d29f0e05e11d8edd0b91291))

### Features

- **vite-plugin-nitro:** add server event to load function and types ([#614](https://github.com/analogjs/analog/issues/614)) ([b69987a](https://github.com/analogjs/analog/commit/b69987a5b4f3cd9cadba3dfbf267a2f2fff8752d))

# [0.2.0](https://github.com/analogjs/analog/compare/0.2.0-beta.0...0.2.0) (2023-08-21)

### Bug Fixes

- add common Angular libraries for ssr transform ([#475](https://github.com/analogjs/analog/issues/475)) ([4ef3872](https://github.com/analogjs/analog/commit/4ef38721cba67fed4911dae43e389f6282d9fea2))
- add mermaid dependency to new projects ([#570](https://github.com/analogjs/analog/issues/570)) ([525c6c9](https://github.com/analogjs/analog/commit/525c6c913679b0d5290d71279c63748ed433a793))
- add transform filter to vite plugin ([#516](https://github.com/analogjs/analog/issues/516)) ([9b0b211](https://github.com/analogjs/analog/commit/9b0b2114ffcaa1e235197d07d8af711f6681f55d))
- **astro-angular:** fix sourcemaps for build ([#462](https://github.com/analogjs/analog/issues/462)) ([b9c7873](https://github.com/analogjs/analog/commit/b9c7873dc1881d04ae8256a3bb8f2d8b2faa5166))
- **content:** add async flag to marked highlight config ([#509](https://github.com/analogjs/analog/issues/509)) ([dc50600](https://github.com/analogjs/analog/commit/dc506001d96488b7aac6966c1e3b066e86ddeab4))
- **content:** do not run change detection when loading mermaid ([#562](https://github.com/analogjs/analog/issues/562)) ([0436b6f](https://github.com/analogjs/analog/commit/0436b6fe7d64d11be7bbf0dd94b6a988118c2087))
- **content:** ensure prism toolbar is loaded first, use external mermaid loader ([#564](https://github.com/analogjs/analog/issues/564)) ([9ab2884](https://github.com/analogjs/analog/commit/9ab28846c7b1756d0e3fd94d82b50ea5ab35e6b4))
- **content:** fix deprecation warnings for marked package ([#487](https://github.com/analogjs/analog/issues/487)) ([87a978b](https://github.com/analogjs/analog/commit/87a978bb06525ac4cc47efb47fed6232aeb73cf0))
- **content:** make mermaid tree shakable ([#563](https://github.com/analogjs/analog/issues/563)) ([b7cef8a](https://github.com/analogjs/analog/commit/b7cef8a1562f60121a9c6626711226071dbf47b3))
- **content:** render markdown content in resolver for markdown route ([#415](https://github.com/analogjs/analog/issues/415)) ([096b45e](https://github.com/analogjs/analog/commit/096b45e5a65269fd6a378c1ee69d7610c560b521))
- **create-analog:** add @analogjs/content dependencies to v15 template ([3c7a46f](https://github.com/analogjs/analog/commit/3c7a46f6b1f9236aacebcca3517100dd808b642f))
- **create-analog:** add skipLibCheck to template generator ([6e11a2a](https://github.com/analogjs/analog/commit/6e11a2a0d6287171f3e7a627b27fda8f65f8222a))
- **create-analog:** pin Angular v15 template to Nx v15 ([e543dba](https://github.com/analogjs/analog/commit/e543dba4bb513f569f00ef519aa9e83d139f96a5))
- **create-analog:** pin vie-plugin-angular version in Angular v15 template ([d750116](https://github.com/analogjs/analog/commit/d750116acce5dfeb7db84d9c9c578764596e4825))
- **create-analog:** restrain node 16 to `16.17`. ([#533](https://github.com/analogjs/analog/issues/533)) ([cd099ad](https://github.com/analogjs/analog/commit/cd099ad059bc0fcdbcee498bd4da3a4f438075e5))
- **create-analog:** update Vitest for Nx 16.x ([7b39c21](https://github.com/analogjs/analog/commit/7b39c21a2a36e96f2c73821cf066d8bf51983142))
- **nx-plugin:** add counter code to welcome component, update templates ([#466](https://github.com/analogjs/analog/issues/466)) ([5a27202](https://github.com/analogjs/analog/commit/5a27202c9f942c9b2aa0007b1ef4edb773e7b4c6))
- **nx-plugin:** add linter dependency for nx app generator, preset ([#568](https://github.com/analogjs/analog/issues/568)) ([f3b8028](https://github.com/analogjs/analog/commit/f3b8028e186f3269a69d7cbf9dae84976fd0b926))
- **nx-plugin:** add missing properties to preset generator schema.json ([#387](https://github.com/analogjs/analog/issues/387)) ([72bee17](https://github.com/analogjs/analog/commit/72bee17c28c502477903ed14300c5d26907f8369))
- **nx-plugin:** cleanup styles, minor naming inconsistency, add missing await ([#549](https://github.com/analogjs/analog/issues/549)) ([a58cdd6](https://github.com/analogjs/analog/commit/a58cdd6eaa5df50648351251fa520d95646c6ada))
- **nx-plugin:** fixing linting in nx project ([#539](https://github.com/analogjs/analog/issues/539)) ([dfda110](https://github.com/analogjs/analog/commit/dfda1104047936e3fffd576ca8b41c9b12dc8cc3))
- **nx-plugin:** hide preset generator from nx console ([#542](https://github.com/analogjs/analog/issues/542)) ([77f52d5](https://github.com/analogjs/analog/commit/77f52d5c77dbadc1b78b662cf62243685cf051cf))
- **nx-plugin:** make nx plugin templates compatible with rxjs trpc client ([#430](https://github.com/analogjs/analog/issues/430)) ([5748077](https://github.com/analogjs/analog/commit/5748077206b06b068be9ebdfe0de29b22f346169))
- **nx-plugin:** remove @nx/angular import from preset ([0d60a89](https://github.com/analogjs/analog/commit/0d60a89e957b37561016122b72877a5f78037d9e))
- **nx-plugin:** remove dependency of nx-plugin to linter ([#572](https://github.com/analogjs/analog/issues/572)) ([43f30e8](https://github.com/analogjs/analog/commit/43f30e8b911b9a5e27c43dd489578ef05e47e512))
- only assign ngDevMode during build ([#373](https://github.com/analogjs/analog/issues/373)) ([b89a47a](https://github.com/analogjs/analog/commit/b89a47a1a10d1c3814afb36c266877b6bfcba197))
- **platform:** cache content attributes if they have not changed ([#561](https://github.com/analogjs/analog/issues/561)) ([e4387f2](https://github.com/analogjs/analog/commit/e4387f24d8069dc1464e2fca0d349d9738d79ee3))
- **platform:** display error overlay in SSR mode ([#375](https://github.com/analogjs/analog/issues/375)) ([3af5ab3](https://github.com/analogjs/analog/commit/3af5ab35af994e354a3053f50ef63a01eb5c9e09))
- **platform:** include Angular libs for optimization, only clear page endpoints on build ([df9dc60](https://github.com/analogjs/analog/commit/df9dc600bc864926005ff3ce11298181f6a660c3))
- **platform:** make route invalidation checks more flexible ([#338](https://github.com/analogjs/analog/issues/338)) ([e7bc83f](https://github.com/analogjs/analog/commit/e7bc83ff08d2a28fe959d66f47d4cd605e0ce238))
- **platform:** update versions for Nx generators ([#339](https://github.com/analogjs/analog/issues/339)) ([534cc76](https://github.com/analogjs/analog/commit/534cc76c3900c5e808e11fc1ca39f41a517c963c))
- **router:** add support for server-side data fetching with catch-all routes ([#602](https://github.com/analogjs/analog/issues/602)) ([dd8922f](https://github.com/analogjs/analog/commit/dd8922f73ff91f96e12e470eaa78852b6cd0d16b))
- **router:** allow dynamic routes in the root route array ([#381](https://github.com/analogjs/analog/issues/381)) ([c5ef38e](https://github.com/analogjs/analog/commit/c5ef38e099ad81add2eac6aa0743a17338640bc0))
- **router:** do not run unnecessary change detections cycles when markdown modules are loaded ([#557](https://github.com/analogjs/analog/issues/557)) ([7646549](https://github.com/analogjs/analog/commit/764654900d248ac12e54a5907cb317626944cb7e))
- **router:** remove assertInInjectionContext check for v15 compatibility ([#461](https://github.com/analogjs/analog/issues/461)) ([27a52e1](https://github.com/analogjs/analog/commit/27a52e1e9f8efd37cddbc968fc2143fad5f52d13))
- **trpc:** allow to pass custom headers to trpc client ([#441](https://github.com/analogjs/analog/issues/441)) ([a2b7eae](https://github.com/analogjs/analog/commit/a2b7eae250dd9a3947a54c2c59d4efe810d453a1))
- **trpc:** cache-state turns to inactive once app is stable ([#522](https://github.com/analogjs/analog/issues/522)) ([ac2226a](https://github.com/analogjs/analog/commit/ac2226a189681b450b5ea31131d92d8a9abf3d58))
- **trpc:** remove hard coded superjson transformer in favor of trpc client options & add e2e tests ([#378](https://github.com/analogjs/analog/issues/378)) ([6ee5a75](https://github.com/analogjs/analog/commit/6ee5a7545c4b7ed18772a9be0a6afeb435bc054e))
- **vite-plugin-angular:** add compatibility support for Angular v16.2+ ([#600](https://github.com/analogjs/analog/issues/600)) ([b82e9fe](https://github.com/analogjs/analog/commit/b82e9fe9b190368f99da224bc9fe3d2e5ae8ebde))
- **vite-plugin-angular:** add fallback for config root ([02463ad](https://github.com/analogjs/analog/commit/02463ad2c665e01297aee49732d1777512c37de1))
- **vite-plugin-angular:** add import fixes and support for Angular v16.1 ([#458](https://github.com/analogjs/analog/issues/458)) ([613fd5f](https://github.com/analogjs/analog/commit/613fd5facf94ed6b6bc2f660a86882dc6811749c))
- **vite-plugin-angular:** apply babel transformations for safari 15 s… ([#427](https://github.com/analogjs/analog/issues/427)) ([8ddb9ad](https://github.com/analogjs/analog/commit/8ddb9ad0976a21340ae81786064b0a016201cd84))
- **vite-plugin-angular:** cache already resolved style and template URLs ([#566](https://github.com/analogjs/analog/issues/566)) ([b5b6d69](https://github.com/analogjs/analog/commit/b5b6d69ca76ace1f1e6454ef9deb0ddb0ed43c78))
- **vite-plugin-angular:** cache style URLs by matched `styleUrls` expression ([#571](https://github.com/analogjs/analog/issues/571)) ([ce348f6](https://github.com/analogjs/analog/commit/ce348f61450d971f8d192931990b5ec6bf88de77))
- **vite-plugin-angular:** check whether external template/stylesheet is already watched ([#569](https://github.com/analogjs/analog/issues/569)) ([3313a7b](https://github.com/analogjs/analog/commit/3313a7baa0ad055ddaa11719bd7247a5260235c3))
- **vite-plugin-angular:** correctly inline external styles/templates in JIT mode ([#389](https://github.com/analogjs/analog/issues/389)) ([ce5ddcc](https://github.com/analogjs/analog/commit/ce5ddcc666793e1b010723360268f8326217a33a))
- **vite-plugin-angular:** do not execute hot module update if host is not set ([#558](https://github.com/analogjs/analog/issues/558)) ([2daa5b9](https://github.com/analogjs/analog/commit/2daa5b9798ef5a0b933fe9916bc275d68fde585e))
- **vite-plugin-angular:** remove caching of watched component templates ([#587](https://github.com/analogjs/analog/issues/587)) ([fcc7aa4](https://github.com/analogjs/analog/commit/fcc7aa4479b3caae6c06bbc29d18f5ba34271969))
- **vite-plugin-angular:** use raw loader to handle external templates in jit mode ([#607](https://github.com/analogjs/analog/issues/607)) ([9288570](https://github.com/analogjs/analog/commit/928857097d130524e3afbf2b1048ca4403e6692a))
- **vite-plugin-nitro:** add check for exported load function for page endpoints ([#596](https://github.com/analogjs/analog/issues/596)) ([d903fd4](https://github.com/analogjs/analog/commit/d903fd4a82b1f2932de6b91b448da4fddabc9c0f))
- **vite-plugin-nitro:** normalize page handler path for Windows ([#591](https://github.com/analogjs/analog/issues/591)) ([#603](https://github.com/analogjs/analog/issues/603)) ([a265229](https://github.com/analogjs/analog/commit/a26522966b6227d32b5c42d4b9b650bca9d48c84))
- **vite-plugin-nitro:** pass public output path to sitemap builder ([#601](https://github.com/analogjs/analog/issues/601)) ([94e7568](https://github.com/analogjs/analog/commit/94e75682436f687dfcb70d6d878e1b664eb63656))
- **vite-plugin-nitro:** use built-in $fetch for GET API requests ([b127964](https://github.com/analogjs/analog/commit/b127964444ecaedd7e9fc522366e6f023a80cdbb))
- **vite-plugin-nitro:** use proxy to relay requests without api prefix ([#404](https://github.com/analogjs/analog/issues/404)) ([0d74281](https://github.com/analogjs/analog/commit/0d742813e7749ccb164ca9886e31094a76cb134c))

### Features

- add default prerender route ([#365](https://github.com/analogjs/analog/issues/365)) ([3ded798](https://github.com/analogjs/analog/commit/3ded798886f7f6a4f388977a9ca25c7a8939474d))
- add filterFn argument to the injectContentFiles function ([#348](https://github.com/analogjs/analog/issues/348)) ([018b70d](https://github.com/analogjs/analog/commit/018b70dd485eb10e64780b8295e2ea2449072eec)), closes [#347](https://github.com/analogjs/analog/issues/347)
- add initial support to pages for server-side data fetching ([#446](https://github.com/analogjs/analog/issues/446)) ([9d1b0f8](https://github.com/analogjs/analog/commit/9d1b0f8cd596bf871be7494242f136d6e72bc4db))
- add ng update support ([#380](https://github.com/analogjs/analog/issues/380)) ([98ed521](https://github.com/analogjs/analog/commit/98ed5214406779dbff25a44af89c70c8646547ae))
- add trpc client and trpc-app as example ([#371](https://github.com/analogjs/analog/issues/371)) ([9b3382c](https://github.com/analogjs/analog/commit/9b3382cbc8d9ffa7c3e8dbd181314fa6ec0e44df))
- **astro-angular:** add support for render and client component providers ([#376](https://github.com/analogjs/analog/issues/376)) ([bbfcb40](https://github.com/analogjs/analog/commit/bbfcb40ef10bd8901823f120c94e4881fcc46c69))
- **content:** add customFilename param to injectContent ([#597](https://github.com/analogjs/analog/issues/597)) ([4f3dd68](https://github.com/analogjs/analog/commit/4f3dd68b9854d496d3044cc834561754d4adc631))
- **content:** add support for mermaid in markdown ([#555](https://github.com/analogjs/analog/issues/555)) ([28f2c20](https://github.com/analogjs/analog/commit/28f2c209da3f4cdd7f9db9b173417e1e82561a2e))
- **content:** add support for using slug from markdown frontmatter ([#496](https://github.com/analogjs/analog/issues/496)) ([a1de310](https://github.com/analogjs/analog/commit/a1de310776cee0fb2923d9e245b0bcbf374cbf68))
- handle default build/output/test config paths internally ([#425](https://github.com/analogjs/analog/issues/425)) ([1aeaaed](https://github.com/analogjs/analog/commit/1aeaaed25393c527e635c8661879788f43f881ea))
- make nx plugin work without angular preset and add tailwind option ([#370](https://github.com/analogjs/analog/issues/370)) ([c8ee37c](https://github.com/analogjs/analog/commit/c8ee37c05c1d277b05906fbebdeac5ddfeba0840))
- move nitro integration into separate vite plugin package ([#341](https://github.com/analogjs/analog/issues/341)) ([aeea815](https://github.com/analogjs/analog/commit/aeea815c510776a98c38527d5eb19fa95f9b9564)), closes [#318](https://github.com/analogjs/analog/issues/318)
- **nx-plugin:** fix angular 15.x and 16.x install support ([#481](https://github.com/analogjs/analog/issues/481)) ([acbdf14](https://github.com/analogjs/analog/commit/acbdf142cd69b1ce20e229f422c38660a3780b25))
- **nx-plugin:** initial commit page generator/schematic ([#577](https://github.com/analogjs/analog/issues/577)) ([4a2de22](https://github.com/analogjs/analog/commit/4a2de226550ab8e49ab0357eb4d40d2a66781ab9))
- **platform:** improve nx plugin and add tRPC support ([#382](https://github.com/analogjs/analog/issues/382)) ([5a25787](https://github.com/analogjs/analog/commit/5a25787c6d7fc2480e171cde3c193f565ccafbb4))
- **router:** overhaul route discovery engine ([#444](https://github.com/analogjs/analog/issues/444)) ([d99869c](https://github.com/analogjs/analog/commit/d99869c77c5b043351aa9a2c68de1b81849bf556)), closes [#237](https://github.com/analogjs/analog/issues/237) [#273](https://github.com/analogjs/analog/issues/273)
- **trpc:** add rxjs observable compatible trpc client ([#385](https://github.com/analogjs/analog/issues/385)) ([1ba886a](https://github.com/analogjs/analog/commit/1ba886ab04d0faddfb7899195b9f365599ed0d58)), closes [#379](https://github.com/analogjs/analog/issues/379)
- **trpc:** make CreateTRPCProxyClient publicly available ([#453](https://github.com/analogjs/analog/issues/453)) ([8a432a9](https://github.com/analogjs/analog/commit/8a432a9dd1c5cdd5496a9f9d7543b496fd0daec5))
- **trpc:** use consistent naming for Trpc exports and use in Nx plugin ([#454](https://github.com/analogjs/analog/issues/454)) ([6ea71fb](https://github.com/analogjs/analog/commit/6ea71fb64549c63f025eae79ad9f4bcb86bfb800))
- update template app dependencies to Angular v16.1.x, Nx 16.4.x ([#479](https://github.com/analogjs/analog/issues/479)) ([12e501c](https://github.com/analogjs/analog/commit/12e501c6160a5aa3d98ee7c83d88634c36525a3c))
- **vite-plugin-angular:** add support for JIT mode for testing ([#374](https://github.com/analogjs/analog/issues/374)) ([07af493](https://github.com/analogjs/analog/commit/07af4930563d9cf8f37a43bd87e01fee96867508))
- **vite-plugin-nitro:** add BUILD_PRESET as a deployment preset alias ([#402](https://github.com/analogjs/analog/issues/402)) ([ab800bc](https://github.com/analogjs/analog/commit/ab800bc7fe7df554c4cf74c737847b07474ad15f))
- **vite-plugin-nitro:** add initial support for sitemap generation ([#497](https://github.com/analogjs/analog/issues/497)) ([8485648](https://github.com/analogjs/analog/commit/84856483e5925904a4e2408bcffa0cd01e353c2f))
- **vite-plugin-nitro:** add support for running hooks during pre-rendering ([#548](https://github.com/analogjs/analog/issues/548)) ([46af10e](https://github.com/analogjs/analog/commit/46af10e5cbb6fd555c3917681fbc1b7daadc685f))
- **vite-plugin-nitro:** add support for XML content in API routes ([#518](https://github.com/analogjs/analog/issues/518)) ([56766d9](https://github.com/analogjs/analog/commit/56766d9bd1a0942f335b89e1beff1f49d8378d59))
- **vite-plugin-nitro:** adjust output paths for vercel preset ([#525](https://github.com/analogjs/analog/issues/525)) ([1ec80f0](https://github.com/analogjs/analog/commit/1ec80f038aff20204384cee44d95bb166c163adb))
- **vite-plugin-nitro:** upgrade Nitro dependency to 2.x ([#431](https://github.com/analogjs/analog/issues/431)) ([6c3f387](https://github.com/analogjs/analog/commit/6c3f3871d125c56628994c4c0a0568411fc052cb))

### Reverts

- Revert "build: add implicit dependency on nx-plugin to platform package (#443)" ([c02e797](https://github.com/analogjs/analog/commit/c02e797fbe8f0ebcdc8f375d2aadea9159023eb0)), closes [#443](https://github.com/analogjs/analog/issues/443)

# [0.2.0-beta.0](https://github.com/analogjs/analog/compare/6c9a98c27c07ca24098255ff833496976d8558a7...0.2.0-beta.0) (2023-04-13)

### Bug Fixes

- add configurations to analog-app ([23a4b6f](https://github.com/analogjs/analog/commit/23a4b6f1043e66fc278e084ec4713ac2b97f2306))
- add vite plugin as dependency on platform package ([bb21e9a](https://github.com/analogjs/analog/commit/bb21e9a9174ef9d3b6853bb831d6310cf8fe5356))
- add working StackBlitz link ([#323](https://github.com/analogjs/analog/issues/323)) ([2d77c7d](https://github.com/analogjs/analog/commit/2d77c7de737eb4b665379db1d3366118019c73e1))
- **angular-vite-plugin:** account for direct links to external styles/templates ([77e6559](https://github.com/analogjs/analog/commit/77e6559d0cafd6419fd8a8a3270ce9050bf7cc87))
- apply content plugin to serve ([02dab18](https://github.com/analogjs/analog/commit/02dab18cf086fd9a6992c2dbc76767edcb1336c4))
- **astro-angular:** check the component inputs before setting ([#81](https://github.com/analogjs/analog/issues/81)) ([c440629](https://github.com/analogjs/analog/commit/c4406294966480105af23ee08d2100e4cac4fd0f)), closes [#79](https://github.com/analogjs/analog/issues/79)
- **astro-angular:** inline sourcemaps into compiled output ([#99](https://github.com/analogjs/analog/issues/99)) ([0c73e1a](https://github.com/analogjs/analog/commit/0c73e1a8e5546e9323b4580897f716e50bd98228)), closes [#96](https://github.com/analogjs/analog/issues/96)
- **astro-angular:** update zone.js import to zone.js/node ([#189](https://github.com/analogjs/analog/issues/189)) ([84e9139](https://github.com/analogjs/analog/commit/84e91394b9d11005000335d59a23774302ce5959))
- **create-analog:** add @nrwl/angular package to support Nx 15.4.x ([#204](https://github.com/analogjs/analog/issues/204)) ([33d729f](https://github.com/analogjs/analog/commit/33d729fb5c3865996dda128012711f7ecdbe8e46))
- **create-analog:** add tsconfig references so IDE can recognise projects ([#65](https://github.com/analogjs/analog/issues/65)) ([08c7467](https://github.com/analogjs/analog/commit/08c7467402f6ecec13ec9f38a3f82b961e672a02))
- **create-analog:** exclude router for StackBlitz ([870d982](https://github.com/analogjs/analog/commit/870d982eac81d67aa714075086ed4c1a0f69df3f))
- **create-analog:** fail silent when commit cannot be created ([#63](https://github.com/analogjs/analog/issues/63)) ([4a66a0c](https://github.com/analogjs/analog/commit/4a66a0ca6b0ced998fbe0913cfb6ad1d6a7374c4))
- **create-analog:** fix initial commit and gitignore file in template app ([#84](https://github.com/analogjs/analog/issues/84)) ([c431cd8](https://github.com/analogjs/analog/commit/c431cd84751ae47c53b7cd81c05fd4c1309070b0))
- **create-analog:** move index.html to root in template app ([e595ed2](https://github.com/analogjs/analog/commit/e595ed2077f49210c934f09d17184abaeeb76310))
- **create-analog:** pin @nrwl/vite package to 15.3.x ([#187](https://github.com/analogjs/analog/issues/187)) ([443038c](https://github.com/analogjs/analog/commit/443038c080243142bd117a8067cb2ac61cf92eb7))
- **create-analog:** register router and initial client/server routes ([#152](https://github.com/analogjs/analog/issues/152)) ([11288d0](https://github.com/analogjs/analog/commit/11288d0de70df00bbbae4c3aaf5ae38b0a2e23f9))
- **create-analog:** set composite to false and include ts files in tsconfig ([#76](https://github.com/analogjs/analog/issues/76)) ([c287041](https://github.com/analogjs/analog/commit/c287041a476cd3cfd057cf8138782027449ecc6f)), closes [#75](https://github.com/analogjs/analog/issues/75)
- invalid cached routes on when routes are added/deleted ([1beda39](https://github.com/analogjs/analog/commit/1beda397f6a0408daaea25a29d61a26074634ce2)), closes [#119](https://github.com/analogjs/analog/issues/119)
- only use Nitro during serve, build ([#156](https://github.com/analogjs/analog/issues/156)) ([4b5b30a](https://github.com/analogjs/analog/commit/4b5b30a6351caad39a449a62dc0f3e0aa3dc44cd)), closes [#151](https://github.com/analogjs/analog/issues/151)
- **platform:** absolute paths must be valid file URLs on windows [#270](https://github.com/analogjs/analog/issues/270) ([#275](https://github.com/analogjs/analog/issues/275)) ([d9721f4](https://github.com/analogjs/analog/commit/d9721f4a99e8a030575b60e7b1dd29b632909df8))
- **platform:** add handling of routes array for prerendering ([#227](https://github.com/analogjs/analog/issues/227)) ([4f2afef](https://github.com/analogjs/analog/commit/4f2afef4305dc9cab4743d7cf5808c58e877888c))
- **platform:** apply Nitro options after defaults ([#179](https://github.com/analogjs/analog/issues/179)) ([015844c](https://github.com/analogjs/analog/commit/015844c0b3f20e9364b301d0dd02ee72d21dbae1))
- **platform:** convert runtime files to JS for pre-rendering ([#183](https://github.com/analogjs/analog/issues/183)) ([07e5b34](https://github.com/analogjs/analog/commit/07e5b34c1563243eb64e15bdbddc32ad15583c4d))
- **platform:** exclude @analogjs/content from being eagerly bundled ([c8202ab](https://github.com/analogjs/analog/commit/c8202aba23f6ef7a64a1265ce7c8cff8dc90a837))
- **platform:** exclude @analogjs/content from being eagerly bundled ([0a3c1c3](https://github.com/analogjs/analog/commit/0a3c1c3c023716bea90e284a355cd3f453dbd72c))
- **platform:** keep router package from being eagerly optimized ([b3d643b](https://github.com/analogjs/analog/commit/b3d643bfc0eb817694914ad05d8994ea63be77a5))
- **platform:** only apply nitro SSR options during build ([#191](https://github.com/analogjs/analog/issues/191)) ([151717c](https://github.com/analogjs/analog/commit/151717cefec8c65fc07b2cbec28cfa4340924e82))
- **platform:** only transform xhr2 to default import one time ([#297](https://github.com/analogjs/analog/issues/297)) ([4a1f2b3](https://github.com/analogjs/analog/commit/4a1f2b32846ebb5780279cfe13f0a3e5a36bd0b0))
- **platform:** optimize content package if installed ([ebc3815](https://github.com/analogjs/analog/commit/ebc38158efe5d4e7bc949eebb6fc8dc7012231a9))
- **platform:** update directory for public assets ([dfed7f0](https://github.com/analogjs/analog/commit/dfed7f079d8a03925002029bf6fa26649a59604d))
- **platform:** update path for route invalidation ([1f6b8a4](https://github.com/analogjs/analog/commit/1f6b8a42c1d1a1d1424c14e3eae088ca5d6bc515))
- **platform:** use slash in event handler for api middleware([#325](https://github.com/analogjs/analog/issues/325)) ([c8e65ea](https://github.com/analogjs/analog/commit/c8e65ea9dc8e50ffb5d8812ddc520d9e5a646f5f))
- **router:** lazy load markdown routes ([#233](https://github.com/analogjs/analog/issues/233)) ([16688e5](https://github.com/analogjs/analog/commit/16688e5e5c4dd3e98ff228819a30ee3e42a270ae)), closes [#200](https://github.com/analogjs/analog/issues/200)
- **router:** update regex to correctly parse catch-all routes ([#330](https://github.com/analogjs/analog/issues/330)) ([3c188ba](https://github.com/analogjs/analog/commit/3c188baa6f4aaebc2b7c8446d7f3002646e45403))
- **routes:** fix nested dynamic routes path ([#305](https://github.com/analogjs/analog/issues/305)) ([8abb61c](https://github.com/analogjs/analog/commit/8abb61c9104756c6ef416580dc65f8a2cfae80c6))
- simplify plugin flags ([ebd8e61](https://github.com/analogjs/analog/commit/ebd8e6192a5b363bd4f528e6b26cca82ed69f707))
- **vite-plugin-angular:** add check for undefined viteServer for build in test mode ([#279](https://github.com/analogjs/analog/issues/279)) ([301cffd](https://github.com/analogjs/analog/commit/301cffd1e211c8c650c4079345c96af6d02a5fa5))
- **vite-plugin-angular:** add condition for sass styles ([#186](https://github.com/analogjs/analog/issues/186)) ([6ec883a](https://github.com/analogjs/analog/commit/6ec883a3db2182d14777287cecf336e7076491af))
- **vite-plugin-angular:** add listeners to watch file add/deletion of files for compilation ([58d6732](https://github.com/analogjs/analog/commit/58d6732a59a654a7e9dc369c6fc4ca8710cfff1b))
- **vite-plugin-angular:** add plugin to remove inline resource imports ([#111](https://github.com/analogjs/analog/issues/111)) ([3ceb470](https://github.com/analogjs/analog/commit/3ceb470949b856ed1ca8cd5050e080a24bb1476b))
- **vite-plugin-angular:** add rxjs and rxjs/operators to dep optimizations ([#267](https://github.com/analogjs/analog/issues/267)) ([aa82373](https://github.com/analogjs/analog/commit/aa82373496cda99eb4eabffbb4c267da0c965292))
- **vite-plugin-angular:** add workspaceRoot to plugin options ([5b90fbc](https://github.com/analogjs/analog/commit/5b90fbc76cc2dc094b06ed6411f671a6bcaf9be3))
- **vite-plugin-angular:** allow build-angular v15 ([#162](https://github.com/analogjs/analog/issues/162)) ([3e56717](https://github.com/analogjs/analog/commit/3e567173ae10d5fa1a10246dbc14b40019aa1c83))
- **vite-plugin-angular:** always strip license comments from builds ([#29](https://github.com/analogjs/analog/issues/29)) ([5af9f28](https://github.com/analogjs/analog/commit/5af9f283c0cdb7a62df5805a799ef0744875f057))
- **vite-plugin-angular:** check for data query param for inlnine styles ([3c7ac2a](https://github.com/analogjs/analog/commit/3c7ac2af9180a89fb15666100f92bdc0a250207a))
- **vite-plugin-angular:** fix parsing of tsconfig option ([#135](https://github.com/analogjs/analog/issues/135)) ([a993a86](https://github.com/analogjs/analog/commit/a993a86eb68430e3ea4fc6c320b04ce2eaae19ad)), closes [#134](https://github.com/analogjs/analog/issues/134)
- **vite-plugin-angular:** fix resolution of external templates for builds ([#93](https://github.com/analogjs/analog/issues/93)) ([c99f0a0](https://github.com/analogjs/analog/commit/c99f0a00cafa5a55f1cd4669d14b065cbd92a4a4))
- **vite-plugin-angular:** mark plugin options as optional ([b4fc93a](https://github.com/analogjs/analog/commit/b4fc93ac8c5be767e39169bbabf3f3bc03c6b2f8))
- **vite-plugin-angular:** process/transform styles before Angular compilation ([#167](https://github.com/analogjs/analog/issues/167)) ([a2f3aa6](https://github.com/analogjs/analog/commit/a2f3aa6f9b34ee43f0d4b4c565cafa3b7869b9af)), closes [#142](https://github.com/analogjs/analog/issues/142)
- **vite-plugin-angular:** remove sass from resolve conditions ([a14df45](https://github.com/analogjs/analog/commit/a14df45cd03223d1a2957c1103dc1889a45e7d2d))
- **vite-plugin-angular:** remove sass from resolve conditions ([#177](https://github.com/analogjs/analog/issues/177)) ([f821d60](https://github.com/analogjs/analog/commit/f821d606895337ca2c0f6abf33b823dfcf256722))
- **vite-plugin-angular:** skip transforming inline scripts ([#98](https://github.com/analogjs/analog/issues/98)) ([d54258e](https://github.com/analogjs/analog/commit/d54258e4e91bff10ce2814487e9705b96d6c7005)), closes [#96](https://github.com/analogjs/analog/issues/96)
- **vite-plugin-angular:** support watch mode for multiple templateUrls ([#264](https://github.com/analogjs/analog/issues/264)) ([7f96057](https://github.com/analogjs/analog/commit/7f96057fdcd3d857106981ad36d5940f6c9e60ed)), closes [#257](https://github.com/analogjs/analog/issues/257)
- **vite-plugin-angular:** update plugin to ignore tsx files ([#102](https://github.com/analogjs/analog/issues/102)) ([8bf9854](https://github.com/analogjs/analog/commit/8bf98540608829046cbbe74d0b294d6dcb948201)), closes [#100](https://github.com/analogjs/analog/issues/100)
- **vite-plugin-angular:** use babel to make transform results compati… ([#231](https://github.com/analogjs/analog/issues/231)) ([c70e5dc](https://github.com/analogjs/analog/commit/c70e5dc9842503b808a10178f68823f28617fe74)), closes [#202](https://github.com/analogjs/analog/issues/202)

### Features

- add Angular Vite plugin and setup initial app ([6c9a98c](https://github.com/analogjs/analog/commit/6c9a98c27c07ca24098255ff833496976d8558a7))
- add create-analog package ([c9261a4](https://github.com/analogjs/analog/commit/c9261a4ce0f92571a62ef0b2b707165fafb3c50d))
- add SSR support for dev/build ([#182](https://github.com/analogjs/analog/issues/182)) ([965ed61](https://github.com/analogjs/analog/commit/965ed61ed59b9f77ab8699f4ea4c6d582ccbc609)), closes [#21](https://github.com/analogjs/analog/issues/21)
- add support for pages directory and .page.ts routes ([#281](https://github.com/analogjs/analog/issues/281)) ([4240cf5](https://github.com/analogjs/analog/commit/4240cf5f1df2cc7cc65f5f0398f4f959b9596689)), closes [#274](https://github.com/analogjs/analog/issues/274)
- **angular-vite-plugin:** add initial support for external styles/templates ([#9](https://github.com/analogjs/analog/issues/9)) ([e5c5da1](https://github.com/analogjs/analog/commit/e5c5da19f235b44cdedb6a59be7c46650e291533)), closes [#5](https://github.com/analogjs/analog/issues/5)
- **astro-angular:** add ability to pass vite options to integration ([#130](https://github.com/analogjs/analog/issues/130)) ([6769d1d](https://github.com/analogjs/analog/commit/6769d1dcf2ab4a9f534536343b2ee768b10cc355)), closes [#129](https://github.com/analogjs/analog/issues/129)
- **astro-angular:** add props (inputs) processing ([#67](https://github.com/analogjs/analog/issues/67)) ([2503e19](https://github.com/analogjs/analog/commit/2503e19adcd0b18f3be9f2c11ec3f1303eba8149)), closes [#60](https://github.com/analogjs/analog/issues/60)
- **astro-angular:** enabled angular prod build ([#66](https://github.com/analogjs/analog/issues/66)) ([b0235fc](https://github.com/analogjs/analog/commit/b0235fc4ad8b4a7fef9b0638f281a3236ab36178)), closes [#64](https://github.com/analogjs/analog/issues/64)
- **astro-angular:** update Astro integration with Angular v14.2 APIs ([#58](https://github.com/analogjs/analog/issues/58)) ([b385869](https://github.com/analogjs/analog/commit/b385869970daa0fcff64d93f6c9e91b75b5a2213)), closes [#24](https://github.com/analogjs/analog/issues/24)
- **astro-integration-angular:** move astro integration to analog monorepo ([#28](https://github.com/analogjs/analog/issues/28)) ([dfbd57b](https://github.com/analogjs/analog/commit/dfbd57b9cd6083e2328533f749d8de33d1be163c)), closes [#24](https://github.com/analogjs/analog/issues/24)
- change output directory from "server" to "analog" ([#300](https://github.com/analogjs/analog/issues/300)) ([2267afc](https://github.com/analogjs/analog/commit/2267afc58c2cff1fe0a44ad8d3a6153f7ab4eacc)), closes [#295](https://github.com/analogjs/analog/issues/295)
- **content:** add injectable token/service that provides list of content w/frontmatter ([#225](https://github.com/analogjs/analog/issues/225)) ([62aeb66](https://github.com/analogjs/analog/commit/62aeb6669637c9f1ac2fc0236acc3f46089257df)), closes [#222](https://github.com/analogjs/analog/issues/222)
- **content:** add slug to metadata based on filename ([#248](https://github.com/analogjs/analog/issues/248)) ([bf8581a](https://github.com/analogjs/analog/commit/bf8581ab9e7649aaa6111a7c9ae2523f0c5974cd)), closes [#247](https://github.com/analogjs/analog/issues/247)
- **content:** add support for accessing content files within nested folders ([#286](https://github.com/analogjs/analog/issues/286)) ([19acf0c](https://github.com/analogjs/analog/commit/19acf0cf6eeb3580949c14c47bcd6b4e0aede1fb)), closes [#282](https://github.com/analogjs/analog/issues/282)
- **content:** add support for front-matter in routes using markdown ([#205](https://github.com/analogjs/analog/issues/205)) ([5b4292a](https://github.com/analogjs/analog/commit/5b4292a2f0940341cc86d58c15b85b1a90b40b44)), closes [#198](https://github.com/analogjs/analog/issues/198)
- **content:** add support for lazy loading content files ([#235](https://github.com/analogjs/analog/issues/235)) ([4709629](https://github.com/analogjs/analog/commit/4709629caf6a9e5e9643d5bdd631460e949a0ff2)), closes [#234](https://github.com/analogjs/analog/issues/234)
- **content:** update injectContent function to return content object… ([#229](https://github.com/analogjs/analog/issues/229)) ([19beed1](https://github.com/analogjs/analog/commit/19beed10ea8fc7ec690c96e53b16290b53cebe0f)), closes [#228](https://github.com/analogjs/analog/issues/228)
- **content:** use angular router for internal links ([61813d0](https://github.com/analogjs/analog/commit/61813d04d98be761b29727cc6dc68a267cb22c17))
- **create-analog:** add angular 15 template ([#116](https://github.com/analogjs/analog/issues/116)) ([#158](https://github.com/analogjs/analog/issues/158)) ([df44122](https://github.com/analogjs/analog/commit/df441221cc51423d9a64f0d7cad64a8df8f0c466))
- **create-analog:** add git initialization after app creation ([aadf018](https://github.com/analogjs/analog/commit/aadf01835a0c6bfd184795a1f821baf8caec56c0))
- **create-analog:** add SSR support to v15 template app ([#190](https://github.com/analogjs/analog/issues/190)) ([08ff148](https://github.com/analogjs/analog/commit/08ff148798c033093d6e0ef6407aca8820fd26c9))
- **create-analog:** add tailwind gen to create-analog script ([#315](https://github.com/analogjs/analog/issues/315)) ([80fe21c](https://github.com/analogjs/analog/commit/80fe21cbe44451b703fce3db60658798c9454e54))
- **create-analog:** add template for Angular v16 pre-release ([#296](https://github.com/analogjs/analog/issues/296)) ([f7748b1](https://github.com/analogjs/analog/commit/f7748b1399ec5e7601a9421f9935834d1be93225))
- **create-analog:** set start command based on package manager ([#43](https://github.com/analogjs/analog/issues/43)) ([b9e5f28](https://github.com/analogjs/analog/commit/b9e5f2862e538f83ff3a1bf75e037dbfe5e70be3))
- **create-analog:** update Angular v15 template to use @nrwl/vite package ([#168](https://github.com/analogjs/analog/issues/168)) ([73b6180](https://github.com/analogjs/analog/commit/73b618035367d8903d86f6ba795ab34e136b53d3))
- enable ssr by default for analog platform plugin ([#301](https://github.com/analogjs/analog/issues/301)) ([95aa678](https://github.com/analogjs/analog/commit/95aa678e2b127b0067c840fdc7210a8afd55bd3d))
- introduce @analogjs/platform package for initial support for API routes ([#132](https://github.com/analogjs/analog/issues/132)) ([519c40c](https://github.com/analogjs/analog/commit/519c40cd863b0fca4919e37045ef71af61ce3235)), closes [#6](https://github.com/analogjs/analog/issues/6)
- introduce file-based @analogjs/router library ([#101](https://github.com/analogjs/analog/issues/101)) ([480e8e1](https://github.com/analogjs/analog/commit/480e8e12673fbf0f5508d5f8a39a925d8fca0718)), closes [#1](https://github.com/analogjs/analog/issues/1)
- move plugins under platform package ([#146](https://github.com/analogjs/analog/issues/146)) ([cbc0264](https://github.com/analogjs/analog/commit/cbc0264b02e61124ee8d21e37c300711a8f1bd19))
- **platform:** add initial Nx plugin support ([#308](https://github.com/analogjs/analog/issues/308)) ([3a84ced](https://github.com/analogjs/analog/commit/3a84ced3387ffc49d0e09dfe7a0f12d35785241f)), closes [#293](https://github.com/analogjs/analog/issues/293)
- **platform:** allow for configurable API route path prefix ([#319](https://github.com/analogjs/analog/issues/319)) ([26c78a1](https://github.com/analogjs/analog/commit/26c78a1f83010b10276a174c5a6b487f683555fb))
- **platform:** allow nx-plugin to be packaged with @analogjs/platform ([#313](https://github.com/analogjs/analog/issues/313)) ([c842919](https://github.com/analogjs/analog/commit/c8429195a6d1e62fd48a296b8b3ea45e372618ea))
- **platform:** update prerender option to discover and resolve routes ([#211](https://github.com/analogjs/analog/issues/211)) ([99a7bb2](https://github.com/analogjs/analog/commit/99a7bb29c2a68ebfc15b2d59ea5624762055d8f7))
- **router:** add ability to provide meta tags using RouteMeta ([#230](https://github.com/analogjs/analog/issues/230)) ([004289d](https://github.com/analogjs/analog/commit/004289da691890bf1a366b3da6bc323aed19b135)), closes [#214](https://github.com/analogjs/analog/issues/214)
- **router:** add experimental support for markdown as routes ([#185](https://github.com/analogjs/analog/issues/185)) ([55b1fde](https://github.com/analogjs/analog/commit/55b1fde37e501da59f05bf72bd41482f5a6331b0))
- **router:** add RouteMeta type ([f682c60](https://github.com/analogjs/analog/commit/f682c60c3d5b30c13aef2a71a8bf57f2e0c82ff9))
- **router:** add support for angular v15 ([c99a84c](https://github.com/analogjs/analog/commit/c99a84cda44b91c552f827a5e9bf5147e640849e))
- **router:** add support for named index routes ([#149](https://github.com/analogjs/analog/issues/149)) ([1dc54d2](https://github.com/analogjs/analog/commit/1dc54d21a4b8039e3ddea653259064eedf700c4c)), closes [#148](https://github.com/analogjs/analog/issues/148)
- **router:** deprecate defineRouteMeta in favor of RouteMeta ([5d94827](https://github.com/analogjs/analog/commit/5d948271fd5a80170d2cccfdb7ab9225b0701f3f)), closes [#223](https://github.com/analogjs/analog/issues/223)
- **router:** set title and meta tags for markdown pages ([#236](https://github.com/analogjs/analog/issues/236)) ([d6ef56b](https://github.com/analogjs/analog/commit/d6ef56b034ce3892e7ebf63da387844ce80ec7ae)), closes [#215](https://github.com/analogjs/analog/issues/215)
- update nitropack to 0.6.x ([#145](https://github.com/analogjs/analog/issues/145)) ([295bdac](https://github.com/analogjs/analog/commit/295bdac82ed2552499cd6cd55d72e7771f9a7698))
- update package.json deps for Angular v16 support ([#298](https://github.com/analogjs/analog/issues/298)) ([f1c25e4](https://github.com/analogjs/analog/commit/f1c25e4b125e991267ef7cab5b37142722135bda))
- update template application to use platform and router packages ([#147](https://github.com/analogjs/analog/issues/147)) ([c4f1619](https://github.com/analogjs/analog/commit/c4f1619efd7102cd5d33dde556d2327d953bff3d))
- upgrade dependencies to the latest Angular v16.0.0-next.7 release ([#322](https://github.com/analogjs/analog/issues/322)) ([0fe23c6](https://github.com/analogjs/analog/commit/0fe23c6c38180b37c65d75a750cd04696a20e3b9))
- **vite-angular-plugin:** update to Vite 3.0.x and Vitest 0.20.x ([#18](https://github.com/analogjs/analog/issues/18)) ([711bdae](https://github.com/analogjs/analog/commit/711bdae1250035da4fb9fe166ae18841f3b38b99)), closes [#7](https://github.com/analogjs/analog/issues/7)
- **vite-plugin-angular:** add caching to compilation host ([1331039](https://github.com/analogjs/analog/commit/13310390eee122ae8ab3c3c0e25063214d101da7))
- **vite-plugin-angular:** add optimizer plugin for builds ([b78cfad](https://github.com/analogjs/analog/commit/b78cfad3e8b49a1c04565a228022676c222d9b92))
- **vite-plugin-angular:** add support for css preprocessing in component styles ([#88](https://github.com/analogjs/analog/issues/88)) ([418c52e](https://github.com/analogjs/analog/commit/418c52ea534a6211eae96ac1d91a73063c45ae59)), closes [#82](https://github.com/analogjs/analog/issues/82)
- **vite-plugin-angular:** add support for Vitest and update create-analog template ([#15](https://github.com/analogjs/analog/issues/15)) ([b0fb790](https://github.com/analogjs/analog/commit/b0fb790a70379cec775c0c7d6f8a726a1a291fbd)), closes [#13](https://github.com/analogjs/analog/issues/13)
- **vite-plugin-angular:** add tsTransformers config ([#213](https://github.com/analogjs/analog/issues/213)) ([e733cd1](https://github.com/analogjs/analog/commit/e733cd1eb13ccb258542c8bea22d16ecb65355a5)), closes [#210](https://github.com/analogjs/analog/issues/210)
- **vite-plugin-angular:** change tsTransformers parameter type ([#221](https://github.com/analogjs/analog/issues/221)) ([3fd3ffa](https://github.com/analogjs/analog/commit/3fd3ffa0d4b311ceaad4f1e701636f9cd2e769d0))
- **vite-plugin-angular:** inline esbuild compiler plugin ([#252](https://github.com/analogjs/analog/issues/252)) ([8088439](https://github.com/analogjs/analog/commit/80884395dfc33520271da3eaba3bd342d4607ce8)), closes [#139](https://github.com/analogjs/analog/issues/139) [#2](https://github.com/analogjs/analog/issues/2)
- **vite-plugin-angular:** support Angular Material custom package.json exports ([#141](https://github.com/analogjs/analog/issues/141)) ([cee43a9](https://github.com/analogjs/analog/commit/cee43a996377765a1f3305e8c28cfa8993d2e4e3)), closes [#112](https://github.com/analogjs/analog/issues/112)

### Performance Improvements

- **vite-plugin-angular:** add perf changes from esbuild browser builder ([#27](https://github.com/analogjs/analog/issues/27)) ([168170f](https://github.com/analogjs/analog/commit/168170fd6c1d2ef452af1888c2efa3e2ce672874)), closes [#14](https://github.com/analogjs/analog/issues/14)

### BREAKING CHANGES

- **platform:** The `prerender` option has been renamed to `static`, and `prerender` is now a config object to auto-discover routes to be pre-rendered, and to add support for resolving additional routes async.

BEFORE:

```js
analog({
  prerender: true,
});
```

AFTER:

```js
analog({
  static: true,
  prerender: {
    discover: true,
    routes: async () => ['/', '/blog', '/extra/route'],
  },
});
```
