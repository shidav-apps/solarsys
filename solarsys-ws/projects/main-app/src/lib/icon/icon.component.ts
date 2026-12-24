import { Component, computed, input } from '@angular/core';

const iconPaths = {
  email: 'M4 4H16A2 2 0 0 1 18 6V14A2 2 0 0 1 16 16H4A2 2 0 0 1 2 14V6A2 2 0 0 1 4 4ZM3 6l7 5 7-5',
  lock: 'M5 9H15A2 2 0 0 1 17 11V16A2 2 0 0 1 15 18H5A2 2 0 0 1 3 16V11A2 2 0 0 1 5 9ZM6 9V6a4 4 0 0 1 8 0v3',
  eye: 'M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5ZM12 10a2 2 0 1 1-4 0a2 2 0 1 1 4 0Z',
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
