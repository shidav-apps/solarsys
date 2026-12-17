import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';
import { AuthPanelComponent } from './auth/auth-panel.component';

@Component({
  imports: [RouterOutlet, AuthPanelComponent],
  selector: 'sol-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class App {
  protected readonly environment = environment;
}
