export interface Customer {
  readonly id: string;
  readonly name: string;
}

export interface Region {
  readonly id: string;
  readonly name: string;
}

export interface Contact {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
}

export interface Site {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly address: string;
  readonly customer: Customer;
  readonly region: Region;
  readonly contacts: readonly Contact[];
}
