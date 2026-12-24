import { Component, computed, input } from '@angular/core';

const iconPaths = {
  email: 'M4 4H16A2 2 0 0 1 18 6V14A2 2 0 0 1 16 16H4A2 2 0 0 1 2 14V6A2 2 0 0 1 4 4ZM3 6l7 5 7-5',
  lock: 'M5 9H15A2 2 0 0 1 17 11V16A2 2 0 0 1 15 18H5A2 2 0 0 1 3 16V11A2 2 0 0 1 5 9ZM6 9V6a4 4 0 0 1 8 0v3',
  eye: 'M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5ZM12 10a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z',
  calls: 'M5 3h10a2 2 0 0 1 2 2v12H3V5a2 2 0 0 1 2-2ZM6 7h8M6 10h8M6 13h5',
  alert: 'M10 2 19 17H1L10 2ZM10 7v4M10 14v.1',
  list: 'M5 6h10M5 10h10M5 14h10',
  'alert-circle': 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM10 6v5M10 14v.2',
  user: 'M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM4 15c1-4 11-4 12 0',
  calendar: 'M5 5h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 9h14M7 3v4M13 3v4',
  check: 'M4 10l4 4 8-9',
  search: 'M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3Zm4 9 5 5',
} as const;

export type IconName = keyof typeof iconPaths;

@Component({
  selector: 'lib-icon',
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.scss',
  host: {
    'aria-hidden': 'true',
  },
})
export class LibIcon {
  readonly name = input.required<IconName>();

  protected readonly path = computed(() => {
    const name = this.name();
    if (!Object.hasOwn(iconPaths, name)) {
      throw new Error(`Unknown icon: ${name}`);
    }
    return iconPaths[name];
  });
}
