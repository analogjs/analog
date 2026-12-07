import { describe, it, expect } from 'vitest';
import { parseSync } from 'oxc-parser';
import { transformSync } from 'oxc-transform';
import { compileCode as compile } from './test-helpers';
import { expectCompiles, buildRegistry } from './test-helpers';
import { scanDtsFile } from './dts-reader';

describe('@NgModule', () => {
  it('compiles a basic NgModule', () => {
    const result = compile(
      `
      import { NgModule, Component } from '@angular/core';

      @Component({ selector: 'app-child', template: '<span>child</span>' })
      export class ChildComponent {}

      @NgModule({
        declarations: [ChildComponent],
        exports: [ChildComponent],
        imports: []
      })
      export class ChildModule {}
    `,
      'child.module.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵmod');
    expect(result).toContain('ɵinj');
    expect(result).toContain('ɵfac');
  });

  it('compiles NgModule with providers', () => {
    const result = compile(
      `
      import { NgModule, Injectable } from '@angular/core';

      @Injectable()
      export class MyService {}

      @NgModule({
        providers: [MyService]
      })
      export class ServiceModule {}
    `,
      'service.module.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵmod');
    expect(result).toContain('ɵinj');
    expect(result).toContain('MyService');
  });

  it('emits providers referenced by a const identifier instead of an inline array', () => {
    // `providers: <identifier>` (a module-level const array, common with
    // helpers like Bitwarden's `safeProvider(...)` collected into a
    // `safeProviders` const) must be passed through to `ɵɵdefineInjector`
    // by reference. fastCompile does no static evaluation, so it cannot
    // expand the identifier the way ngtsc does — but Angular flattens the
    // expression at runtime. Previously the non-array value was dropped,
    // emitting `ɵɵdefineInjector({})` and failing every provided token with
    // NG0201 at runtime.
    const result = compile(
      `
      import { NgModule, Injectable } from '@angular/core';

      @Injectable()
      export class MyService {}

      const providers = [MyService];

      @NgModule({
        providers,
      })
      export class ServiceModule {}
    `,
      'ref-service.module.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵinj');
    // The injector definition must reference the const, not be emitted empty.
    expect(result).toMatch(/ɵɵdefineInjector\(\{\s*providers\b/);
    expect(result).not.toMatch(/ɵɵdefineInjector\(\{\s*\}\)/);
  });

  it('emits component providers referenced by a const identifier', () => {
    const result = compile(
      `
      import { Component, Injectable } from '@angular/core';

      @Injectable()
      export class PanelService {}

      const PANEL_PROVIDERS = [PanelService];

      @Component({
        selector: 'app-panel',
        template: '<span>panel</span>',
        providers: PANEL_PROVIDERS,
      })
      export class PanelComponent {}
    `,
      'panel.component.ts',
    );

    expectCompiles(result);
    // ɵɵProvidersFeature must receive the referenced const, not null.
    expect(result).toContain('ɵɵProvidersFeature');
    expect(result).toContain('PANEL_PROVIDERS');
  });

  it('resolves NgModule exports when imported by a component', () => {
    const childSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'mod-button', template: '<button>click</button>' })
      export class ModButtonComponent {}
    `;

    const moduleSrc = `
      import { NgModule } from '@angular/core';
      import { ModButtonComponent } from './mod-button';
      @NgModule({
        declarations: [ModButtonComponent],
        exports: [ModButtonComponent]
      })
      export class ButtonModule {}
    `;

    const appSrc = `
      import { Component } from '@angular/core';
      import { ButtonModule } from './button.module';
      @Component({
        selector: 'app-mod-test',
        template: '<mod-button></mod-button>',
        imports: [ButtonModule]
      })
      export class ModTestComponent {}
    `;

    const registry = buildRegistry({
      'mod-button.ts': childSrc,
      'button.module.ts': moduleSrc,
    });

    expect(registry.get('ButtonModule')?.kind).toBe('ngmodule');
    expect(registry.get('ButtonModule')?.exports).toContain(
      'ModButtonComponent',
    );
    expect(registry.get('ModButtonComponent')?.selector).toBe('mod-button');

    const result = compile(appSrc, 'app.ts', registry);

    expectCompiles(result);
    expect(result).toContain('ɵcmp');
    expect(result).not.toContain('ɵɵdomElement');
  });
});

describe('NgModule export expansion', () => {
  it('resolves NgModule exports into individual declarations', () => {
    const buttonSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'ui-button', template: '<button><ng-content /></button>' })
      export class ButtonComponent {}
    `;
    const moduleSrc = `
      import { NgModule } from '@angular/core';
      @NgModule({ declarations: [ButtonComponent], exports: [ButtonComponent] })
      export class SharedModule {}
    `;
    const appSrc = `
      import { Component } from '@angular/core';
      import { SharedModule } from './shared.module';
      @Component({
        selector: 'app-root',
        imports: [SharedModule],
        template: '<ui-button>Click</ui-button>'
      })
      export class AppComponent {}
    `;

    const registry = buildRegistry({
      'button.ts': buttonSrc,
      'shared.module.ts': moduleSrc,
    });
    const result = compile(appSrc, 'app.ts', registry);

    expectCompiles(result);
    // The template should resolve ui-button from the NgModule exports
    expect(result).toContain('"ui-button"');
  });

  it('imports an expanded NgModule export from its defining file, not the module file', () => {
    // Component lives in its own file; the NgModule only re-exports it.
    const buttonSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'ui-button', template: '<button><ng-content /></button>' })
      export class ButtonComponent {}
    `;
    const moduleSrc = `
      import { NgModule } from '@angular/core';
      import { ButtonComponent } from './button.component';
      @NgModule({ declarations: [ButtonComponent], exports: [ButtonComponent] })
      export class SharedModule {}
    `;
    const appSrc = `
      import { Component } from '@angular/core';
      import { SharedModule } from './shared.module';
      @Component({
        selector: 'app-root',
        imports: [SharedModule],
        template: '<ui-button>Click</ui-button>'
      })
      export class AppComponent {}
    `;

    const registry = buildRegistry({
      'button.component.ts': buttonSrc,
      'shared.module.ts': moduleSrc,
    });
    const result = compile(appSrc, 'app.ts', registry);

    expectCompiles(result);
    // The synthetic import must point at the component's own file...
    expect(result).toContain(
      'import { ButtonComponent } from "./button.component"',
    );
    // ...not the NgModule file, which doesn't export the component.
    expect(result).not.toContain(
      'import { ButtonComponent } from "./shared.module"',
    );
  });

  it('binds an expanded export that is also imported type-only to a runtime value', () => {
    const moduleSrc = `
      import { NgModule, Component } from '@angular/core';
      @Component({ selector: 'p-autocomplete', template: '' })
      export class AutoComplete {}
      @NgModule({ imports: [AutoComplete], exports: [AutoComplete] })
      export class AutoCompleteModule {}
    `;
    const appSrc = `
      import { Component } from '@angular/core';
      import { AutoCompleteModule, type AutoComplete } from './autocomplete';
      @Component({
        selector: 'app-root',
        imports: [AutoCompleteModule],
        template: '<p-autocomplete />'
      })
      export class AppComponent {
        ac?: AutoComplete;
      }
    `;

    const registry = buildRegistry({ 'autocomplete.ts': moduleSrc });
    const { code } = transformSync(
      'app.ts',
      compile(appSrc, 'app.ts', registry),
    );

    const valueBindings = parseSync('app.js', code).program.body.flatMap((s) =>
      s.type === 'ImportDeclaration'
        ? s.specifiers.map((spec) => spec.local.name)
        : s.type === 'ExportNamedDeclaration' &&
            s.declaration?.type === 'ClassDeclaration'
          ? [s.declaration.id?.name]
          : [],
    );
    const deps = code.match(/dependencies: \(\) => \[([^\]]*)\]/)?.[1];
    expect(deps).toContain('AutoComplete');
    for (const dep of deps?.split(',') ?? []) {
      expect(valueBindings).toContain(dep.trim());
    }
  });
});

describe('Recursive NgModule export expansion', () => {
  it('expands nested NgModule exports into declarations', () => {
    // Simulates ReactiveFormsModule → SharedModule → DefaultValueAccessor
    const valueAccessorSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: 'input[type=text]' })
      export class TextValueAccessor {}
    `;
    const sharedModuleSrc = `
      import { NgModule } from '@angular/core';
      @NgModule({ exports: [TextValueAccessor] })
      export class SharedFormsModule {}
    `;
    const formsModuleSrc = `
      import { NgModule } from '@angular/core';
      @NgModule({ exports: [SharedFormsModule, FormControlDirective] })
      export class MyFormsModule {}
    `;
    const controlSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[formControl]' })
      export class FormControlDirective {}
    `;
    const appSrc = `
      import { Component } from '@angular/core';
      import { MyFormsModule } from './forms.module';
      @Component({
        selector: 'app-form',
        imports: [MyFormsModule],
        template: '<input type="text" formControl />'
      })
      export class FormComponent {}
    `;

    const registry = buildRegistry({
      'value-accessor.ts': valueAccessorSrc,
      'shared.module.ts': sharedModuleSrc,
      'forms.module.ts': formsModuleSrc,
      'control.ts': controlSrc,
    });
    const result = compile(appSrc, 'form.ts', registry);

    expectCompiles(result);
    // Both the direct export and nested module export should be resolved
    expect(result).toContain('FormControlDirective');
    expect(result).toContain('TextValueAccessor');
  });

  it('handles circular NgModule exports without infinite loop', () => {
    const modASrc = `
      import { NgModule } from '@angular/core';
      @NgModule({ exports: [ModuleB, CompA] })
      export class ModuleA {}
    `;
    const modBSrc = `
      import { NgModule } from '@angular/core';
      @NgModule({ exports: [ModuleA, CompB] })
      export class ModuleB {}
    `;
    const compASrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'comp-a', template: '' })
      export class CompA {}
    `;
    const compBSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'comp-b', template: '' })
      export class CompB {}
    `;
    const appSrc = `
      import { Component } from '@angular/core';
      import { ModuleA } from './mod-a';
      @Component({
        selector: 'app-root',
        imports: [ModuleA],
        template: '<comp-a /><comp-b />'
      })
      export class AppComponent {}
    `;

    const registry = buildRegistry({
      'mod-a.ts': modASrc,
      'mod-b.ts': modBSrc,
      'comp-a.ts': compASrc,
      'comp-b.ts': compBSrc,
    });

    // Should not hang or throw
    const result = compile(appSrc, 'app.ts', registry);
    expectCompiles(result);
    expect(result).toContain('CompA');
    expect(result).toContain('CompB');
  });
});

describe('Dependency list deduplication', () => {
  // Extract the contents of `dependencies: () => [ … ]` from compiled
  // output so individual class references can be counted.
  function depsArrayFor(result: string): string {
    const m = result.match(/dependencies:\s*\(\)\s*=>\s*\[([\s\S]*?)\]/);
    expect(m).not.toBeNull();
    return m![1];
  }
  function countRefs(deps: string, name: string): number {
    return (deps.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length;
  }

  it('dedupes a class imported both directly and via a tuple barrel', () => {
    const registry = buildRegistry({
      'icon.ts': `
        import { Component } from '@angular/core';
        @Component({ selector: 'ng-icon', template: '' })
        export class NgIcon {}
      `,
      'hlm-icon.ts': `
        import { Component } from '@angular/core';
        @Component({ selector: 'hlm-icon', template: '' })
        export class HlmIcon {}
      `,
      'barrel.ts': `
        import { HlmIcon } from './hlm-icon';
        import { NgIcon } from './icon';
        export const HlmIconImports = [HlmIcon, NgIcon] as const;
      `,
    });
    const result = compile(
      `
      import { Component } from '@angular/core';
      import { NgIcon } from './icon';
      import { HlmIconImports } from './barrel';
      @Component({
        selector: 'app-root',
        imports: [NgIcon, HlmIconImports],
        template: '<hlm-icon><ng-icon /></hlm-icon>',
      })
      export class App {}
    `,
      'app.ts',
      registry,
    );
    expectCompiles(result);
    const deps = depsArrayFor(result);
    expect(countRefs(deps, 'NgIcon')).toBe(1);
    expect(countRefs(deps, 'HlmIcon')).toBe(1);
  });

  it('dedupes a directive re-exported by two NgModules', () => {
    const registry = buildRegistry({
      'value-accessor.ts': `
        import { Directive } from '@angular/core';
        @Directive({ selector: 'input[ngModel]' })
        export class DefaultValueAccessor {}
      `,
      'forms.module.ts': `
        import { NgModule } from '@angular/core';
        import { DefaultValueAccessor } from './value-accessor';
        @NgModule({ exports: [DefaultValueAccessor] })
        export class FormsModule {}
      `,
      'reactive-forms.module.ts': `
        import { NgModule } from '@angular/core';
        import { DefaultValueAccessor } from './value-accessor';
        @NgModule({ exports: [DefaultValueAccessor] })
        export class ReactiveFormsModule {}
      `,
    });
    const result = compile(
      `
      import { Component } from '@angular/core';
      import { FormsModule } from './forms.module';
      import { ReactiveFormsModule } from './reactive-forms.module';
      @Component({
        selector: 'app-form',
        imports: [FormsModule, ReactiveFormsModule],
        template: '<input ngModel />',
      })
      export class FormApp {}
    `,
      'form-app.ts',
      registry,
    );
    expectCompiles(result);
    const deps = depsArrayFor(result);
    expect(countRefs(deps, 'DefaultValueAccessor')).toBe(1);
  });

  it('does not duplicate the self reference when a tuple barrel includes the component itself', () => {
    const registry = buildRegistry({
      'self.ts': `
        import { Component } from '@angular/core';
        @Component({ selector: 'self-cmp', template: '<self-cmp />' })
        export class SelfCmp {}
        export const SelfBarrel = [SelfCmp] as const;
      `,
    });
    const result = compile(
      `
      import { Component } from '@angular/core';
      import { SelfBarrel } from './self';
      @Component({
        selector: 'self-cmp',
        imports: [SelfBarrel],
        template: '<self-cmp />',
      })
      export class SelfCmp {}
    `,
      'self.ts',
      registry,
    );
    expectCompiles(result);
    const deps = depsArrayFor(result);
    expect(countRefs(deps, 'SelfCmp')).toBe(1);
  });
});

describe('NgModule scope for declared (non-standalone) components', () => {
  function depsArrayFor(result: string): string {
    const m = result.match(/dependencies:\s*\(\)\s*=>\s*\[([\s\S]*?)\]/);
    expect(
      m,
      'compiled output should contain a dependencies array',
    ).not.toBeNull();
    return m![1];
  }

  it("inlines the declaring module's own declarations and transitive imported-module exports into a non-standalone component", () => {
    const componentSrc = `
      import { Component } from '@angular/core';
      @Component({
        selector: 'app-panel',
        standalone: false,
        template: '<div highlight shared>x</div>',
      })
      export class PanelComponent {}
    `;
    const highlightSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[highlight]', standalone: false })
      export class HighlightDirective {}
    `;
    const sharedDirectiveSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[shared]' })
      export class SharedDirective {}
    `;
    const sharedModuleSrc = `
      import { NgModule } from '@angular/core';
      import { SharedDirective } from './shared.directive';
      @NgModule({ declarations: [SharedDirective], exports: [SharedDirective] })
      export class SharedModule {}
    `;
    const moduleSrc = `
      import { NgModule } from '@angular/core';
      import { PanelComponent } from './panel.component';
      import { HighlightDirective } from './highlight.directive';
      import { SharedModule } from './shared.module';
      @NgModule({
        declarations: [PanelComponent, HighlightDirective],
        imports: [SharedModule],
      })
      export class PanelModule {}
    `;

    const registry = buildRegistry({
      'panel.component.ts': componentSrc,
      'highlight.directive.ts': highlightSrc,
      'shared.directive.ts': sharedDirectiveSrc,
      'shared.module.ts': sharedModuleSrc,
      'panel.module.ts': moduleSrc,
    });

    const result = compile(componentSrc, 'panel.component.ts', registry);
    expectCompiles(result);

    const deps = depsArrayFor(result);
    // sibling declaration from the owning module
    expect(deps).toContain('HighlightDirective');
    // directive re-exported by an imported module (transitive scope)
    expect(deps).toContain('SharedDirective');
    // every dependency resolved to a real selector, none left unresolved
    expect(result).not.toContain('_unresolved-');
  });

  it('resolves ModuleWithProviders (forRoot) imports in declared-component scope', () => {
    const widgetSrc = `
      import { Component } from '@angular/core';
      @Component({
        selector: 'app-widget',
        standalone: false,
        template: '<i config></i>',
      })
      export class WidgetComponent {}
    `;
    const configDirectiveSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[config]' })
      export class ConfigDirective {}
    `;
    const configModuleSrc = `
      import { NgModule, ModuleWithProviders } from '@angular/core';
      import { ConfigDirective } from './config.directive';
      @NgModule({ declarations: [ConfigDirective], exports: [ConfigDirective] })
      export class ConfigModule {
        static forRoot(): ModuleWithProviders<ConfigModule> {
          return { ngModule: ConfigModule };
        }
      }
    `;
    const widgetModuleSrc = `
      import { NgModule } from '@angular/core';
      import { WidgetComponent } from './widget.component';
      import { ConfigModule } from './config.module';
      @NgModule({
        declarations: [WidgetComponent],
        imports: [ConfigModule.forRoot()],
      })
      export class WidgetModule {}
    `;

    const registry = buildRegistry({
      'widget.component.ts': widgetSrc,
      'config.directive.ts': configDirectiveSrc,
      'config.module.ts': configModuleSrc,
      'widget.module.ts': widgetModuleSrc,
    });

    const result = compile(widgetSrc, 'widget.component.ts', registry);
    expectCompiles(result);

    const deps = depsArrayFor(result);
    // directive exported by the module imported via `ConfigModule.forRoot()`
    expect(deps).toContain('ConfigDirective');
    expect(result).not.toContain('_unresolved-');
  });

  it('treats a declared component that omits `standalone` as standalone', () => {
    // `standalone` defaults to true, so a component must set
    // `standalone: false` to receive its owning module's scope.
    const componentSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'app-bare', template: '<div sibling></div>' })
      export class BareComponent {}
    `;
    const siblingSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[sibling]' })
      export class SiblingDirective {}
    `;
    const moduleSrc = `
      import { NgModule } from '@angular/core';
      import { BareComponent } from './bare.component';
      import { SiblingDirective } from './sibling.directive';
      @NgModule({ declarations: [BareComponent, SiblingDirective] })
      export class BareModule {}
    `;

    const registry = buildRegistry({
      'bare.component.ts': componentSrc,
      'sibling.directive.ts': siblingSrc,
      'bare.module.ts': moduleSrc,
    });

    const result = compile(componentSrc, 'bare.component.ts', registry);
    expectCompiles(result);
    const deps = depsArrayFor(result);

    expect(deps).not.toContain('SiblingDirective');
  });
});

