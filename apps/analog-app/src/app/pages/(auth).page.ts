import { Component } from '@angular/core';
import { RouterOutlet } from '@analogjs/router/signals';

@Component({
  imports: [RouterOutlet],
  template: ` <router-outlet /> `,
})
export default class AuthLayoutPageComponent {}
