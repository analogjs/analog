import { describe, it, expect } from 'vitest';
import { moduleRunnerTransformSync, transformSync } from 'oxc-transform';
import { angularVersionAtLeast } from './angular-version';
import { jitTransform } from './jit-transform';

/**
 * Runs `source` through jitTransform and the TypeScript strip, then
 * evaluates the result as a module and returns its exports.
 */
async function runJit(
  source: string,
  decorator: { legacy: boolean },
  strip: Parameters<typeof transformSync>[2] = {},
): Promise<Record<string, any>> {
  const jit = jitTransform(source, 'runtime.service.ts').code;
  const { code: js } = transformSync('runtime.service.ts', jit, {
    ...strip,
    decorator,
  });
  const { code } = moduleRunnerTransformSync('runtime.service.js', js);
  const exports: Record<string, any> = {};
  await new Function(
    '__vite_ssr_import__',
    '__vite_ssr_exports__',
    `return (async () => {${code}})()`,
  )((id: string) => import(id), exports);
  return exports;
}

describe('JIT transform applies @Injectable', () => {
  it('applies @Injectable to the class for providedIn registration', () => {
    const result = jitTransform(
      `
      import { Injectable } from '@angular/core';

      @Injectable({ providedIn: 'root' })
      export class MyService {
        getValue() { return 42; }
      }
    `,
      'my.service.ts',
    ).code;

    expect(result).not.toContain('@Injectable');
    expect(result).toContain("Injectable({ providedIn: 'root' })(MyService);");
    // Should NOT emit static decorators array for Injectable
    expect(result).not.toContain('MyService.decorators');
  });

  it('still strips @Component and emits JIT compile call', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';

      @Component({
        selector: 'app-test',
        template: '<p>hello</p>'
      })
      export class TestComponent {}
    `,
      'test.component.ts',
    ).code;

    expect(result).not.toMatch(/@Component/);
    expect(result).toContain('TestComponent.decorators');
    expect(result).toContain('_jitCompileComponent');
  });

  it('handles class with both @Injectable and no other Angular decorators', () => {
    const result = jitTransform(
      `
      import { Injectable, inject } from '@angular/core';
      import { HttpClient } from '@angular/common/http';

      @Injectable({ providedIn: 'root' })
      export class DataService {
        private http = inject(HttpClient);
      }
    `,
      'data.service.ts',
    ).code;

    expect(result).toContain(
      "Injectable({ providedIn: 'root' })(DataService);",
    );
    expect(result).not.toContain('DataService.decorators');
  });

  it('leaves @Injectable constructors alone when DI does not read them', () => {
    const result = jitTransform(
      `
      import { Injectable, Inject, InjectionToken } from '@angular/core';
      import { Options } from './options';
      import { Track } from './track';

      export const T = new InjectionToken<string>('t');

      @Injectable({ providedIn: 'root', useFactory: () => new Factoried({}) })
      export class Factoried {
        constructor(private opts: Options) {}
      }

      @Injectable()
      export class Tracked {
        constructor(@Track('a') readonly opts: Options) {}
      }

      @Injectable()
      export class Overloaded {
        constructor(t: string);
        constructor(@Inject(T) public t: string) {}
      }
    `,
      'svc.ts',
    ).code;

    expect(result).not.toContain('Factoried.ctorParameters');
    expect(result).not.toContain('Tracked.ctorParameters');
    expect(result).toContain("@Track('a')");
    expect(result).toContain(
      'Overloaded.ctorParameters = () => [{type: undefined, decorators: [{type: Inject, args: [T]}]}]',
    );
  });

  it('does not emit ctorParameters for a named @Injectable class expression', () => {
    const result = jitTransform(
      `
      import { Injectable } from '@angular/core';
      import { Dep } from './dep';

      export const Outer = @Injectable() class Inner {
        constructor(readonly dep: Dep) {}
      };
    `,
      'inner.service.ts',
    ).code;

    expect(result).not.toContain('Inner.ctorParameters');
  });

  it('resolves constructor params typed only by annotation at runtime', async () => {
    const exports = await runJit(
      `
      import { Injectable, Inject, InjectionToken } from '@angular/core';

      interface Config { value: string }
      export const CONFIG = new InjectionToken<Config>('config');

      @Injectable()
      export class Dep {}

      @Injectable()
      export class TypedParam {
        constructor(readonly dep: Dep, @Inject(CONFIG) readonly config: Config) {}
      }
    `,
      { legacy: true },
    );

    const core = await import('@angular/core');
    const { Dep, TypedParam, CONFIG } = exports;
    const config = { value: 'x' };
    const instance = core.Injector.create({
      providers: [Dep, TypedParam, { provide: CONFIG, useValue: config }],
    }).get(TypedParam);

    expect(instance.dep).toBeInstanceOf(Dep);
    expect(instance.config).toBe(config);
  });

  it('keeps inherited constructor DI when the strip moves fields into a constructor', async () => {
    const exports = await runJit(
      `
      import { Injectable } from '@angular/core';

      @Injectable()
      export class Dep {}

      @Injectable()
      export class Base {
        constructor(readonly dep: Dep) {}
      }

      export class Middle extends Base {
        middle = 'middle';
      }

      @Injectable()
      export class Child extends Base {
        child = 'child';
      }

      @Injectable()
      export class GrandChild extends Middle {}
    `,
      { legacy: true },
      {
        assumptions: { setPublicClassFields: true },
        typescript: { removeClassFieldsWithoutInitializer: true },
      },
    );

    const core = await import('@angular/core');
    const { Dep, Child, GrandChild } = exports;
    const injector = core.Injector.create({
      providers: [Dep, Child, GrandChild],
    });

    const child = injector.get<any>(Child);
    const grandChild = injector.get<any>(GrandChild);

    expect(child.dep).toBeInstanceOf(Dep);
    expect(child.child).toBe('child');
    expect(grandChild.dep).toBeInstanceOf(Dep);
    expect(grandChild.middle).toBe('middle');
  });

  it('resolves constructor params with default values at runtime', async () => {
    const exports = await runJit(
      `
      import { Component, Injectable, Optional } from '@angular/core';

      @Injectable()
      export class Dep {}

      @Injectable()
      export class DefaultedPropService {
        constructor(public dep: Dep = null as any) {}
      }

      @Injectable()
      export class DefaultedPlainService {
        readonly dep: Dep;
        constructor(dep: Dep = null as any) {
          this.dep = dep;
        }
      }

      @Injectable()
      export class OptionalDefaultedPropService {
        constructor(@Optional() public dep: Dep = null as any) {}
      }

      @Injectable()
      export class OptionalDefaultedPlainService {
        readonly dep: Dep;
        constructor(@Optional() dep: Dep = null as any) {
          this.dep = dep;
        }
      }

      @Component({ selector: 'jit-defaulted', template: '' })
      export class DefaultedComponent {
        constructor(public dep: Dep = null as any) {}
      }
    `,
      { legacy: false },
    );

    const core = await import('@angular/core');
    const {
      Dep,
      DefaultedPropService,
      DefaultedPlainService,
      OptionalDefaultedPropService,
      OptionalDefaultedPlainService,
      DefaultedComponent,
    } = exports;
    const injector = core.Injector.create({
      providers: [
        Dep,
        DefaultedPropService,
        DefaultedPlainService,
        OptionalDefaultedPropService,
        OptionalDefaultedPlainService,
      ],
    });

    expect(injector.get(DefaultedPropService).dep).toBeInstanceOf(Dep);
    expect(injector.get(DefaultedPlainService).dep).toBeInstanceOf(Dep);
    expect(injector.get(OptionalDefaultedPropService).dep).toBeInstanceOf(Dep);
    expect(injector.get(OptionalDefaultedPlainService).dep).toBeInstanceOf(Dep);
    expect(DefaultedComponent.ctorParameters()).toEqual([{ type: Dep }]);
  });

  it('runs @Injectable classes without legacy decorator lowering', async () => {
    // The plugin strips TypeScript with standard (non-legacy) decorators, so
    // a decorator left in the JIT output would reach the runtime as syntax.
    const exports = await runJit(
      `
      import { Injectable } from '@angular/core';

      @Injectable()
      export class Dep {}

      @Injectable({ providedIn: 'root' })
      export class Root {
        constructor(readonly dep: Dep) {}
      }

      export @Injectable() class AfterExport {}
    `,
      { legacy: false },
    );

    const core = await import('@angular/core');
    const { Dep, Root, AfterExport } = exports;
    const injector = core.Injector.create({
      providers: [Dep, Root, AfterExport],
    });

    expect(Root.ɵprov.providedIn).toBe('root');
    expect(injector.get<{ dep: unknown }>(Root).dep).toBeInstanceOf(Dep);
    expect(injector.get(AfterExport)).toBeInstanceOf(AfterExport);
  });

  // `@Service` landed in Angular 22.
  it.skipIf(!angularVersionAtLeast(22))(
    'runs @Service classes without legacy decorator lowering',
    async () => {
      const { Svc } = await runJit(
        `
        import { Service } from '@angular/core';

        @Service()
        export class Svc {}
      `,
        { legacy: false },
      );

      expect(Svc.ɵprov.providedIn).toBe('root');
    },
  );

  it('keeps legacy decorator order beside a non-Angular class decorator', async () => {
    const { seen } = await runJit(
      `
      import { Injectable } from '@angular/core';

      export const seen: boolean[] = [];
      function Outer() {
        return (cls: any) => {
          seen.push(Object.hasOwn(cls, 'ɵprov'));
        };
      }

      @Outer()
      @Injectable({ providedIn: 'root' })
      export class Decorated {}
    `,
      { legacy: true },
    );

    // Legacy decorators apply bottom to top: @Injectable before @Outer.
    expect(seen).toEqual([true]);
  });

  it('applies @Injectable beside @Component without legacy decorator lowering', async () => {
    const { Both } = await runJit(
      `
      import { Component, Injectable } from '@angular/core';

      @Injectable({ providedIn: 'root' })
      @Component({ selector: 'jit-both', template: '' })
      export class Both {}
    `,
      { legacy: false },
    );

    expect(Both.ɵprov.providedIn).toBe('root');
    expect(Both.ɵcmp.selectors).toEqual([['jit-both']]);
  });
});

describe('JIT transform ctorParameters via OXC', () => {
  it('emits ctorParameters for constructor params', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';
      import { MyService } from './my.service';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        constructor(private svc: MyService) {}
      }
    `,
      'test.component.ts',
    ).code;

    // ctorParameters emitted even when type resolves to undefined
    // (type-only detection flags MyService as type-position-only)
    expect(result).toContain('TestComponent.ctorParameters');
  });

  it('preserves imported DI token for defaulted constructor params', () => {
    const result = jitTransform(
      `
      import { Component, Optional } from '@angular/core';
      import { MyService } from './my.service';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        constructor(
          public svc: MyService = null as any,
          @Optional() opt: MyService | null = null,
        ) {}
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain(
      'TestComponent.ctorParameters = () => [{type: MyService}, {type: MyService, decorators: [{type: Optional}]}];',
    );
  });

  it('emits ctorParameters with parameter decorators', () => {
    const result = jitTransform(
      `
      import { Component, Optional, Inject } from '@angular/core';
      const TOKEN = 'token';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        constructor(@Optional() svc: string, @Inject(TOKEN) val: string) {}
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.ctorParameters');
    expect(result).toContain('{type: Optional}');
    expect(result).toContain('{type: Inject, args: [TOKEN]}');
  });

  it('skips ctorParameters for parameterless constructors', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        constructor() {}
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).not.toContain('ctorParameters');
  });
});