describe('NgModule metadata using local arrays (#2910)', () => {
  it('expands module-local arrays in NgModule metadata', () => {
    const moduleSrc = `
      import { Component, NgModule } from '@angular/core';

      @Component({ selector: 'repro-a', template: 'a' })
      export class AComponent {}

      const DECLARATIONS = [AComponent];
      const EXPORTED_DECLARATIONS = [DECLARATIONS];

      @NgModule({ imports: [...DECLARATIONS], exports: [EXPORTED_DECLARATIONS] })
      export class ReproModule {}

      @NgModule({ exports: [...DECLARATIONS] })
      export class SpreadModule {}
    `;
    const registry = buildRegistry({ 'app.ts': moduleSrc });

    expect(registry.get('ReproModule')).toMatchObject({
      imports: ['AComponent'],
      exports: ['AComponent'],
    });
    expect(registry.get('SpreadModule')?.exports).toEqual(['AComponent']);

    const result = compile(
      `
      import { Component } from '@angular/core';
      import { ReproModule } from './app';
      @Component({ selector: 'app-root', imports: [ReproModule], template: '<repro-a />' })
      export class Root {}
    `,
      'main.ts',
      registry,
    );

    expectCompiles(result);
    expect(result).toContain('import { AComponent } from "./app";');
    expect(result).not.toContain('import { EXPORTED_DECLARATIONS }');
  });

  it('resolves module scope for local arrays in declarations', () => {
    const componentSrc = `
      import { Component } from '@angular/core';
      @Component({
        selector: 'app-legacy',
        standalone: false,
        template: '<div sibling></div>',
      })
      export class LegacyComponent {}
    `;
    const siblingSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[sibling]', standalone: false })
      export class SiblingDirective {}
    `;
    const moduleSrc = `
      import { NgModule } from '@angular/core';
      import { LegacyComponent } from './legacy.component';
      import { SiblingDirective } from './sibling.directive';
      const DECLARATIONS = [LegacyComponent, SiblingDirective];
      @NgModule({ declarations: [DECLARATIONS] })
      export class LegacyModule {}
    `;
    const registry = buildRegistry({
      'legacy.component.ts': componentSrc,
      'sibling.directive.ts': siblingSrc,
      'legacy.module.ts': moduleSrc,
    });

    expect(registry.get('LegacyModule')?.declarations).toEqual([
      'LegacyComponent',
      'SiblingDirective',
    ]);

    const result = compile(componentSrc, 'legacy.component.ts', registry);

    expectCompiles(result);
    expect(result).toMatch(/dependencies:[\s\S]*?SiblingDirective/);
    expect(result).toMatch(/import \{ SiblingDirective \} from/);
    expect(result).not.toContain('DECLARATIONS');
  });

  it('expands cross-file tuple arrays in NgModule exports and declarations', () => {
    const sharedSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'repro-a', template: 'a' })
      export class AComponent {}
      export const SHARED_DECLARATIONS = [AComponent] as const;
    `;
    const moduleSrc = `
      import { NgModule } from '@angular/core';
      import { SHARED_DECLARATIONS } from './shared';
      @NgModule({ imports: [...SHARED_DECLARATIONS], exports: [SHARED_DECLARATIONS] })
      export class NestedTupleModule {}
      @NgModule({ exports: [...SHARED_DECLARATIONS] })
      export class SpreadTupleModule {}
      @NgModule({ exports: SHARED_DECLARATIONS })
      export class BareTupleModule {}
    `;
    const registry = buildRegistry({
      'shared.ts': sharedSrc,
      'repro.module.ts': moduleSrc,
    });

    for (const modName of [
      'NestedTupleModule',
      'SpreadTupleModule',
      'BareTupleModule',
    ]) {
      const result = compile(
        `
        import { Component } from '@angular/core';
        import { ${modName} } from './repro.module';
        @Component({ selector: 'app-root', imports: [${modName}], template: '<repro-a />' })
        export class Root {}
      `,
        'main.ts',
        registry,
      );

      expectCompiles(result);
      expect(result).toContain('import { AComponent } from "./shared";');
      expect(result).not.toContain('SHARED_DECLARATIONS');
    }

    const legacyCompSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'app-x-legacy', standalone: false, template: '<div x-sib></div>' })
      export class CrossLegacyComponent {}
    `;
    const legacySibSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[x-sib]', standalone: false })
      export class CrossSiblingDirective {}
    `;
    const declsBarrelSrc = `
      import { CrossLegacyComponent } from './x-legacy';
      import { CrossSiblingDirective } from './x-sib';
      export const CROSS_DECLS = [CrossLegacyComponent, CrossSiblingDirective] as const;
    `;
    const crossModSrc = `
      import { NgModule } from '@angular/core';
      import { CROSS_DECLS } from './decls';
      @NgModule({ declarations: [CROSS_DECLS] })
      export class CrossLegacyModule {}
    `;
    const crossRegistry = buildRegistry({
      'x-legacy.ts': legacyCompSrc,
      'x-sib.ts': legacySibSrc,
      'decls.ts': declsBarrelSrc,
      'x.module.ts': crossModSrc,
    });
    const legacyResult = compile(legacyCompSrc, 'x-legacy.ts', crossRegistry);
    expectCompiles(legacyResult);
    expect(legacyResult).toMatch(/dependencies:[\s\S]*?CrossSiblingDirective/);
    expect(legacyResult).toMatch(/import \{ CrossSiblingDirective \} from/);
    expect(legacyResult).not.toContain('CROSS_DECLS');
  });

  it('emits aliased synthetic imports for ɵ-aliased library NgModule exports', () => {
    const dts = `
import * as i0 from "@angular/core";
declare class NzSliderHandleComponent {
  static ɵcmp: i0.ɵɵComponentDeclaration<NzSliderHandleComponent, "nz-slider-handle", never, {}, {}, never, never, true, never>;
}
export declare class NzSliderComponent {
  static ɵcmp: i0.ɵɵComponentDeclaration<NzSliderComponent, "nz-slider", never, {}, {}, never, never, true, never>;
}
export declare class NzSliderModule {
  static ɵmod: i0.ɵɵNgModuleDeclaration<NzSliderModule, never, [typeof NzSliderComponent, typeof NzSliderHandleComponent], [typeof NzSliderComponent, typeof NzSliderHandleComponent]>;
}
export { NzSliderHandleComponent as ɵNzSliderHandleComponent };
`;
    const registry = new Map();
    for (const entry of scanDtsFile(dts, 'ng-zorro-antd-slider.d.ts')) {
      entry.sourcePackage = 'ng-zorro-antd/slider';
      registry.set(entry.className, entry);
      if (entry.exportName) {
        registry.set(entry.exportName, entry);
      }
    }

    const result = compile(
      `
      import { Component } from '@angular/core';
      import { NzSliderModule } from 'ng-zorro-antd/slider';
      @Component({ selector: 'app-root', imports: [NzSliderModule], template: '<nz-slider />' })
      export class Root {}
    `,
      'main.ts',
      registry,
    );

    expectCompiles(result);
    expect(result).toContain(
      'import { ɵNzSliderHandleComponent as NzSliderHandleComponent } from "ng-zorro-antd/slider";',
    );
    expect(result).toContain(
      'import { NzSliderComponent } from "ng-zorro-antd/slider";',
    );
    expect(result).not.toContain(
      'import { NzSliderHandleComponent } from "ng-zorro-antd/slider";',
    );
  });

  it('emits aliased synthetic imports for locally renamed exports re-exported by an NgModule', () => {
    const innerSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'inner-a', template: 'a' })
      class InnerComponent {}
      export { InnerComponent as PublicInnerComponent };
    `;
    const modSrc = `
      import { NgModule } from '@angular/core';
      import { PublicInnerComponent as InnerComponent } from './inner';
      @NgModule({ imports: [InnerComponent], exports: [InnerComponent] })
      export class InnerModule {}
    `;
    const registry = buildRegistry({
      'inner.ts': innerSrc,
      'inner.module.ts': modSrc,
    });

    const result = compile(
      `
      import { Component } from '@angular/core';
      import { InnerModule } from './inner.module';
      @Component({ selector: 'app-root', imports: [InnerModule], template: '<inner-a />' })
      export class Root {}
    `,
      'main.ts',
      registry,
    );

    expectCompiles(result);
    expect(result).toContain(
      'import { PublicInnerComponent as InnerComponent } from "./inner";',
    );
    expect(result).not.toContain('import { InnerComponent } from "./inner";');
  });

  it('keeps @defer-only aliased imports lazy when registry indexes both className and exportName', () => {
    const dts = `
