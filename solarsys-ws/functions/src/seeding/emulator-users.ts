import { CreateRequest } from 'firebase-admin/auth';

export const emulatorUsers = [
  {
    email: 'local-user@solarsys.test',
    password: 'local-password',
  },
  {
    email: 'kobi@hari.com', 
    password: 'kobi123'
  }
] satisfies CreateRequest[];