describe('JIT transform propDecorators via OXC', () => {
  it('emits propDecorators for signal input()', () => {
    const result = jitTransform(
      `
      import { Component, input } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        name = input<string>();
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('name:');
    expect(result).toContain('type: Input');
    expect(result).toContain('isSignal: true');
  });

  it('preserves transform option in input() lowering', () => {
    const result = jitTransform(
      `
      import { Component, input, booleanAttribute } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        disabled = input(false, { transform: booleanAttribute });
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('transform: booleanAttribute');
    expect(result).toContain('isSignal: true');
  });

  it('preserves transform option in input.required() lowering', () => {
    const result = jitTransform(
      `
      import { Component, input, numberAttribute } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        count = input.required({ transform: numberAttribute });
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('transform: numberAttribute');
    expect(result).toContain('required: true');
  });

  it('emits propDecorators for input.required()', () => {
    const result = jitTransform(
      `
      import { Component, input } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        name = input.required<string>();
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('required: true');
  });

  it('emits propDecorators for output()', () => {
    const result = jitTransform(
      `
      import { Component, output } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        clicked = output<void>();
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('clicked:');
    expect(result).toContain('type: Output');
  });

  it('emits propDecorators for model()', () => {
    const result = jitTransform(
      `
      import { Component, model } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        value = model<string>();
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('value:');
    expect(result).toContain('type: Input');
    expect(result).toContain('type: Output');
  });

  it('emits propDecorators for viewChild()', () => {
    const result = jitTransform(
      `
      import { Component, viewChild, ElementRef } from '@angular/core';

      @Component({ selector: 'app-test', template: '<div #box></div>' })
      export class TestComponent {
        box = viewChild<ElementRef>('box');
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('type: ViewChild');
  });

  it('emits propDecorators for @Input decorator', () => {
    const result = jitTransform(
      `
      import { Component, Input } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        @Input() label: string = '';
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.propDecorators');
    expect(result).toContain('type: Input');
    // The @Input decorator should be removed from the class body
    expect(result).not.toMatch(/@Input\(\)/);
  });
});

describe('JIT transform resource rewriting via OXC', () => {
  it('rewrites templateUrl to ESM import', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';

      @Component({
        selector: 'app-test',
        templateUrl: './test.html'
      })
      export class TestComponent {}
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain("import _jit_tpl_0 from './test.html?raw'");
    expect(result).toContain('template: _jit_tpl_0');
    expect(result).not.toContain('templateUrl');
  });

  it('rewrites styleUrls to ESM imports', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';

      @Component({
        selector: 'app-test',
        template: '',
        styleUrls: ['./test.scss', './extra.css']
      })
      export class TestComponent {}
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain("import _jit_style_0 from './test.scss?inline'");
    expect(result).toContain("import _jit_style_1 from './extra.css?inline'");
    expect(result).toContain('styles: [_jit_style_0, _jit_style_1]');
  });

  it('rewrites styleUrl (singular) to ESM import', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';

      @Component({
        selector: 'app-test',
        template: '',
        styleUrl: './test.scss'
      })
      export class TestComponent {}
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain("import _jit_style_0 from './test.scss?inline'");
    expect(result).toContain('styles: [_jit_style_0]');
  });
});

describe('JIT transform OXC class traversal', () => {
  it('handles exported default class', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';

      @Component({ selector: 'app-test', template: '<p>hi</p>' })
      export default class TestComponent {}
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('TestComponent.decorators');
    expect(result).toContain('_jitCompileComponent');
  });

  it('handles Directive with JIT compile call', () => {
    const result = jitTransform(
      `
      import { Directive, HostBinding } from '@angular/core';

      @Directive({ selector: '[appHighlight]' })
      export class HighlightDirective {
        @HostBinding('class.active') isActive = true;
      }
    `,
      'highlight.directive.ts',
    ).code;

    expect(result).toContain('HighlightDirective.decorators');
    expect(result).toContain('HighlightDirective.propDecorators');
    expect(result).toContain('type: HostBinding');
    expect(result).toContain('_jitCompileDirective');
  });
});

