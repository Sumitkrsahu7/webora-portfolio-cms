import { environment } from '../environments/environment';

export const ADMIN_BRAND = {
  name: environment.brandName || 'WEBORA',
  shortName: environment.brandShortName || environment.brandName || 'WEBORA',
  tagline: 'A Collaborative Digital Solutions Team',
};
