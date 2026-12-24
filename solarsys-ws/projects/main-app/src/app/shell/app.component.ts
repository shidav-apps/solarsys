import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthStore } from '../auth/store/auth.store';
import { AuthRoutingCoordinator } from '../auth/auth-routing';

@Component({
  imports: [RouterOutlet],
  selector: 'sol-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class App {
  protected readonly auth = inject(AuthStore);
  protected readonly authRouting = inject(AuthRoutingCoordinator);
}