describe('JIT ctorParameters runtime-value resolution (#2996)', () => {
  it('executes ValueAccessorBase<T> with import type without ReferenceError', async () => {
    const exports = await runJit(
      `
      import { Directive } from '@angular/core';
      import type { ChangeDetectorRef } from '@angular/core';

      @Directive()
      export abstract class ValueAccessorBase<T> {
        protected constructor(
          initialValue: T,
          private readonly changeDetectorRef: ChangeDetectorRef,
        ) {}
      }
    `,
      { legacy: false },
    );

    expect(exports.ValueAccessorBase.ctorParameters()).toEqual([
      { type: undefined },
      { type: undefined },
    ]);
  });

  it('omits non-runtime types and preserves runtime values and parameter decorators at runtime', async () => {
    const exports = await runJit(
      `
      import {
        Attribute,
        Component,
        Directive,
        Host,
        Inject,
        Injectable,
        InjectionToken,
        Optional,
        Self,
        SkipSelf,
      } from '@angular/core';
      import { type ChangeDetectorRef } from '@angular/core';
      import type * as TypeNs from '@angular/core';
      import * as CoreNs from '@angular/core';

      // Top-level value shadowed by class type parameter <T>
      export class T {}
      export class SvcA {}
      export class SvcB {}
      export const TOK = new InjectionToken<string>('tok');
      export const Companion = new InjectionToken<string>('companion');
      export type Companion = { value: string };
      export enum RealEnum {
        One = 1,
      }
      const enum ConstEnum {
        Hidden = 2,
      }
      interface LocalIface {
        id: string;
      }
      type LocalAlias = 'a' | 'b';
      namespace TypeOnlyNs {
        export interface Bar {
          ok: boolean;
        }
      }
      export namespace ValueNs {
        export class Baz {}
      }

      @Directive()
      export class MatrixDirective<T> {
        constructor(
          @Optional() genericParam: T,
          inlineTypeImport: ChangeDetectorRef,
          localIface: LocalIface,
          localAlias: LocalAlias,
          constEnum: ConstEnum,
          picked: Pick<LocalIface, 'id'>,
          partial: Partial<LocalIface>,
          readonlyVal: Readonly<LocalIface>,
          omitted: Omit<LocalIface, 'id'>,
          recordVal: Record<string, number>,
          typeNs: TypeNs.ChangeDetectorRef,
          typeOnlyNs: TypeOnlyNs.Bar,
          bareValNs: CoreNs,
          multiUnion: SvcA | SvcB,
          primitiveUnion: string | SvcA,
          genericUnion: T | null,
          ifaceUnion: LocalIface | undefined,
          @Attribute('role') role: LocalAlias,
          @Inject(TOK) @Self() @SkipSelf() @Host() injected: Pick<LocalIface, 'id'>,
          nullableSvc: (SvcA | null),
          valNsSvc: CoreNs.ChangeDetectorRef,
          valueNsBaz: ValueNs.Baz,
          companion: Companion,
          realEnum: RealEnum,
        ) {}
      }

      export function makeNested<U>() {
        class EnclosingSvc {}
        @Component({ selector: 'nested-x', template: '' })
        class NestedComponent {
          constructor(enclosingTypeParam: U, enclosingSvc: EnclosingSvc) {}
        }
        return { NestedComponent, EnclosingSvc };
      }

      @Injectable()
      export class GenericService<V> {
        constructor(val: V, svc: SvcA) {}
      }
    `,
      { legacy: false },
    );

    const core = await import('@angular/core');
    const {
      MatrixDirective,
      SvcA,
      TOK,
      Companion,
      RealEnum,
      ValueNs,
      makeNested,
      GenericService,
    } = exports;

    expect(MatrixDirective.ctorParameters()).toEqual([
      { type: undefined, decorators: [{ type: core.Optional }] },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      { type: undefined },
      {
        type: undefined,
        decorators: [{ type: core.Attribute, args: ['role'] }],
      },
      {
        type: undefined,
        decorators: [
          { type: core.Inject, args: [TOK] },
          { type: core.Self },
          { type: core.SkipSelf },
          { type: core.Host },
        ],
      },
      { type: SvcA },
      { type: core.ChangeDetectorRef },
      { type: ValueNs.Baz },
      { type: Companion },
      { type: RealEnum },
    ]);

    const { NestedComponent, EnclosingSvc } = makeNested();
    expect(NestedComponent.ctorParameters()).toEqual([
      { type: undefined },
      { type: EnclosingSvc },
    ]);

    expect(GenericService.ctorParameters()).toEqual([
      { type: undefined },
      { type: SvcA },
    ]);
  });

  it('handles erased nested namespace members, inner class shadowing enclosing generics, and hoisted var at runtime', async () => {
    const exports = await runJit(
      `
      import { Directive } from '@angular/core';

      export class BaseSvc {}

      export namespace MixedNs {
        export const present = 1;
        export interface OnlyIface { id: string }
        export namespace Types {
          export interface Svc {}
        }
        export class RuntimeSvc {}
      }

      @Directive()
      export class MixedNsDir {
        constructor(
          erasedNested: (MixedNs.Types.Svc),
          erasedIface: MixedNs.OnlyIface,
          valid: MixedNs.RuntimeSvc,
        ) {}
      }

      export function makeShadowed<Dep>() {
        {
          class Dep {}
          @Directive()
          class InnerDir {
            constructor(d: Dep) {}
          }
          return { InnerDir, Dep };
        }
      }

      export function makeHoistedVar() {
        {
          var Token = BaseSvc;
        }
        type Token = BaseSvc;
        @Directive()
        class HoistedDir {
          constructor(s: Token) {}
        }
        return HoistedDir;
      }
    `,
      { legacy: false },
    );

    expect(exports.MixedNsDir.ctorParameters()).toEqual([
      { type: undefined },
      { type: undefined },
      { type: exports.MixedNs.RuntimeSvc },
    ]);

    const { InnerDir, Dep } = exports.makeShadowed();
    expect(InnerDir.ctorParameters()).toEqual([{ type: Dep }]);

    const HoistedDir = exports.makeHoistedVar();
    expect(HoistedDir.ctorParameters()).toEqual([{ type: exports.BaseSvc }]);
  });
});
