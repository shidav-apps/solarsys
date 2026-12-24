import { Component } from '@angular/core';

@Component({
  selector: 'lib-divider',
  templateUrl: './divider.component.html',
  styleUrl: './divider.component.scss',
  host: {
    role: 'separator',
  },
})
export class LibDivider {}
