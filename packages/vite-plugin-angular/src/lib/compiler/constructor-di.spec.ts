import { describe, it, expect } from 'vitest';
import { compileCode as compile, expectCompiles } from './test-helpers';

describe('Constructor DI', () => {
  it('injects constructor dependencies', () => {
    const result = compile(
      `
      import { Component } from '@angular/core';
      class MyService {}
      @Component({ selector: 'x', template: '' })
      export class X { constructor(private svc: MyService) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toMatch(/ɵɵ(directive)?[Ii]nject/);
    expect(result).toContain('MyService');
  });

  it('handles @Inject decorator', () => {
    const result = compile(
      `
      import { Component, Inject } from '@angular/core';
      const TOKEN = 'MY_TOKEN';
      @Component({ selector: 'x', template: '' })
      export class X { constructor(@Inject(TOKEN) private val: string) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toMatch(/ɵɵ(directive)?[Ii]nject/);
    expect(result).toContain('TOKEN');
  });

  it('handles @Optional decorator', () => {
    const result = compile(
      `
      import { Component, Optional } from '@angular/core';
      class MyService {}
      @Component({ selector: 'x', template: '' })
      export class X { constructor(@Optional() private svc: MyService) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toMatch(/ɵɵ(directive)?[Ii]nject/);
  });

  it('handles zero-arg constructor', () => {
    const result = compile(
      `
      import { Component } from '@angular/core';
      @Component({ selector: 'x', template: '' })
      export class X { constructor() {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵfac');
  });

  it('handles class without constructor', () => {
    const result = compile(
      `
      import { Component } from '@angular/core';
      @Component({ selector: 'x', template: '' })
      export class X {}
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵfac');
  });

  it('handles inherited class without constructor', () => {
    const result = compile(
      `
      import { Component } from '@angular/core';
      class Base {}
      @Component({ selector: 'x', template: '' })
      export class X extends Base {}
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵɵgetInheritedFactory');
  });

  it('handles union type params (Service | null)', () => {
    const result = compile(
      `
      import { Component, Optional } from '@angular/core';
      class MyService {}
      @Component({ selector: 'x', template: '' })
      export class X { constructor(@Optional() private svc: MyService | null) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toMatch(/ɵɵ(directive)?[Ii]nject/);
    expect(result).toContain('MyService');
  });

  it('handles multiple constructor params', () => {
    const result = compile(
      `
      import { Component } from '@angular/core';
      class ServiceA {}
      class ServiceB {}
      @Component({ selector: 'x', template: '' })
      export class X { constructor(private a: ServiceA, private b: ServiceB) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ServiceA');
    expect(result).toContain('ServiceB');
  });

  it('emits invalidFactory for `import type` token (cannot be used as DI)', () => {
    // `import type { X }` is erased at runtime, so X cannot serve as a DI
    // token. The compiler must surface ɵɵinvalidFactory() at this site
    // rather than emitting a broken ɵɵdirectiveInject(X) that would throw
    // ReferenceError in the browser.
    const result = compile(
      `
      import { Component } from '@angular/core';
      import type { MyService } from './my-service';
      @Component({ selector: 'x', template: '' })
      export class X { constructor(private svc: MyService) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵɵinvalidFactory');
    expect(result).not.toMatch(/ɵɵdirectiveInject\(MyService\)/);
  });

  it('emits invalidFactory for specifier-level `import { type X }` token', () => {
    const result = compile(
      `
      import { Component } from '@angular/core';
      import { type Helper, util } from './helpers';
      @Component({ selector: 'x', template: '' })
      export class X {
        v = util();
        constructor(private h: Helper) {}
      }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵɵinvalidFactory');
    // util is a runtime value, should still be preserved
    expect(result).toContain('util');
  });

  it('injects the attribute name for @Attribute with a string literal', () => {
    const result = compile(
      `
      import { Directive, Attribute } from '@angular/core';
      @Directive({ selector: '[x]' })
      export class X { constructor(@Attribute('name') n: string) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    // The attribute name must reach the factory, not be dropped to null.
    expect(result).toMatch(/ɵɵinjectAttribute\(\s*["']name["']\s*\)/);
    expect(result).not.toContain('ɵɵinjectAttribute(null)');
  });

  it('passes a computed @Attribute name through instead of failing', () => {
    const result = compile(
      `
      import { Directive, Attribute } from '@angular/core';
      function attrName() { return 'name'; }
      @Directive({ selector: '[x]' })
      export class X { constructor(@Attribute(attrName()) n: string) {} }
    `,
      'test.ts',
    );

    expectCompiles(result);
    // A non-literal name must not poison the whole factory.
    expect(result).not.toContain('ɵɵinvalidFactory');
    expect(result).toMatch(/ɵɵinjectAttribute\(\s*attrName\(\)\s*\)/);
  });

  it('reads the implementation, not an overload signature, for ctor deps', () => {
    const result = compile(
      `
      import { Injectable, Optional } from '@angular/core';
      class Dep {}
      class OptDep {}
      @Injectable({ providedIn: 'root' })
      export class X {
        constructor(dep: Dep);
        constructor(dep: Dep, @Optional() opt?: OptDep) {}
      }
    `,
      'test.ts',
    );

    expectCompiles(result);
    // Both deps must appear — the overload signature only has one.
    expect(result).toContain('Dep');
    expect(result).toMatch(/ɵɵinject\(\s*OptDep\s*,\s*8\s*\)/);
  });

  it('resolves DI tokens for constructor params with default values', () => {
    const result = compile(
      `
      import { Component, Injectable, Optional } from '@angular/core';
      import { DepA } from './dep-a';
      import { DepB } from './dep-b';

      @Injectable({ providedIn: 'root' })
      export class DefaultedService {
        readonly b: DepB | null;
        constructor(
          public a: DepA = null as any,
          @Optional() b: DepB | null = null,
        ) {
          this.b = b;
        }
      }

      @Component({ selector: 'x', template: '' })
      export class DefaultedComponent {
        constructor(public a: DepA = null as any) {}
      }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).not.toContain('ɵɵinvalidFactory');
    expect(result).toMatch(/ɵɵinject\(\s*DepA\s*\)/);
    expect(result).toMatch(/ɵɵinject\(\s*DepB\s*,\s*8\s*\)/);
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*DepA\s*\)/);
  });

  it('preserves explicit @Inject token on defaulted union or intersection params', () => {
    const result = compile(
      `
      import { Injectable, Inject, Optional } from '@angular/core';
      const STR_TOKEN = 'STR';
      const INT_TOKEN = 'INT';
      interface A { a: string }
      interface B { b: number }

      @Injectable({ providedIn: 'root' })
      export class ExplicitTokenService {
        constructor(
          @Optional() @Inject(STR_TOKEN) public val: string | null = null,
          @Inject(INT_TOKEN) public combined: A & B = null as any,
        ) {}
      }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).not.toContain('ɵɵinvalidFactory');
    expect(result).toMatch(/ɵɵinject\(\s*STR_TOKEN\s*,\s*8\s*\)/);
    expect(result).toMatch(/ɵɵinject\(\s*INT_TOKEN\s*\)/);
  });

  it('still emits invalidFactory for ambiguous defaulted union without @Inject', () => {
    const result = compile(
      `
      import { Injectable, Optional } from '@angular/core';

      @Injectable({ providedIn: 'root' })
      export class InvalidDefaultedService {
        constructor(@Optional() public val: string | null = null) {}
      }
    `,
      'test.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵɵinvalidFactory');
  });

  it('omits class and enclosing generic type params (even when shadowing top-level values)', () => {
    const result = compile(
      `
      import { Directive } from '@angular/core';

      class T {}
      class U {}

      @Directive()
      export abstract class GenericBase<T> {
        protected constructor(initialValue: T) {}
      }

      export function makeNested<U>() {
        class LocalSvc {}
        @Directive()
        class NestedDir {
          constructor(a: U, b: LocalSvc) {}
        }
        return NestedDir;
      }
    `,
      'generic.ts',
    );

    expectCompiles(result);
    expect(result).toContain('ɵɵinvalidFactory');
    expect(result).not.toMatch(/ɵɵdirectiveInject\(\s*T\s*\)/);
    expect(result).not.toMatch(/ɵɵdirectiveInject\(\s*U\s*\)/);
    expect(result).not.toContain('{type: T}');
    expect(result).not.toContain('{type: U}');
    expect(result).toContain('type: LocalSvc');
  });

  it('omits local interface, type alias, const enum, and built-in utility types in both ɵfac and setClassMetadata', () => {
    const result = compile(
      `
      import { Component, Optional } from '@angular/core';

      interface LocalIface { id: string }
      type LocalAlias = { flag: boolean };
      const enum ConstEnum { A = 1 }

      @Component({ selector: 'a', template: '' })
      export class WithInterface {
        constructor(a: LocalIface) {}
      }

      @Component({ selector: 'b', template: '' })
      export class WithAlias {
        constructor(a: LocalAlias) {}
      }

      @Component({ selector: 'c', template: '' })
      export class WithConstEnum {
        constructor(a: ConstEnum) {}
      }

      @Component({ selector: 'd', template: '' })
      export class WithUtilityTypes {
        constructor(
          @Optional() a: Pick<LocalIface, 'id'>,
          b: Partial<LocalIface>,
          c: Readonly<LocalIface>,
          d: Omit<LocalIface, 'id'>,
          e: Record<string, number>,
        ) {}
      }
    `,
      'non-runtime.ts',
    );

    expectCompiles(result);
    for (const forbidden of [
      'LocalIface',
      'LocalAlias',
      'ConstEnum',
      'Pick',
      'Partial',
      'Readonly',
      'Omit',
      'Record',
    ]) {
      expect(result).not.toMatch(
        new RegExp(`ɵɵdirectiveInject\\(\\s*${forbidden}`),
      );
      expect(result).not.toContain(`type: ${forbidden}`);
    }
    expect(result).toContain('ɵɵinvalidFactory');
    expect(result).toContain(
      '{type: undefined, decorators: [{type: Optional}]}',
    );
  });

  it('distinguishes type-only vs runtime namespaces and rejects bare namespace imports', () => {
    const result = compile(
      `
      import { Component } from '@angular/core';
      import type * as TypeNs from './type-ns';
      import type { TypeObj } from './type-obj';
      import * as ValNs from './val-ns';

      namespace TypeOnlyNs {
        export interface Bar { x: number }
      }

      declare namespace AmbientNs {
        export class DeclSvc {}
      }

      namespace ValueNs {
        export class Baz {}
      }

      @Component({ selector: 'x1', template: '' })
      export class TypeNsComp {
        constructor(a: TypeNs.Foo) {}
      }

      @Component({ selector: 'x2', template: '' })
      export class TypeObjComp {
        constructor(a: TypeObj.Sub) {}
      }

      @Component({ selector: 'x3', template: '' })
      export class TypeOnlyNsComp {
        constructor(a: TypeOnlyNs.Bar) {}
      }

      @Component({ selector: 'x4', template: '' })
      export class AmbientNsComp {
        constructor(a: AmbientNs.DeclSvc) {}
      }

      @Component({ selector: 'x5', template: '' })
      export class BareValNsComp {
        constructor(a: ValNs) {}
      }

      @Component({ selector: 'x6', template: '' })
      export class ValidNsComp {
        constructor(a: ValNs.Svc, b: ValueNs.Baz) {}
      }
    `,
      'namespaces.ts',
    );

    expectCompiles(result);
    for (const forbidden of [
      'TypeNs.Foo',
      'TypeObj.Sub',
      'TypeOnlyNs.Bar',
      'AmbientNs.DeclSvc',
    ]) {
      expect(result).not.toContain(`type: ${forbidden}`);
      expect(result).not.toContain(`ɵɵdirectiveInject(${forbidden})`);
    }
    expect(result).not.toMatch(/type:\s*ValNs\s*[,}]/);
    expect(result).not.toMatch(/ɵɵdirectiveInject\(\s*ValNs\s*\)/);

    expect(result).toMatch(/ɵɵdirectiveInject\(\s*ValNs\.Svc\s*\)/);
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*ValueNs\.Baz\s*\)/);
    expect(result).toContain('type: ValNs.Svc');
    expect(result).toContain('type: ValueNs.Baz');
  });

  it('handles nullable unions, ambiguous unions, non-runtime union arms, companions, and real enums', () => {
    const result = compile(
      `
      import { Component, Attribute, Inject, Optional } from '@angular/core';

      class SvcA {}
      class SvcB {}
      interface Iface {}
      type AttrAlias = 'button' | 'link';
      const TOK = 'TOK';
      const Companion = class {};
      type Companion = { id: number };
      enum RealEnum { First = 1 }

      @Component({ selector: 'u1', template: '' })
      export class ValidCases {
        constructor(
          a: (SvcA | null),
          b: Companion,
          c: RealEnum,
          @Attribute('role') role: AttrAlias,
          @Inject(TOK) picked: Pick<Iface, never>,
        ) {}
      }

      @Component({ selector: 'u2', template: '' })
      export class MultiUnion {
        constructor(a: SvcA | SvcB) {}
      }

      @Component({ selector: 'u3', template: '' })
      export class PrimitiveUnion {
        constructor(a: string | SvcA) {}
      }

      @Component({ selector: 'u4', template: '' })
      export class GenericUnion<T> {
        constructor(@Optional() a: T | null) {}
      }

      @Component({ selector: 'u5', template: '' })
      export class InterfaceUnion {
        constructor(a: Iface | undefined) {}
      }
    `,
      'unions-companions.ts',
    );

    expectCompiles(result);
    // Valid cases preserved in ɵfac and setClassMetadata
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*SvcA\s*\)/);
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*Companion\s*\)/);
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*RealEnum\s*\)/);
    expect(result).toMatch(/ɵɵinjectAttribute\(\s*["']role["']\s*\)/);
    expect(result).toContain('type: SvcA');
    expect(result).toContain('type: Companion');
    expect(result).toContain('type: RealEnum');
    expect(result).toContain(
      "{type: undefined, decorators: [{type: Attribute, args: ['role']}]}",
    );
    expect(result).toContain(
      '{type: undefined, decorators: [{type: Inject, args: [TOK]}]}',
    );

    // Invalid union cases emit ɵɵinvalidFactory and type: undefined
    for (const cls of [
      'MultiUnion',
      'PrimitiveUnion',
      'GenericUnion',
      'InterfaceUnion',
    ]) {
      expect(result).toMatch(
        new RegExp(
          `function ${cls}_Factory\\(__ngFactoryType__\\) \\{ i0\\.ɵɵinvalidFactory\\(\\); \\}`,
        ),
      );
      expect(result).toMatch(
        new RegExp(
          `ɵsetClassMetadata\\(${cls},[\\s\\S]*?\\(\\) => \\[\\{type: undefined`,
        ),
      );
    }
    expect(result).not.toContain('type: SvcB');
    expect(result).not.toContain('type: T');
    expect(result).not.toContain('type: Iface');
    expect(result).not.toContain('type: AttrAlias');
    expect(result).not.toContain('type: Pick');
  });

  it('rejects erased members inside instantiated local namespaces while preserving runtime members', () => {
    const result = compile(
      `
      import { Directive } from '@angular/core';

      namespace MixedNs {
        export const present = 1;
        export interface OnlyIface { id: string }
        export namespace Types {
          export interface Svc {}
        }
        export class RuntimeSvc {}
      }

      namespace Dotted.Inner {
        export class Baz {}
      }

      @Directive()
      export class ErasedNestedNs {
        constructor(a: (MixedNs.Types.Svc)) {}
      }

      @Directive()
      export class ErasedMember {
        constructor(a: MixedNs.OnlyIface) {}
      }

      @Directive()
      export class ValidMembers {
        constructor(a: MixedNs.RuntimeSvc, b: Dotted.Inner.Baz) {}
      }
    `,
      'mixed-ns.ts',
    );

    expectCompiles(result);
    expect(result).toMatch(
      /function ErasedNestedNs_Factory\(__ngFactoryType__\) \{ i0\.ɵɵinvalidFactory\(\); \}/,
    );
    expect(result).toMatch(
      /function ErasedMember_Factory\(__ngFactoryType__\) \{ i0\.ɵɵinvalidFactory\(\); \}/,
    );
    expect(result).not.toContain('type: MixedNs.Types.Svc');
    expect(result).not.toContain('type: MixedNs.OnlyIface');
    expect(result).not.toContain('ɵɵdirectiveInject(MixedNs.Types.Svc)');
    expect(result).not.toContain('ɵɵdirectiveInject(MixedNs.OnlyIface)');
    expect(result).toContain(
      'ɵsetClassMetadata(ErasedNestedNs, [{type: Directive}], () => [{type: undefined}], null)',
    );
    expect(result).toContain(
      'ɵsetClassMetadata(ErasedMember, [{type: Directive}], () => [{type: undefined}], null)',
    );
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*MixedNs\.RuntimeSvc\s*\)/);
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*Dotted\.Inner\.Baz\s*\)/);
    expect(result).toContain('type: MixedNs.RuntimeSvc');
    expect(result).toContain('type: Dotted.Inner.Baz');
  });

  it('lets nearer inner classes shadow enclosing generics and hoists var bindings to function scope', () => {
    const result = compile(
      `
      import { Directive } from '@angular/core';

      class Svc {}

      export function makeShadowed<Dep>() {
        {
          class Dep {}
          @Directive()
          class InnerClass {
            constructor(d: Dep) {}
          }
          return InnerClass;
        }
      }

      export function makeHoistedVar() {
        {
          var Token = Svc;
        }
        type Token = Svc;
        @Directive()
        class HoistedDir {
          constructor(s: Token) {}
        }
        return HoistedDir;
      }
    `,
      'scope-edge.ts',
    );

    expectCompiles(result);
    expect(result).not.toContain('ɵɵinvalidFactory');
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*Dep\s*\)/);
    expect(result).toMatch(/ɵɵdirectiveInject\(\s*Token\s*\)/);
  });
});