import * as i0 from "@angular/core";
declare class HeavyWidget {
  static ɵcmp: i0.ɵɵComponentDeclaration<HeavyWidget, "heavy-widget", never, {}, {}, never, never, true, never>;
}
export { HeavyWidget as ɵHeavyWidget };
`;
    const registry = new Map();
    for (const entry of scanDtsFile(dts, 'heavy.d.ts')) {
      entry.sourcePackage = 'fake-ui/heavy';
      registry.set(entry.className, entry);
      if (entry.exportName) {
        registry.set(entry.exportName, entry);
      }
    }

    const result = compile(
      `
      import { Component } from '@angular/core';
      import { ɵHeavyWidget as HeavyWidget } from 'fake-ui/heavy';
      @Component({
        selector: 'app-root',
        imports: [HeavyWidget],
        template: '@defer { <heavy-widget /> }',
      })
      export class Root {}
    `,
      'main.ts',
      registry,
    );

    expectCompiles(result);
    expect(result).toContain('import("fake-ui/heavy")');
    expect(result).toContain('m.ɵHeavyWidget');
    expect(result).not.toMatch(
      /dependencies:\s*\(\)\s*=>\s*\[[^\]]*HeavyWidget/,
    );
  });
});

describe('NgModule export name collisions (#2958)', () => {
  const tagModuleSrc = `
    import { Component, NgModule } from '@angular/core';
    @Component({ selector: 'lib-tag', template: '<ng-content />', standalone: false })
    export class Tag {}
    @NgModule({ declarations: [Tag], exports: [Tag] })
    export class TagModule {}
  `;

  function parseTransformedImports(code: string) {
    const parsed = parseSync('app.js', code);
    expect(parsed.errors).toEqual([]);
    const imports: {
      source: string;
      local: string;
      imported: string | null;
    }[] = [];
    for (const stmt of parsed.program.body) {
      if (stmt.type !== 'ImportDeclaration') continue;
      for (const spec of stmt.specifiers) {
        imports.push({
          source: stmt.source.value,
          local: spec.local.name,
          imported:
            spec.type === 'ImportSpecifier'
              ? spec.imported.type === 'Identifier'
                ? spec.imported.name
                : spec.imported.value
              : spec.type === 'ImportDefaultSpecifier'
                ? 'default'
                : '*',
        });
      }
    }
    return imports;
  }

  function dependencyNames(code: string): string[] {
    const match = code.match(/dependencies:\s*\(\)\s*=>\s*\[([^\]]*)\]/);
    expect(match).not.toBeNull();
    return match![1]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  it('aliases NgModule export when shadowed by an inferred type-only import', () => {
    const registry = buildRegistry({ 'lib/tag.component.ts': tagModuleSrc });
    const appSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';
      import { Tag } from './models';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: \`@for (tag of tags; track tag.id) {<lib-tag>{{ tag.name }}</lib-tag>}\`,
      })
      export class AppComponent {
        tags: Tag[] = [{ id: '1', name: 'one' }];
      }
    `;

    const compiled = compile(appSrc, 'app.component.ts', registry);
    expectCompiles(compiled);
    const { code } = transformSync('app.component.ts', compiled);
    const imports = parseTransformedImports(code);
    const deps = dependencyNames(code);

    // Type-only `./models` import must be elided (no MISSING_EXPORT at bundle time)
    expect(imports.filter((i) => i.source === './models')).toEqual([]);
    // Synthetic import must alias Tag from its defining module
    expect(imports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'ɵngDep_Tag',
    });
    expect(deps).toContain('ɵngDep_Tag');
    expect(deps).not.toContain('Tag');
  });

  it('aliases NgModule export for declaration-level and inline explicit type-only imports', () => {
    const registry = buildRegistry({ 'lib/tag.component.ts': tagModuleSrc });

    for (const typeImport of [
      `import type { Tag } from './models';`,
      `import { type Tag } from './models';`,
      `import type Tag from './models';`,
    ]) {
      const appSrc = `
        import { Component } from '@angular/core';
        import { TagModule } from './lib/tag.component';
        ${typeImport}

        @Component({
          selector: 'app-root',
          imports: [TagModule],
          template: '<lib-tag />',
        })
        export class AppComponent {
          tags: Tag[] = [];
        }
      `;

      const compiled = compile(appSrc, 'app.component.ts', registry);
      expectCompiles(compiled);
      const { code } = transformSync('app.component.ts', compiled);
      const imports = parseTransformedImports(code);
      const deps = dependencyNames(code);

      expect(imports.filter((i) => i.source === './models')).toEqual([]);
      expect(imports).toContainEqual({
        source: './lib/tag.component',
        imported: 'Tag',
        local: 'ɵngDep_Tag',
      });
      expect(deps).toContain('ɵngDep_Tag');
      expect(deps).not.toContain('Tag');
    }
  });

  it('elides only the type-only specifier in mixed value+type imports while aliasing the NgModule export', () => {
    const registry = buildRegistry({ 'lib/tag.component.ts': tagModuleSrc });
    const appSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';
      import { Tag, formatTag } from './models';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '<lib-tag>{{ label }}</lib-tag>',
      })
      export class AppComponent {
        tags: Tag[] = [];
        label = formatTag('one');
      }
    `;

    const compiled = compile(appSrc, 'app.component.ts', registry);
    expectCompiles(compiled);
    const { code } = transformSync('app.component.ts', compiled);
    const imports = parseTransformedImports(code);
    const deps = dependencyNames(code);

    expect(imports.filter((i) => i.source === './models')).toEqual([
      { source: './models', imported: 'formatTag', local: 'formatTag' },
    ]);
    expect(imports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'ɵngDep_Tag',
    });
    expect(deps).toContain('ɵngDep_Tag');
    expect(deps).not.toContain('Tag');
  });

  it('aliases NgModule export when the component is also imported under an alias alongside a same-named type import', () => {
    const registry = buildRegistry({ 'lib/tag.component.ts': tagModuleSrc });
    const appSrc = `
      import { Component } from '@angular/core';
      import { Tag as LibTag, TagModule } from './lib/tag.component';
      import { Tag } from './models';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '<lib-tag />',
      })
      export class AppComponent {
        tags: Tag[] = [];
        ref = LibTag;
      }
    `;

    const compiled = compile(appSrc, 'app.component.ts', registry);
    expectCompiles(compiled);
    const { code } = transformSync('app.component.ts', compiled);
    const imports = parseTransformedImports(code);
    const deps = dependencyNames(code);

    expect(imports.filter((i) => i.source === './models')).toEqual([]);
    expect(imports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'ɵngDep_Tag',
    });
    expect(imports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'LibTag',
    });
    expect(deps).toContain('ɵngDep_Tag');
    expect(deps).not.toContain('Tag');
  });

  it('aliases NgModule export when shadowed by an unrelated runtime value import or local declaration', () => {
    const registry = buildRegistry({ 'lib/tag.component.ts': tagModuleSrc });

    const valueImportSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';
      import { Tag } from './models';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '<lib-tag>{{ fallback }}</lib-tag>',
      })
      export class AppComponent {
        fallback = Tag.Default;
      }
    `;
    const compiledValue = compile(valueImportSrc, 'app.component.ts', registry);
    expectCompiles(compiledValue);
    const valueOut = transformSync('app.component.ts', compiledValue).code;
    const valueImports = parseTransformedImports(valueOut);
    expect(valueImports).toContainEqual({
      source: './models',
      imported: 'Tag',
      local: 'Tag',
    });
    expect(valueImports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'ɵngDep_Tag',
    });
    expect(dependencyNames(valueOut)).toContain('ɵngDep_Tag');
    expect(dependencyNames(valueOut)).not.toContain('Tag');

    const localDeclSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';

      const Tag = { Default: 'x' };

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '<lib-tag>{{ fallback }}</lib-tag>',
      })
      export class AppComponent {
        fallback = Tag.Default;
      }
    `;
    const compiledLocal = compile(localDeclSrc, 'app.component.ts', registry);
    expectCompiles(compiledLocal);
    const localOut = transformSync('app.component.ts', compiledLocal).code;
    const localImports = parseTransformedImports(localOut);
    expect(localImports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'ɵngDep_Tag',
    });
    expect(dependencyNames(localOut)).toContain('ɵngDep_Tag');
    expect(dependencyNames(localOut)).not.toContain('Tag');
  });

  it('reuses an existing matching value import from the same defining module without duplicating it', () => {
    const registry = buildRegistry({ 'lib/tag.component.ts': tagModuleSrc });
    const appSrc = `
      import { Component, viewChild } from '@angular/core';
      import { Tag, TagModule } from './lib/tag.component';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '<lib-tag />',
      })
      export class AppComponent {
        tagRef = viewChild(Tag);
      }
    `;

    const compiled = compile(appSrc, 'app.component.ts', registry);
    expectCompiles(compiled);
    const { code } = transformSync('app.component.ts', compiled);
    const imports = parseTransformedImports(code);
    const tagImports = imports.filter(
      (i) => i.source === './lib/tag.component' && i.imported === 'Tag',
    );
    expect(tagImports).toEqual([
      { source: './lib/tag.component', imported: 'Tag', local: 'Tag' },
    ]);
    expect(dependencyNames(code)).toContain('Tag');
    expect(code).not.toContain('ɵngDep_Tag');
  });

  it('aliases shadowed directives, pipes, and non-standalone owning-module scope dependencies', () => {
    const directiveSrc = `
      import { Directive } from '@angular/core';
      @Directive({ selector: '[highlight]', standalone: false })
      export class Highlight {}
    `;
    const pipeSrc = `
      import { Pipe } from '@angular/core';
      @Pipe({ name: 'badge', standalone: false })
      export class BadgePipe {}
    `;
    const sharedModSrc = `
      import { NgModule } from '@angular/core';
      import { Highlight } from './highlight.directive';
      import { BadgePipe } from './badge.pipe';
      @NgModule({
        declarations: [Highlight, BadgePipe],
        exports: [Highlight, BadgePipe],
      })
      export class SharedUiModule {}
    `;
    const legacyCompSrc = `
      import { Component } from '@angular/core';
      import { Highlight, BadgePipe } from './models';

      @Component({
        selector: 'app-legacy',
        standalone: false,
        template: '<div highlight>{{ name | badge }}</div>',
      })
      export class LegacyComponent {
        name = 'ok';
        h?: Highlight;
        b?: BadgePipe;
      }
    `;
    const legacyModSrc = `
      import { NgModule } from '@angular/core';
      import { LegacyComponent } from './legacy.component';
      import { SharedUiModule } from './shared-ui.module';
      @NgModule({
        declarations: [LegacyComponent],
        imports: [SharedUiModule],
      })
      export class LegacyModule {}
    `;

    const registry = buildRegistry({
      'highlight.directive.ts': directiveSrc,
      'badge.pipe.ts': pipeSrc,
      'shared-ui.module.ts': sharedModSrc,
      'legacy.component.ts': legacyCompSrc,
      'legacy.module.ts': legacyModSrc,
    });

    const compiled = compile(legacyCompSrc, 'legacy.component.ts', registry);
    expectCompiles(compiled);
    const { code } = transformSync('legacy.component.ts', compiled);
    const imports = parseTransformedImports(code);
    const deps = dependencyNames(code);

    expect(imports.filter((i) => i.source === './models')).toEqual([]);
    expect(imports).toContainEqual({
      source: './highlight.directive',
      imported: 'Highlight',
      local: 'ɵngDep_Highlight',
    });
    expect(imports).toContainEqual({
      source: './badge.pipe',
      imported: 'BadgePipe',
      local: 'ɵngDep_BadgePipe',
    });
    expect(deps).toContain('ɵngDep_Highlight');
    expect(deps).toContain('ɵngDep_BadgePipe');
    expect(deps).not.toContain('Highlight');
    expect(deps).not.toContain('BadgePipe');
  });

  it('does not bind a @defer dynamic import to a same-named type-only import', () => {
    const registry = buildRegistry({ 'lib/tag.component.ts': tagModuleSrc });
    const appSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';
      import { Tag } from './models';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '@defer { <lib-tag /> }',
      })
      export class AppComponent {
        tags: Tag[] = [];
      }
    `;

    const compiled = compile(appSrc, 'app.component.ts', registry);
    expectCompiles(compiled);
    const { code } = transformSync('app.component.ts', compiled);

    expect(code).not.toContain('./models');
    expect(dependencyNames(code)).toContain('ɵngDep_Tag');
  });

  it('reuses and emits default imports for default-exported NgModule components', () => {
    const defaultTagModuleSrc = `
      import { Component, NgModule } from '@angular/core';
      @Component({ selector: 'lib-tag', template: '<ng-content />', standalone: false })
      export default class Tag {}
      @NgModule({ declarations: [Tag], exports: [Tag] })
      export class TagModule {}
    `;
    const registry = buildRegistry({
      'lib/tag.component.ts': defaultTagModuleSrc,
    });

    // 1. Existing `default as Tag` or default import is reused directly
    for (const imp of [
      `import { default as Tag, TagModule } from './lib/tag.component';`,
      `import Tag, { TagModule } from './lib/tag.component';`,
    ]) {
      const appSrc = `
        import { Component, viewChild } from '@angular/core';
        ${imp}

        @Component({
          selector: 'app-root',
          imports: [TagModule],
          template: '<lib-tag />',
        })
        export class AppComponent {
          tagRef = viewChild(Tag);
        }
      `;
      const compiled = compile(appSrc, 'app.component.ts', registry);
      expectCompiles(compiled);
      const { code } = transformSync('app.component.ts', compiled);
      const imports = parseTransformedImports(code);

      expect(
        imports.filter(
          (i) => i.source === './lib/tag.component' && i.imported === 'default',
        ),
      ).toEqual([
        { source: './lib/tag.component', imported: 'default', local: 'Tag' },
      ]);
      expect(
        imports.filter(
          (i) => i.source === './lib/tag.component' && i.imported === 'Tag',
        ),
      ).toEqual([]);
      expect(dependencyNames(code)).toContain('Tag');
      expect(code).not.toContain('ɵngDep_Tag');
    }

    // 2. Unimported default export emits `default as Tag`
    const unimportedSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '<lib-tag />',
      })
      export class AppComponent {}
    `;
    const compiledUnimported = compile(
      unimportedSrc,
      'app.component.ts',
      registry,
    );
    expectCompiles(compiledUnimported);
    const unimportedOut = transformSync(
      'app.component.ts',
      compiledUnimported,
    ).code;
    expect(parseTransformedImports(unimportedOut)).toContainEqual({
      source: './lib/tag.component',
      imported: 'default',
      local: 'Tag',
    });
    expect(dependencyNames(unimportedOut)).toContain('Tag');

    // 3. Shadowed by a type-only import emits `default as ɵngDep_Tag`
    const shadowedSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';
      import { Tag } from './models';

      @Component({
        selector: 'app-root',
        imports: [TagModule],
        template: '<lib-tag />',
      })
      export class AppComponent {
        tags: Tag[] = [];
      }
    `;
    const compiledShadowed = compile(shadowedSrc, 'app.component.ts', registry);
    expectCompiles(compiledShadowed);
    const shadowedOut = transformSync(
      'app.component.ts',
      compiledShadowed,
    ).code;
    const shadowedImports = parseTransformedImports(shadowedOut);
    expect(shadowedImports.filter((i) => i.source === './models')).toEqual([]);
    expect(shadowedImports).toContainEqual({
      source: './lib/tag.component',
      imported: 'default',
      local: 'ɵngDep_Tag',
    });
    expect(dependencyNames(shadowedOut)).toContain('ɵngDep_Tag');
    expect(dependencyNames(shadowedOut)).not.toContain('Tag');
  });

  it('excludes aliased synthetic eager declarations and imports when used only inside @defer', () => {
    const standaloneTagSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'lib-tag', template: '<ng-content />' })
      export class Tag {}
    `;
    const barrelSrc = `
      import { Tag } from './tag.component';
      export { Tag };
      export const TAG_IMPORTS = [Tag] as const;
    `;
    const registry = buildRegistry({
      'lib/tag.component.ts': standaloneTagSrc,
      'lib/public-api.ts': barrelSrc,
    });

    // Defer-only consumer: synthetic eager import and declaration must both be omitted
    const deferOnlySrc = `
      import { Component } from '@angular/core';
      import { TAG_IMPORTS, Tag } from './lib/public-api';

      @Component({
        selector: 'app-root',
        imports: [TAG_IMPORTS, Tag],
        template: '@defer { <lib-tag /> }',
      })
      export class AppComponent {}
    `;
    const compiledDeferOnly = compile(
      deferOnlySrc,
      'app.component.ts',
      registry,
    );
    expectCompiles(compiledDeferOnly);
    const deferOnlyOut = transformSync(
      'app.component.ts',
      compiledDeferOnly,
    ).code;
    const deferOnlyImports = parseTransformedImports(deferOnlyOut);

    expect(
      deferOnlyImports.filter((i) => i.source === './lib/tag.component'),
    ).toEqual([]);
    expect(deferOnlyOut).toContain('import("./lib/public-api")');
    expect(deferOnlyOut).toContain('ɵsetClassMetadataAsync');
    expect(deferOnlyOut).not.toContain('ɵngDep_Tag');

    // Mixed file: one component defers Tag, another uses it eagerly via TAG_IMPORTS
    const mixedSrc = `
      import { Component } from '@angular/core';
      import { TAG_IMPORTS, Tag } from './lib/public-api';

      @Component({
        selector: 'app-defer-host',
        imports: [TAG_IMPORTS, Tag],
        template: '@defer { <lib-tag /> }',
      })
      export class DeferHostComponent {}

      @Component({
        selector: 'app-eager-host',
        imports: [TAG_IMPORTS],
        template: '<lib-tag />',
      })
      export class EagerHostComponent {}
    `;
    const compiledMixed = compile(mixedSrc, 'app.component.ts', registry);
    expectCompiles(compiledMixed);
    const mixedOut = transformSync('app.component.ts', compiledMixed).code;
    const mixedImports = parseTransformedImports(mixedOut);

    expect(mixedImports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'ɵngDep_Tag',
    });
    const deferHostBlock = mixedOut.slice(
      mixedOut.indexOf('class DeferHostComponent'),
      mixedOut.indexOf('class EagerHostComponent'),
    );
    expect(deferHostBlock).not.toContain('ɵngDep_Tag');
    const eagerHostBlock = mixedOut.slice(
      mixedOut.indexOf('class EagerHostComponent'),
    );
    expect(eagerHostBlock).toContain('ɵngDep_Tag');
  });

  it('does not remove eager expanded NgModule exports when an unrelated deferred import shares the same local or export name', () => {
    const widgetSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'widget-view', template: '' })
      export class Widget {}
    `;
    const registry = buildRegistry({
      'lib/tag.component.ts': tagModuleSrc,
      'lib/widget.component.ts': widgetSrc,
    });

    // 1. Unrelated deferred component imported under the same local name (`Widget as Tag`)
    const localCollisionSrc = `
      import { Component } from '@angular/core';
      import { TagModule } from './lib/tag.component';
      import { Widget as Tag } from './lib/widget.component';

      @Component({
        selector: 'app-root',
        imports: [TagModule, Tag],
        template: '<lib-tag /> @defer { <widget-view /> }',
      })
      export class AppComponent {}
    `;
    const compiledLocal = compile(
      localCollisionSrc,
      'app.component.ts',
      registry,
    );
    expectCompiles(compiledLocal);
    const localOut = transformSync('app.component.ts', compiledLocal).code;
    const localImports = parseTransformedImports(localOut);

    expect(localImports).toContainEqual({
      source: './lib/tag.component',
      imported: 'Tag',
      local: 'ɵngDep_Tag',
    });
    expect(dependencyNames(localOut)).toContain('ɵngDep_Tag');
    expect(localOut).toContain('import("./lib/widget.component")');
    expect(localOut).toContain('m.Widget');

    // 2. Expanded component exported under an alias (`Eager as Other`) while an unrelated `Other` is deferred
    const eagerAliasSrc = `
      import { Component, NgModule } from '@angular/core';
      @Component({ selector: 'eager-el', template: '', standalone: false })
      class Eager {}
      export { Eager as Other };
      @NgModule({ declarations: [Eager], exports: [Eager] })
      export class EagerModule {}
    `;
    const otherSrc = `
      import { Component } from '@angular/core';
      @Component({ selector: 'other-el', template: '' })
      export class Other {}
    `;
    const aliasRegistry = buildRegistry({
      'lib/eager.component.ts': eagerAliasSrc,
      'lib/other.component.ts': otherSrc,
    });
    const exportCollisionSrc = `
      import { Component } from '@angular/core';
      import { EagerModule } from './lib/eager.component';
      import { Other } from './lib/other.component';

      @Component({
        selector: 'app-root',
        imports: [EagerModule, Other],
        template: '<eager-el /> @defer { <other-el /> }',
      })
      export class AppComponent {}
    `;
    const compiledAlias = compile(
      exportCollisionSrc,
      'app.component.ts',
      aliasRegistry,
    );
    expectCompiles(compiledAlias);
    const aliasOut = transformSync('app.component.ts', compiledAlias).code;
    const aliasImports = parseTransformedImports(aliasOut);

    expect(aliasImports).toContainEqual({
      source: './lib/eager.component',
      imported: 'Other',
      local: 'Eager',
    });
    expect(dependencyNames(aliasOut)).toContain('Eager');
    expect(dependencyNames(aliasOut)).not.toContain('Other');
    expect(aliasOut).toContain('import("./lib/other.component")');
  });
});
